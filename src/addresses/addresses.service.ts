import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateAddressDto } from './dto/create-address.dto';

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.address.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreateAddressDto) {
    if (dto.isDefault) {
      await this.prisma.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    return this.prisma.address.create({
      data: {
        userId,
        region: dto.region,
        city: dto.city,
        street: dto.street,
        home: dto.home,
        lat: dto.lat,
        lng: dto.lng,
        isDefault: dto.isDefault ?? false,
      },
    });
  }

  async setDefault(userId: string, id: string) {
    const address = await this.prisma.address.findUnique({ where: { id } });
    if (!address || address.userId !== userId)
      throw new NotFoundException('Address not found');

    await this.prisma.address.updateMany({
      where: { userId },
      data: { isDefault: false },
    });

    return this.prisma.address.update({
      where: { id },
      data: { isDefault: true },
    });
  }

  async remove(userId: string, id: string) {
    const address = await this.prisma.address.findUnique({ where: { id } });
    if (!address || address.userId !== userId)
      throw new NotFoundException('Address not found');


    const used = await this.prisma.order.count({ where: { addressId: id } });
    if (used > 0)
      throw new BadRequestException(
        'Bu address orderlarda ishlatilgan, o‘chirib bo‘lmaydi',
      );

    await this.prisma.address.delete({ where: { id } });
    return { message: 'Address deleted' };
  }
}
