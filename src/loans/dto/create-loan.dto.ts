import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export const InterestModeEnum = ['daily', 'weekly', 'fixed'] as const;
export type InterestMode = (typeof InterestModeEnum)[number];

export class CreateLoanDto {
  @IsUUID()
  clientId!: string;

  @IsNumber()
  @Type(() => Number)
  @IsPositive()
  @Max(1_000_000_000)
  principal!: number;

  @IsEnum(InterestModeEnum)
  interestMode!: InterestMode;

  @IsNumber()
  @Type(() => Number)
  @IsPositive()
  @Max(10)
  interestRate!: number; // expressed as decimal per period (e.g., 0.05)

  @IsNumber()
  @Type(() => Number)
  @Min(0)
  @Max(5)
  penaltyRate!: number; // per day late

  @IsInt()
  @Type(() => Number)
  @Min(1)
  @Max(365)
  installments!: number;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsNumber()
  @Type(() => Number)
  @Min(0)
  @Max(1000)
  @IsOptional()
  scoreSnapshot?: number;

  @IsNotEmpty()
  rulesApplied!: Record<string, unknown>;
}
