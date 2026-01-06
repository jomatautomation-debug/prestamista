import { Transform } from 'class-transformer';
import { IsBoolean, IsDateString, IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

const toBoolean = (value: unknown): boolean | unknown => {
  if (value === true || value === 'true' || value === '1' || value === 1) return true;
  if (value === false || value === 'false' || value === '0' || value === 0) return false;
  return value;
};

export class CreateLenderDto {
  @IsEmail()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  email!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(120)
  password!: string;

  @IsString()
  @MinLength(4)
  @MaxLength(240)
  fullName!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(32)
  phone!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  zone!: string;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => toBoolean(value))
  isActive?: boolean;

  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(128)
  documentId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  address?: string | null;

  @IsOptional()
  @IsDateString()
  startDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  profilePhotoUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  vehicleType?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  vehiclePlate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  vehicleColor?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  vehicleNotes?: string | null;
}
