import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { DeliveryService } from './delivery.service';
import { CreateDeliveryMethodDto } from './dto/create-delivery-method.dto';

@ApiTags('Delivery')
@Controller('delivery-methods')
export class DeliveryController {
  constructor(private readonly delivery: DeliveryService) {}

  @Get()
  list() {
    return this.delivery.list();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post()
  create(@Body() dto: CreateDeliveryMethodDto) {
    return this.delivery.create(dto);
  }

  
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.delivery.remove(id);
  }
}
