import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateMedicineDto {
  @IsString()
  name: string;

  @IsString()
  category: string;

  @IsString()
  batch: string;

  @IsString()
  expiryDate: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsNumber()
  @Min(0)
  stock: number;

  @IsNumber()
  @Min(0)
  reorderLevel: number;

  @IsOptional()
  @IsString()
  supplierId?: string;
}
