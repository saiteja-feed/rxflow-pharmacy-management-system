import { IsOptional, IsString } from 'class-validator';

export class CreatePrescriptionDto {
  @IsOptional()
  @IsString()
  doctorName?: string;

  @IsString()
  items: string;

  // In production this would be a signed upload URL (e.g. S3); kept as a plain
  // string for now so the endpoint shape is stable once file storage is wired up.
  @IsOptional()
  @IsString()
  fileUrl?: string;
}
