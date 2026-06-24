import { IsEnum } from 'class-validator';
import { PrescriptionStatus } from '../prescription.entity';

export class UpdatePrescriptionStatusDto {
  @IsEnum(PrescriptionStatus)
  status: PrescriptionStatus;
}
