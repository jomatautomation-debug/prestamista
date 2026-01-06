import { IsString, MaxLength } from 'class-validator';

export class ConfirmRequestDto {
  @IsString()
  @MaxLength(512)
  key!: string;
}
