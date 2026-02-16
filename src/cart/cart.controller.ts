import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@ApiTags('Cart')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  getCart(@Req() req: any) {
    return this.cart.getCart(req.user.sub);
  }

  @Post()
  add(@Req() req: any, @Body() dto: AddToCartDto) {
    return this.cart.addToCart(req.user.sub, dto);
  }

  @Patch(':itemId')
  update(
    @Req() req: any,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cart.updateQuantity(req.user.sub, itemId, dto);
  }

  @Delete(':itemId')
  remove(@Req() req: any, @Param('itemId') itemId: string) {
    return this.cart.removeItem(req.user.sub, itemId);
  }
}
