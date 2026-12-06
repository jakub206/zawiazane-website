import { ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryMethod, Status } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class AdminOrderFilterDto {
  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;

  @ApiPropertyOptional({ enum: DeliveryMethod })
  @IsOptional()
  @IsEnum(DeliveryMethod)
  deliveryMethod?: DeliveryMethod;

  @ApiPropertyOptional({ description: 'Order ID, customer, email, or phone' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class AdminOrderItemDto {
  @ApiPropertyOptional()
  @IsInt()
  @Min(1)
  productId!: number;

  @ApiPropertyOptional()
  @IsInt()
  @Min(1)
  quantity!: number;
}

export class UpdateAdminOrderDto {
  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  customerName?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  customerSurname?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  customerEmail?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^(?:\+48)?[0-9]{9}$/)
  customerPhone?: string | null;

  @ApiPropertyOptional({ enum: DeliveryMethod })
  @IsOptional()
  @IsEnum(DeliveryMethod)
  deliveryMethod?: DeliveryMethod;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  shippingStreet?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^[0-9]{2}-?[0-9]{3}$/)
  shippingPostalCode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  shippingCity?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  parcelLockerCode?: string | null;

  @ApiPropertyOptional({ type: [AdminOrderItemDto] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AdminOrderItemDto)
  items?: AdminOrderItemDto[];
}
