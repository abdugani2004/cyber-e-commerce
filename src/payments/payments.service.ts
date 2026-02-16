import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { InitPaymentDto } from './dto/init-payment.dto';
import { ConfirmPaymentDto } from './dto/confirm-payment.dto';
import { randomUUID } from 'crypto';

type PaymentStatus = 'INIT' | 'SUCCESS' | 'FAILED';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async init(userId: string, dto: InitPaymentDto) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
    });

    if (!order || order.userId !== userId)
      throw new NotFoundException('Order not found');

    if (order.status === 'CANCELLED')
      throw new BadRequestException('Order cancelled');
    if (order.status === 'PAID')
      throw new BadRequestException('Order already paid');

    // INIT payment create (retry ham mumkin bo'lsin)
    const payment = await this.prisma.payment.create({
      data: {
        orderId: order.id,
        provider: dto.provider,
        amount: order.totalPrice,
        status: 'INIT',
      },
    });

    return {
      message: 'Payment initialized',
      payment,
    };
  }

  async confirm(userId: string, dto: ConfirmPaymentDto) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: dto.paymentId },
      include: { order: true },
    });

    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.order.userId !== userId)
      throw new BadRequestException('Not your order');

    if (payment.status !== 'INIT')
      throw new BadRequestException('Payment already processed');

    if (payment.order.status === 'CANCELLED')
      throw new BadRequestException('Order cancelled');

    const txId = dto.transactionId || randomUUID();

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'SUCCESS' as PaymentStatus,
          transactionId: txId,
        },
      });

      await tx.order.update({
        where: { id: payment.orderId },
        data: { status: 'PAID' },
      });

      return updatedPayment;
    });

    return {
      message: 'Payment confirmed',
      payment: updated,
    };
  }

  async fail(userId: string, paymentId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: true },
    });

    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.order.userId !== userId)
      throw new BadRequestException('Not your order');

    if (payment.status !== 'INIT')
      throw new BadRequestException('Payment already processed');

    const updated = await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'FAILED' },
    });

    return { message: 'Payment marked as FAILED', payment: updated };
  }

  getById(userId: string, id: string) {
    // order userId orqali tekshiramiz
    return this.prisma.payment.findFirst({
      where: { id, order: { userId } },
    });
  }

  listMy(userId: string) {
    return this.prisma.payment.findMany({
      where: { order: { userId } },
      orderBy: { createdAt: 'desc' },
      include: { order: true },
    });
  }
}
