import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Verify2faDto } from './dto/verify-2fa.dto';
import { RefreshDto } from './dto/refresh.dto';
import { compareHash, hashValue } from '../common/utils/hash';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { randomInt } from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
  ) {}

  private ensureContact(dto: { email?: string; phone?: string }) {
    if (!dto.email && !dto.phone) {
      throw new BadRequestException('email yoki phone majburiy');
    }
  }

  private async createCartIfMissing(userId: string) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) await this.prisma.cart.create({ data: { userId } });
  }

  private signAccessToken(userId: string, role: Role) {
    return this.jwt.sign({ sub: userId, role, type: 'ACCESS' });
  }

  private signTempToken(userId: string, role: Role) {
    
    return this.jwt.sign(
      { sub: userId, role, type: 'TEMP' },
      {
        secret: this.config.get<string>('jwt.accessSecret'),
        expiresIn: '5m',
      },
    );
  }

  private signRefreshToken(userId: string, role: Role) {
    return this.jwt.sign({ sub: userId, role, type: 'TEMP' } as any, {
      secret: this.config.get<string>('jwt.accessSecret') || 'access_secret',
      expiresIn: '5m',
    });
  }

  async register(dto: RegisterDto) {
    this.ensureContact(dto);

    const exists = await this.prisma.user.findFirst({
      where: {
        OR: [
          dto.email ? { email: dto.email } : undefined,
          dto.phone ? { phone: dto.phone } : undefined,
        ].filter(Boolean) as any,
      },
    });

    if (exists) throw new BadRequestException('Bunday user allaqachon mavjud');

    const passwordHash = await hashValue(dto.password);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        phone: dto.phone,
        passwordHash,
        role: 'CLIENT',
        is2faEnabled: true,
      },
      select: {
        id: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    await this.createCartIfMissing(user.id);

    return {
      message: 'Registered successfully',
      user,
    };
  }

  async login(dto: LoginDto) {
    this.ensureContact(dto);

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          dto.email ? { email: dto.email } : undefined,
          dto.phone ? { phone: dto.phone } : undefined,
        ].filter(Boolean) as any,
      },
    });

    if (!user) throw new UnauthorizedException('Login yoki parol xato');

    const ok = await compareHash(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Login yoki parol xato');

    await this.createCartIfMissing(user.id);

    if (user.is2faEnabled) {
      const code = String(randomInt(100000, 999999)); // 6-digit
      const codeHash = await hashValue(code);

      const minutes = Number(
        this.config.get<number>('otp.expiresInMinutes') || 5,
      );
      const expiresAt = new Date(Date.now() + minutes * 60 * 1000);

      await this.prisma.otpCode.create({
        data: {
          userId: user.id,
          codeHash,
          expiresAt,
        },
      });

      
      console.log(
        `Generated OTP for ${user.email || user.phone}: ${code} (expires ${minutes} min)`,
      );

      return {
        requires2fa: true,
        tempToken: this.signTempToken(user.id, user.role),
        message: '2FA code sent (check server console)',
      };
    }

    const accessToken = this.signAccessToken(user.id, user.role);
    const refreshToken = this.signRefreshToken(user.id, user.role);

    const refreshHash = await hashValue(refreshToken);
    const refreshDays =
      this.config.get<string>('jwt.refreshExpiresIn') || '30d';
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash: refreshHash, expiresAt },
    });

    return { accessToken, refreshToken };
  }

  async verify2fa(dto: Verify2faDto) {
    // tempToken decode/verify
    let payload: any;
    try {
      payload = this.jwt.verify(dto.tempToken, {
        secret: this.config.get<string>('jwt.accessSecret'),
      });
    } catch {
      throw new ForbiddenException('tempToken invalid/expired');
    }

    if (payload?.type !== 'TEMP')
      throw new ForbiddenException('tempToken type xato');

    const userId = payload.sub as string;

    const otp = await this.prisma.otpCode.findFirst({
      where: { userId, usedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) throw new BadRequestException('OTP topilmadi');

    if (otp.expiresAt.getTime() < Date.now())
      throw new BadRequestException('OTP muddati tugagan');

    const ok = await compareHash(dto.code, otp.codeHash);
    if (!ok) throw new BadRequestException('OTP noto‘g‘ri');

    await this.prisma.otpCode.update({
      where: { id: otp.id },
      data: { usedAt: new Date() },
    });

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new BadRequestException('User topilmadi');

    const accessToken = this.signAccessToken(user.id, user.role);
    const refreshToken = this.signRefreshToken(user.id, user.role);

    const refreshHash = await hashValue(refreshToken);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash: refreshHash, expiresAt },
    });

    return { accessToken, refreshToken };
  }

  async refresh(dto: RefreshDto) {
    // refresh token verify
    let payload: any;
    try {
      payload = this.jwt.verify(dto.refreshToken, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new ForbiddenException('Refresh token invalid/expired');
    }

    const userId = payload.sub as string;

    const sessions = await this.prisma.refreshToken.findMany({
      where: { userId, revokedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // refresh token hash match
    let matchedSession: { id: string; tokenHash: string } | null = null;
    for (const s of sessions) {
      const ok = await compareHash(dto.refreshToken, s.tokenHash);
      if (ok) {
        matchedSession = s;
        break;
      }
    }

    if (!matchedSession)
      throw new ForbiddenException('Refresh session not found');

    // rotate: eskisini revoke qilamiz
    await this.prisma.refreshToken.update({
      where: { id: matchedSession.id },
      data: { revokedAt: new Date() },
    });

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new ForbiddenException('User not found');

    const newAccess = this.signAccessToken(user.id, user.role);
    const newRefresh = this.signRefreshToken(user.id, user.role);

    const refreshHash = await hashValue(newRefresh);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash: refreshHash, expiresAt },
    });

    return { accessToken: newAccess, refreshToken: newRefresh };
  }
}
