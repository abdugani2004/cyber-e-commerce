import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class CheckoutDto {
  @ApiProperty()
  @IsString()
  addressId!: string;

  @ApiProperty()
  @IsString()
  deliveryMethodId!: string;
}
