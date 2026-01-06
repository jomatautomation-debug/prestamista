import { IsDateString, IsOptional } from 'class-validator';

export class CreateDailyClosureDto {
  @IsOptional()
  @IsDateString()
  date?: string; // yyyy-mm-dd based on server timezone
}
