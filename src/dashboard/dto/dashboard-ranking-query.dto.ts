import { IsDateString, IsOptional } from 'class-validator';

export class DashboardRankingQueryDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}
