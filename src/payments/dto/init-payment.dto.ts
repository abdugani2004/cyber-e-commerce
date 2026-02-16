import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class InitPaymentDto {
  @ApiProperty()
  @IsString()
  orderId!: string;

  @ApiProperty({ example: 'FAKE' })
  @IsString()
  provider!: string;
}
