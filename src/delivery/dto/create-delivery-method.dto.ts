import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Min } from 'class-validator';

export class CreateDeliveryMethodDto {
  @ApiProperty({ example: 'STANDARD' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 15000 })
  @IsInt()
  @Min(0)
  price!: number;

  @ApiProperty({ example: 180 })
  @IsInt()
  @Min(1)
  etaMinutes!: number;
}
