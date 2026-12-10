import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ScoringType } from '@prisma/client';

export class CreateContestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsDateString()
  startsAt!: string;

  @IsInt()
  @Min(30)
  @Max(600)
  durationMinutes!: number;

  @IsInt()
  @Min(0)
  @Max(600)
  freezeMinutes!: number;

  @IsEnum(ScoringType)
  scoringType!: ScoringType;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  problemIds!: string[];

  @IsBoolean()
  proctoring!: boolean;

  @IsBoolean()
  codePlayback!: boolean;
}
