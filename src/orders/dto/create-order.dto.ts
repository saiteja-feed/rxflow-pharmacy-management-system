import { Type } from 'class-transformer';
import { IsArray, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

class OrderLineDto {
  @IsString()
  medicineId: string;

  @IsInt()
  @Min(1)
  quantity: number;
}

export class CreateOrderDto {
  // Ignored when the caller is a Customer — they can only order for themselves.
  @IsOptional()
  @IsString()
  customerId?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  items: OrderLineDto[];

  @IsOptional()
  @IsString()
  paymentMode?: string;
}
