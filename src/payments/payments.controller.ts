import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PaymentsService } from './payments.service';
import { InitPaymentDto } from './dto/init-payment.dto';
import { ConfirmPaymentDto } from './dto/confirm-payment.dto';

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('init')
  init(@Req() req: any, @Body() dto: InitPaymentDto) {
    return this.payments.init(req.user.sub, dto);
  }

  @Post('confirm')
  confirm(@Req() req: any, @Body() dto: ConfirmPaymentDto) {
    return this.payments.confirm(req.user.sub, dto);
  }

  @Patch(':id/fail')
  fail(@Req() req: any, @Param('id') id: string) {
    return this.payments.fail(req.user.sub, id);
  }

  @Get('my')
  my(@Req() req: any) {
    return this.payments.listMy(req.user.sub);
  }

  @Get(':id')
  get(@Req() req: any, @Param('id') id: string) {
    return this.payments.getById(req.user.sub, id);
  }
}
