import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class PresignRequestDto {
  @IsString()
  @MaxLength(128)
  mime!: string;

  @IsInt()
  @Min(1)
  size!: number;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  filename?: string;
}
