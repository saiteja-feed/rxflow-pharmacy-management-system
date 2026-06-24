import { IsInt } from 'class-validator';

export class AdjustStockDto {
  /** Positive to add stock (delivery/return), negative to remove it (dispense/correction). */
  @IsInt()
  delta: number;
}
