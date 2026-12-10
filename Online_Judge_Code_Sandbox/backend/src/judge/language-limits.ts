import { BadRequestException } from '@nestjs/common';
import type { PrismaService } from '../prisma.service';
import { normalizeLanguage } from './judge.types';

export async function getLanguageAdjustedLimits(
  db: PrismaService,
  languageCode: string,
  baseTimeLimitMs: number,
  baseMemoryLimitMb: number,
) {
  const canonicalLanguage = normalizeLanguage(languageCode);
  const activeLanguages = await db.programmingLanguage.findMany({
    where: { isActive: true },
    select: { languageCode: true, timeMultiplier: true, memoryBonusMb: true },
  });
  const runtime = activeLanguages.find(
    (language) => normalizeLanguage(language.languageCode) === canonicalLanguage,
  );
  if (!runtime) {
    throw new BadRequestException(`Runtime for language "${languageCode}" is not active in the database.`);
  }

  return {
    timeLimitMs: Math.round(baseTimeLimitMs * runtime.timeMultiplier),
    memoryLimitMb: baseMemoryLimitMb + runtime.memoryBonusMb,
  };
}
