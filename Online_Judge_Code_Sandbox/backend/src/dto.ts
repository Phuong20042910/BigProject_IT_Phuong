import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  ProblemDifficulty,
  ProblemVisibility,
  ScoringType,
  TestVisibility,
} from '@prisma/client';
import { ALLOWED_LANGUAGES } from './judge/judge.types';

export class SampleDto {
  @IsString()
  @MaxLength(100000)
  input!: string;

  @IsString()
  @MaxLength(100000)
  output!: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  explanation?: string;
}

export class CreateSubtaskDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  constraintsNote?: string;

  @IsInt()
  @Min(1)
  @Max(1000)
  maxScore!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  orderIndex?: number;
}

export class CreateProblemDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  slug?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsEnum(ProblemDifficulty)
  difficulty?: ProblemDifficulty;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsString()
  @MinLength(1)
  @MaxLength(100000)
  statement!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  inputDescription!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  outputDescription!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  constraints!: string;

  @IsInt()
  @Min(100)
  @Max(60000)
  timeLimitMs!: number;

  @IsInt()
  @Min(16)
  @Max(4096)
  memoryLimitMb!: number;

  @IsArray()
  @ArrayUnique()
  @IsIn(ALLOWED_LANGUAGES, { each: true })
  allowedLanguages!: string[];

  @IsOptional()
  @IsEnum(ScoringType)
  scoringType?: ScoringType;

  @IsOptional()
  @IsEnum(ProblemVisibility)
  visibility?: ProblemVisibility;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SampleDto)
  samples?: SampleDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSubtaskDto)
  subtasks?: CreateSubtaskDto[];
}

export class UpdateProblemDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  slug?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsEnum(ProblemDifficulty)
  difficulty?: ProblemDifficulty;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100000)
  statement?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  inputDescription?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  outputDescription?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  constraints?: string;

  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(60000)
  timeLimitMs?: number;

  @IsOptional()
  @IsInt()
  @Min(16)
  @Max(4096)
  memoryLimitMb?: number;

  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsIn(ALLOWED_LANGUAGES, { each: true })
  allowedLanguages?: string[];

  @IsOptional()
  @IsEnum(ScoringType)
  scoringType?: ScoringType;

  @IsOptional()
  @IsEnum(ProblemVisibility)
  visibility?: ProblemVisibility;
}

export class CreateTestCaseDto extends SampleDto {
  @IsEnum(TestVisibility)
  visibility!: TestVisibility;

  @IsOptional()
  @IsUUID()
  subtaskId?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  orderIndex?: number;
}

export class UpdateTestCaseDto {
  @IsOptional()
  @IsString()
  @MaxLength(100000)
  input?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000)
  output?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  explanation?: string;

  @IsOptional()
  @IsEnum(TestVisibility)
  visibility?: TestVisibility;

  @IsOptional()
  @IsUUID()
  subtaskId?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  orderIndex?: number;
}

export class VerifySolutionDto {
  @IsString()
  @IsIn(ALLOWED_LANGUAGES)
  language!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(65536)
  sourceCode!: string;
}

export class ReviewProblemDto {
  @IsIn(['APPROVE', 'REJECT'])
  decision!: 'APPROVE' | 'REJECT';

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  comment?: string;
}

export class RequestPublicVisibilityDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  comment!: string;
}
