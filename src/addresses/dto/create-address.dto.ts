import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateAddressDto {
  @ApiProperty({ example: 'Samarqand viloyati' })
  @IsString()
  region!: string;

  @ApiProperty({ example: 'Samarqand' })
  @IsString()
  city!: string;

  @ApiProperty({ example: 'Registon ko‘chasi' })
  @IsString()
  street!: string;

  @ApiProperty({ example: '12-uy' })
  @IsString()
  home!: string;

  @ApiPropertyOptional({ example: 39.6542 })
  @IsOptional()
  @IsNumber()
  lat?: number;

  @ApiPropertyOptional({ example: 66.9597 })
  @IsOptional()
  @IsNumber()
  lng?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
