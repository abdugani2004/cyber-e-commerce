import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateDeliveryMethodDto } from './dto/create-delivery-method.dto';

@Injectable()
export class DeliveryService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.deliveryMethod.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  create(dto: CreateDeliveryMethodDto) {
    return this.prisma.deliveryMethod.create({ data: dto });
  }

  async remove(id: string) {
    const exists = await this.prisma.deliveryMethod.findUnique({
      where: { id },
    });
    if (!exists) throw new NotFoundException('Delivery method not found');

    await this.prisma.deliveryMethod.delete({ where: { id } });
    return { message: 'Delivery method deleted' };
  }
}
