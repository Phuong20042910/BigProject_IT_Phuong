import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
import { ALLOWED_LANGUAGES } from './judge.types';

export class RunCodeDto {
  @IsUUID()
  problemId!: string;

  @IsString()
  @IsIn(ALLOWED_LANGUAGES)
  language!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(65536)
  sourceCode!: string;

  @IsOptional()
  @IsString()
  @MaxLength(65536)
  customInput?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  sampleIndex?: number;

  @IsOptional()
  @IsBoolean()
  runAllTests?: boolean;
}
