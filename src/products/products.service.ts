import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { ListProductsDto } from './dto/list-products.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(dto: ListProductsDto) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };

    if (dto.category) where.category = dto.category;

    if (dto.q) {
      where.OR = [
        { title: { contains: dto.q, mode: 'insensitive' } },
        { description: { contains: dto.q, mode: 'insensitive' } },
      ];
    }

    const orderBy: Prisma.ProductOrderByWithRelationInput =
      dto.sort === 'price_asc'
        ? { price: Prisma.SortOrder.asc }
        : dto.sort === 'price_desc'
          ? { price: Prisma.SortOrder.desc }
          : { createdAt: Prisma.SortOrder.desc };

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return { page, limit, total, items };
  }

  async getById(id: string) {
    return this.prisma.product.findFirst({
      where: { id, isActive: true },
    });
  }
}
