import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum OrderDeliveryMethod {
  HOME_DELIVERY = 'HOME_DELIVERY',
  PARCEL_LOCKER = 'PARCEL_LOCKER',
}

export class OrderCustomerDto {
  @ApiProperty({ example: 'Jan' })
  @IsString()
  @MinLength(1)
  name!: string;

  @ApiProperty({ example: 'Kowalski' })
  @IsString()
  @MinLength(1)
  surname!: string;

  @ApiProperty({ example: 'jan@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '+48123456789' })
  @Matches(/^(?:\+48)?[0-9]{9}$/)
  phone!: string;

  @ApiPropertyOptional({ enum: OrderDeliveryMethod })
  @IsOptional()
  @IsEnum(OrderDeliveryMethod)
  deliveryMethod?: OrderDeliveryMethod;

  @ApiProperty({ example: 'Kwiatowa 12/3' })
  @ValidateIf(
    (customer: OrderCustomerDto) =>
      !customer.deliveryMethod ||
      customer.deliveryMethod === OrderDeliveryMethod.HOME_DELIVERY,
  )
  @IsString()
  @MinLength(1)
  street?: string;

  @ApiProperty({ example: '00-000' })
  @ValidateIf(
    (customer: OrderCustomerDto) =>
      !customer.deliveryMethod ||
      customer.deliveryMethod === OrderDeliveryMethod.HOME_DELIVERY,
  )
  @Matches(/^[0-9]{2}-?[0-9]{3}$/)
  postalCode?: string;

  @ApiProperty({ example: 'Warszawa' })
  @ValidateIf(
    (customer: OrderCustomerDto) =>
      !customer.deliveryMethod ||
      customer.deliveryMethod === OrderDeliveryMethod.HOME_DELIVERY ||
      customer.deliveryMethod === OrderDeliveryMethod.PARCEL_LOCKER,
  )
  @IsString()
  @MinLength(1)
  city!: string;

  @ApiPropertyOptional({ example: 'WAW123M' })
  @ValidateIf(
    (customer: OrderCustomerDto) =>
      customer.deliveryMethod === OrderDeliveryMethod.PARCEL_LOCKER,
  )
  @IsString()
  @MinLength(1)
  parcelLockerCode?: string;
}

export class OrderItemDto {
  @ApiProperty({ example: 1, description: 'product ID' })
  @IsInt()
  productId!: number;

  @ApiProperty({ example: 2, description: 'Quantity of items ordered' })
  @IsInt()
  @Min(1, { message: 'Quantity must be at least 1.' })
  quantity!: number;
}

export class CreateOrderDto {
  @ApiProperty({
    type: [OrderItemDto],
    description: 'List of items in the cart',
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Order must contain at least one product.' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];

  @ApiPropertyOptional({ example: 1, description: 'Optional user ID' })
  @IsOptional()
  @IsInt()
  userId?: number;

  @ApiPropertyOptional({ type: OrderCustomerDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => OrderCustomerDto)
  customer?: OrderCustomerDto;
}