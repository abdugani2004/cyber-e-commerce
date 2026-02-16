import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class ConfirmPaymentDto {
  @ApiProperty()
  @IsString()
  paymentId!: string;

  
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  transactionId?: string;
}
