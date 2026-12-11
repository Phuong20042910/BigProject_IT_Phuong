import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpException,
  HttpStatus,
  NotFoundException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ProblemStatus, ProblemVisibility, Role, TestVisibility } from '@prisma/client';
import { CurrentUser } from '../auth/auth.decorators';
import { OptionalJwtAuthGuard } from '../auth/auth.guards';
import type { AuthenticatedRequest, AuthUser } from '../auth/auth.types';
import { PrismaService } from '../prisma.service';
import { RunCodeDto } from './judge.dto';
import { isLanguageAllowed, outputsMatch } from './judge.types';
import { SandboxService } from './sandbox.service';

const DRY_RUN_WINDOW_MS = 60_000;
const DRY_RUN_MAX_PER_WINDOW = Number(process.env.DRY_RUN_RATE_LIMIT || 20);

@Controller('judge')
export class JudgeController {
  private readonly rateWindow = new Map<string, number[]>();

  constructor(
    private readonly db: PrismaService,
    private readonly sandbox: SandboxService,
  ) {}

  /**
   * Flow 3: Dry-Run (Run Code)
   * - Runs user code against sample or custom input in isolated sandbox
   * - Does NOT create a Submission record and does NOT affect contest penalty
   */
  @Post('run')
  @UseGuards(OptionalJwtAuthGuard)
  async runCode(
    @Body() dto: RunCodeDto,
    @CurrentUser() user: AuthUser | undefined,
    @Req() req: AuthenticatedRequest & { ip?: string },
  ) {
    this.enforceRateLimit(user?.userId || req.ip || 'anonymous');

    const problem = await this.db.problem.findUnique({
      where: { id: dto.problemId },
      include: {
        testCases: {
          where: { visibility: TestVisibility.SAMPLE },
          orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!problem) {
      throw new NotFoundException('Problem not found');
    }

    const isPrivileged =
      Boolean(user?.isSuperAdmin) ||
      Boolean(user?.roles.some((r) => r === Role.PS || r === Role.PR || r === Role.TA || r === Role.SA));

    const ownsTenantProblem = Boolean(user?.tenantId && user.tenantId === problem.tenantId);
    if (problem.visibility === ProblemVisibility.CONTEST_ONLY && !(isPrivileged && ownsTenantProblem)) {
      throw new NotFoundException('Problem not found');
    }
    if (problem.visibility === ProblemVisibility.TENANT_PRIVATE && !ownsTenantProblem) {
      throw new NotFoundException('Problem not found');
    }

    if (problem.status !== ProblemStatus.PUBLISHED && !isPrivileged) {
      throw new ForbiddenException('Problem is not published');
    }

    if (!isLanguageAllowed(dto.language, problem.allowedLanguages)) {
      throw new BadRequestException(
        `Language "${dto.language}" is not allowed for this problem (allowed: ${problem.allowedLanguages.join(', ')})`,
      );
    }

    let stdin = dto.customInput;
    let expectedOutput: string | undefined;

    if (stdin === undefined) {
      const idx = dto.sampleIndex ?? 0;
      const sample = problem.testCases[idx];
      stdin = sample?.input ?? '';
      expectedOutput = sample?.output;
    }

    const result = await this.sandbox.execute({
      language: dto.language,
      sourceCode: dto.sourceCode,
      stdin,
      timeLimitMs: problem.timeLimitMs,
      memoryLimitMb: problem.memoryLimitMb,
    });

    const matched =
      expectedOutput !== undefined && result.status === 'OK'
        ? outputsMatch(result.stdout, expectedOutput)
        : undefined;

    return {
      stdout: result.stdout,
      stderr: result.stderr || undefined,
      timeMs: result.timeMs,
      memoryKb: result.memoryKb,
      status: result.status,
      exitCode: result.exitCode,
      expectedOutput,
      matched,
      sandboxMode: result.sandboxMode,
    };
  }

  private enforceRateLimit(key: string) {
    const now = Date.now();
    const recent = (this.rateWindow.get(key) || []).filter((ts) => now - ts < DRY_RUN_WINDOW_MS);
    if (recent.length >= DRY_RUN_MAX_PER_WINDOW) {
      throw new HttpException(
        'Too many Run Code requests. Please wait a moment before trying again.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    recent.push(now);
    this.rateWindow.set(key, recent);
  }
}
