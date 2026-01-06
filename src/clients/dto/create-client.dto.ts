import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  Max,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateClientDto {
  @IsString()
  @MaxLength(240)
  @Matches(/^[^\d]+$/, { message: 'fullName must not contain numbers' })
  fullName!: string;

  @IsString()
  @MinLength(5)
  @MaxLength(32)
  nationalId!: string;

  @IsString()
  @MinLength(5)
  @MaxLength(32)
  phonePrimary!: string;

  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(32)
  phoneSecondary?: string;

  @IsString()
  @MaxLength(320)
  address!: string;

  @IsString()
  @MaxLength(160)
  barrio!: string;

  @IsString()
  @MaxLength(160)
  ciudad!: string;

  @IsString()
  @MaxLength(240)
  @IsOptional()
  reference?: string;

  @IsLatitude()
  @Type(() => Number)
  latitude!: number;

  @IsLongitude()
  @Type(() => Number)
  longitude!: number;

  @IsString()
  @MaxLength(512)
  clientPhotoUrl!: string;

  @IsString()
  @MaxLength(64)
  clientPhotoMime!: string;

  @IsNumber()
  @Type(() => Number)
  @Max(25_000_000)
  clientPhotoSize!: number;

  @IsString()
  @MaxLength(128)
  clientPhotoChecksum!: string;

  @IsDateString()
  clientPhotoCapturedAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  housePhotoUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  housePhotoMime?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Max(25_000_000)
  housePhotoSize?: number;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  housePhotoChecksum?: string;

  @IsOptional()
  @IsDateString()
  housePhotoCapturedAt?: string;

  // Loan initial
  @IsNumber()
  @IsPositive()
  principal!: number;

  @IsNumber()
  @IsPositive()
  interestRate!: number;

  @IsEnum(['daily', 'weekly'] as const)
  frequency!: 'daily' | 'weekly';

  @IsNumber()
  @IsPositive()
  installments!: number;

  @IsNumber()
  @IsPositive()
  installmentAmount!: number;

  @IsDateString()
  startDate!: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  collectionDay?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  observations?: string;
}
