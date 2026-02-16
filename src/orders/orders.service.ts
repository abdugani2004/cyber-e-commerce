import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CheckoutDto } from './dto/checkout.dto';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async checkout(userId: string, dto: CheckoutDto) {
    
    const address = await this.prisma.address.findUnique({
      where: { id: dto.addressId },
    });
    if (!address || address.userId !== userId)
      throw new NotFoundException('Address not found');

    
    const delivery = await this.prisma.deliveryMethod.findUnique({
      where: { id: dto.deliveryMethodId },
    });
    if (!delivery) throw new NotFoundException('Delivery method not found');

    
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true } } },
    });
    if (!cart) throw new BadRequestException('Cart not found');

    if (cart.items.length === 0) throw new BadRequestException('Cart is empty');

    let subtotal = 0;

    for (const item of cart.items) {
      if (!item.product.isActive)
        throw new BadRequestException(
          `Product inactive: ${item.product.title}`,
        );
      if (item.product.stock < item.quantity)
        throw new BadRequestException(
          `Stock yetarli emas: ${item.product.title}`,
        );
      subtotal += item.product.price * item.quantity;
    }

    const total = subtotal + delivery.price;

    const order = await this.prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          userId,
          addressId: dto.addressId,
          deliveryMethodId: dto.deliveryMethodId,
          status: 'PENDING',
          totalPrice: total,
          items: {
            create: cart.items.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              priceSnapshot: i.product.price,
            })),
          },
        },
        include: { items: true, deliveryMethod: true, address: true },
      });

      
      for (const i of cart.items) {
        await tx.product.update({
          where: { id: i.productId },
          data: { stock: { decrement: i.quantity } },
        });
      }

      
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return created;
    });

    return {
      message: 'Order created',
      order,
      breakdown: {
        subtotal,
        deliveryPrice: delivery.price,
        total,
      },
    };
  }

  myOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { items: true, deliveryMethod: true, address: true },
    });
  }

  async cancel(userId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order || order.userId !== userId)
      throw new NotFoundException('Order not found');

    if (order.status !== 'PENDING') {
      throw new BadRequestException('Only PENDING orders can be cancelled');
    }

    
    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { status: 'CANCELLED' },
      });

      for (const i of order.items) {
        await tx.product.update({
          where: { id: i.productId },
          data: { stock: { increment: i.quantity } },
        });
      }
    });

    return { message: 'Order cancelled' };
  }
}
