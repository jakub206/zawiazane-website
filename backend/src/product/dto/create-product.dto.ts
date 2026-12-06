import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, Min, IsOptional } from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ example: 'Torba falbana krata duża' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 249.99 })
  @IsNumber()
  @Min(0)
  price!: number;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(0)
  quantity!: number;

  @ApiProperty({ example: 'Torba falbana w kratkę rozmiar duży' })
  @IsString()
  description!: string;

  @ApiProperty({ example: 'https://example.com/image.jpg' })
  @IsString()
  imageUrl!: string;
}