import { ArrayNotEmpty, ArrayUnique, IsArray, IsEnum, IsInt, IsIn, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { TestVisibility } from '@prisma/client';
const languages = ['cpp', 'python', 'java', 'javascript', 'go'] as const;
export class SampleDto {
  @IsString() @MaxLength(100000) input!: string;
  @IsString() @MaxLength(100000) output!: string;
  @IsOptional() @IsString() @MaxLength(10000) explanation?: string;
}
export class CreateProblemDto {
  @IsString() @MinLength(1) @MaxLength(200) title!: string;
  @IsString() @MinLength(1) @MaxLength(100000) statement!: string;
  @IsString() @MinLength(1) @MaxLength(10000) inputDescription!: string;
  @IsString() @MinLength(1) @MaxLength(10000) outputDescription!: string;
  @IsString() @MinLength(1) @MaxLength(10000) constraints!: string;
  @IsInt() @Min(1) @Max(60000) timeLimitMs!: number;
  @IsInt() @Min(1) @Max(4096) memoryLimitMb!: number;
  @IsArray() @ArrayNotEmpty() @ArrayUnique() @IsIn(languages, { each: true }) allowedLanguages!: string[];
  @IsOptional() @IsArray() @ValidateNested({each:true}) @Type(() => SampleDto) samples?: SampleDto[];
}
export class UpdateProblemDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(200) title?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(100000) statement?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(10000) inputDescription?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(10000) outputDescription?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(10000) constraints?: string;
  @IsOptional() @IsInt() @Min(1) @Max(60000) timeLimitMs?: number;
  @IsOptional() @IsInt() @Min(1) @Max(4096) memoryLimitMb?: number;
  @IsOptional() @IsArray() @ArrayNotEmpty() @ArrayUnique() @IsIn(languages, {each:true}) allowedLanguages?: string[];
}
export class CreateTestCaseDto extends SampleDto {
  @IsEnum(TestVisibility) visibility!: TestVisibility;
}

