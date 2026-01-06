import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

export const MissedReasonEnum = ['not_found', 'refused', 'other'] as const;
export type MissedReason = (typeof MissedReasonEnum)[number];

export class CreatePaymentDto {
  @IsUUID()
  loanId!: string;

  @IsNumber()
  @Type(() => Number)
  @Min(0)
  @Max(1_000_000_000)
  amount!: number;

  @IsString()
  @IsNotEmpty()
  method!: string;

  @IsNumber()
  @Type(() => Number)
  @Min(-90)
  @Max(90)
  latitude!: number;

  @IsNumber()
  @Type(() => Number)
  @Min(-180)
  @Max(180)
  longitude!: number;

  @ValidateIf((o) => o.amount === 0)
  @IsEnum(MissedReasonEnum)
  reason?: MissedReason;

  @ValidateIf((o) => o.amount === 0)
  @IsString()
  @IsNotEmpty()
  evidenceVideoUrl?: string;

  @ValidateIf((o) => o.amount === 0)
  @IsString()
  @IsNotEmpty()
  evidenceVideoMime?: string;

  @ValidateIf((o) => o.amount === 0)
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  @Max(200_000_000)
  evidenceVideoSize?: number;

  @ValidateIf((o) => o.amount === 0)
  @IsString()
  @IsNotEmpty()
  evidenceVideoChecksum?: string;

  @ValidateIf((o) => o.amount === 0)
  @IsDateString()
  evidenceVideoCapturedAt?: string;
}
