import { IsBoolean } from 'class-validator';

export class UpdateLenderStatusDto {
  @IsBoolean()
  isActive!: boolean;
}
