import { ScoringType } from '@prisma/client';
import { ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsEnum, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateContestDto {
  @IsString() @MinLength(1) @MaxLength(200)
  title!: string;

  @IsOptional() @IsString() @MaxLength(5000)
  description?: string;

  @IsISO8601({ strict: true })
  startsAt!: string;

  @IsISO8601({ strict: true })
  endsAt!: string;

  @IsEnum(ScoringType)
  scoringType!: ScoringType;

  @IsOptional() @IsInt() @Min(0) @Max(10080)
  freezeMinutes?: number;

  @IsOptional() @IsInt() @Min(0) @Max(1440)
  wrongPenaltyMinutes?: number;

  @IsOptional() @IsBoolean()
  proctoring?: boolean;

  @IsOptional() @IsBoolean()
  codePlayback?: boolean;

  @IsOptional() @IsArray() @ArrayUnique() @ArrayMaxSize(26) @IsUUID('all', { each: true })
  problemIds?: string[];
}

export class ContestProblemsDto {
  @IsArray() @ArrayUnique() @ArrayMaxSize(26) @IsUUID('all', { each: true })
  problemIds!: string[];
}

export class ContestSubmissionDto {
  @IsUUID()
  contestId!: string;

  @IsUUID()
  problemId!: string;

  @IsString() @MinLength(1) @MaxLength(20)
  language!: string;

  @IsString() @MinLength(1) @MaxLength(65536)
  sourceCode!: string;
}
