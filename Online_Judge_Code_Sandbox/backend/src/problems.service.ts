import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  ProblemDifficulty,
  ProblemStatus,
  ProblemVisibility,
  ScoringType,
  TestVisibility,
} from '@prisma/client';
import type { AuthUser } from './auth/auth.types';
import {
  CreateProblemDto,
  CreateSubtaskDto,
  CreateTestCaseDto,
  ReviewProblemDto,
  UpdateProblemDto,
  UpdateTestCaseDto,
  VerifySolutionDto,
} from './dto';
import { isLanguageAllowed, outputsMatch } from './judge/judge.types';
import { SandboxService } from './judge/sandbox.service';
import { PrismaService } from './prisma.service';

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return base || `problem-${Date.now()}`;
}

export interface ProblemListFilters {
  search?: string;
  difficulty?: ProblemDifficulty;
  tag?: string;
  scoringType?: ScoringType;
}

@Injectable()
export class ProblemsService {
  constructor(
    private readonly db: PrismaService,
    private readonly sandbox: SandboxService,
  ) {}

  async create(dto: CreateProblemDto, user?: AuthUser) {
    const { samples = [], subtasks = [], slug, ...data } = dto;
    const tenantId = user?.tenantId ?? null;
    const authorId = user && !user.viaApiKey ? user.userId : null;
    const finalSlug = slug ? slugify(slug) : `${slugify(dto.title)}-${Date.now().toString(36).slice(-4)}`;

    return this.db.problem.create({
      data: {
        ...data,
        slug: finalSlug,
        tenantId,
        authorId,
        status: ProblemStatus.DRAFT,
        testCases: {
          create: samples.map((s, idx) => ({
            ...s,
            visibility: TestVisibility.SAMPLE,
            orderIndex: idx,
          })),
        },
        subtasks: {
          create: subtasks.map((st, idx) => ({
            name: st.name,
            constraintsNote: st.constraintsNote ?? '',
            maxScore: st.maxScore,
            orderIndex: st.orderIndex ?? idx,
          })),
        },
      },
      include: {
        subtasks: { orderBy: { orderIndex: 'asc' } },
        testCases: { orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }] },
      },
    });
  }

  async listPublic(filters: ProblemListFilters, user?: AuthUser) {
    const where: Prisma.ProblemWhereInput = {
      status: ProblemStatus.PUBLISHED,
      OR: this.practiceVisibility(user),
    };

    if (filters.difficulty) where.difficulty = filters.difficulty;
    if (filters.scoringType) where.scoringType = filters.scoringType;
    if (filters.tag) where.tags = { has: filters.tag };
    if (filters.search?.trim()) {
      where.title = { contains: filters.search.trim(), mode: 'insensitive' };
    }

    const items = await this.db.problem.findMany({
      where,
      select: {
        id: true,
        slug: true,
        title: true,
        difficulty: true,
        tags: true,
        timeLimitMs: true,
        memoryLimitMb: true,
        allowedLanguages: true,
        scoringType: true,
        visibility: true,
        status: true,
        createdAt: true,
        author: { select: { id: true, fullName: true } },
        _count: {
          select: {
            testCases: true,
            subtasks: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return items;
  }

  async listAdmin(user?: AuthUser, status?: ProblemStatus) {
    const where: Prisma.ProblemWhereInput = {};
    if (status) where.status = status;
    if (user?.tenantId && !user.isSuperAdmin) {
      where.tenantId = user.tenantId;
    }

    return this.db.problem.findMany({
      where,
      select: {
        id: true,
        slug: true,
        title: true,
        difficulty: true,
        tags: true,
        timeLimitMs: true,
        memoryLimitMb: true,
        allowedLanguages: true,
        scoringType: true,
        visibility: true,
        status: true,
        isVerified: true,
        reviewComment: true,
        createdAt: true,
        updatedAt: true,
        author: { select: { id: true, fullName: true, email: true } },
        reviewer: { select: { id: true, fullName: true, email: true } },
        _count: { select: { testCases: true, subtasks: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  private practiceVisibility(user?: AuthUser): Prisma.ProblemWhereInput[] {
    return [
      { visibility: ProblemVisibility.GLOBAL_PUBLIC },
      ...(user?.tenantId ? [{ visibility: ProblemVisibility.TENANT_PRIVATE, tenantId: user.tenantId }] : []),
    ];
  }

  async getPublic(id: string, user?: AuthUser) {
    const problem = await this.db.problem.findFirst({
      where: { id, status: ProblemStatus.PUBLISHED, OR: this.practiceVisibility(user) },
      include: {
        author: { select: { id: true, fullName: true } },
        subtasks: {
          orderBy: { orderIndex: 'asc' },
          select: { id: true, name: true, constraintsNote: true, maxScore: true, orderIndex: true },
        },
        testCases: {
          where: { visibility: TestVisibility.SAMPLE },
          orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
          select: { id: true, input: true, output: true, explanation: true, orderIndex: true },
        },
      },
    });
    if (!problem) {
      throw new NotFoundException('Problem not found');
    }

    const hiddenTestCount = await this.db.testCase.count({
      where: { problemId: id, visibility: TestVisibility.HIDDEN },
    });

    return {
      ...problem,
      hiddenTestCount,
    };
  }

  async getDraft(id: string) {
    const problem = await this.db.problem.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, fullName: true, email: true } },
        reviewer: { select: { id: true, fullName: true, email: true } },
        subtasks: { orderBy: { orderIndex: 'asc' } },
        testCases: { orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }] },
      },
    });
    if (!problem) {
      throw new NotFoundException('Problem not found');
    }
    return problem;
  }

  async update(id: string, dto: UpdateProblemDto) {
    const existing = await this.db.problem.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Problem not found');

    if (existing.status !== ProblemStatus.DRAFT && existing.status !== ProblemStatus.REJECTED) {
      throw new ConflictException(`Cannot edit problem in status "${existing.status}". Only DRAFT or REJECTED can be edited.`);
    }

    const invalidateVerification =
      dto.timeLimitMs !== undefined ||
      dto.memoryLimitMb !== undefined ||
      dto.allowedLanguages !== undefined;

    return this.db.problem.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.slug ? { slug: slugify(dto.slug) } : {}),
        ...(invalidateVerification ? { isVerified: false } : {}),
      },
      include: {
        subtasks: { orderBy: { orderIndex: 'asc' } },
        testCases: { orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }] },
      },
    });
  }

  // =========================================================
  // Subtasks (IOI Scoring)
  // =========================================================

  async addSubtask(problemId: string, dto: CreateSubtaskDto) {
    const problem = await this.assertEditableProblem(problemId);
    const count = await this.db.subtask.count({ where: { problemId: problem.id } });
    return this.db.subtask.create({
      data: {
        problemId: problem.id,
        name: dto.name,
        constraintsNote: dto.constraintsNote ?? '',
        maxScore: dto.maxScore,
        orderIndex: dto.orderIndex ?? count,
      },
    });
  }

  async deleteSubtask(problemId: string, subtaskId: string) {
    await this.assertEditableProblem(problemId);
    const existing = await this.db.subtask.findFirst({ where: { id: subtaskId, problemId } });
    if (!existing) throw new NotFoundException('Subtask not found');
    await this.db.subtask.delete({ where: { id: subtaskId } });
    return { deleted: true, id: subtaskId };
  }

  // =========================================================
  // Test Cases (Sample & Hidden)
  // =========================================================

  async addTest(problemId: string, dto: CreateTestCaseDto) {
    await this.assertEditableProblem(problemId);

    if (dto.subtaskId) {
      const st = await this.db.subtask.findFirst({ where: { id: dto.subtaskId, problemId } });
      if (!st) throw new BadRequestException('Subtask does not belong to this problem');
    }

    const count = await this.db.testCase.count({ where: { problemId } });
    const created = await this.db.testCase.create({
      data: {
        problemId,
        subtaskId: dto.subtaskId ?? null,
        input: dto.input,
        output: dto.output,
        explanation: dto.explanation,
        visibility: dto.visibility,
        orderIndex: dto.orderIndex ?? count,
      },
    });

    await this.db.problem.update({ where: { id: problemId }, data: { isVerified: false } });
    return created;
  }

  async tests(problemId: string) {
    const exists = await this.db.problem.findUnique({ where: { id: problemId }, select: { id: true } });
    if (!exists) throw new NotFoundException('Problem not found');
    return this.db.testCase.findMany({
      where: { problemId },
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async updateTest(problemId: string, testCaseId: string, dto: UpdateTestCaseDto) {
    await this.assertEditableProblem(problemId);
    const existing = await this.db.testCase.findFirst({ where: { id: testCaseId, problemId } });
    if (!existing) throw new NotFoundException('Test case not found');

    if (dto.subtaskId) {
      const st = await this.db.subtask.findFirst({ where: { id: dto.subtaskId, problemId } });
      if (!st) throw new BadRequestException('Subtask does not belong to this problem');
    }

    const updated = await this.db.testCase.update({
      where: { id: testCaseId },
      data: dto,
    });
    await this.db.problem.update({ where: { id: problemId }, data: { isVerified: false } });
    return updated;
  }

  async deleteTest(problemId: string, testCaseId: string) {
    await this.assertEditableProblem(problemId);
    const existing = await this.db.testCase.findFirst({ where: { id: testCaseId, problemId } });
    if (!existing) throw new NotFoundException('Test case not found');

    await this.db.testCase.delete({ where: { id: testCaseId } });
    await this.db.problem.update({ where: { id: problemId }, data: { isVerified: false } });
    return { deleted: true, id: testCaseId };
  }

  // =========================================================
  // Reference Solution Verification (uses Flow 3 Sandbox)
  // =========================================================

  async verifySolution(problemId: string, dto: VerifySolutionDto) {
    const problem = await this.db.problem.findUnique({
      where: { id: problemId },
      include: {
        testCases: { orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }] },
      },
    });
    if (!problem) throw new NotFoundException('Problem not found');

    if (!isLanguageAllowed(dto.language, problem.allowedLanguages)) {
      throw new BadRequestException(
        `Language "${dto.language}" is not allowed for this problem`,
      );
    }
    if (problem.testCases.length === 0) {
      throw new BadRequestException('Cannot verify solution: problem has no test cases');
    }

    const results: Array<{
      testCaseId: string;
      visibility: TestVisibility;
      verdict: 'AC' | 'WA' | 'TLE' | 'MLE' | 'RE' | 'CE' | 'SYSTEM_ERROR';
      timeMs: number;
      stderr?: string;
    }> = [];

    let passedCount = 0;

    for (const tc of problem.testCases) {
      const exec = await this.sandbox.execute({
        language: dto.language,
        sourceCode: dto.sourceCode,
        stdin: tc.input,
        timeLimitMs: problem.timeLimitMs,
        memoryLimitMb: problem.memoryLimitMb,
      });

      let verdict: 'AC' | 'WA' | 'TLE' | 'MLE' | 'RE' | 'CE' | 'SYSTEM_ERROR';
      if (exec.status === 'OK') {
        const matched = outputsMatch(exec.stdout, tc.output);
        verdict = matched ? 'AC' : 'WA';
        if (matched) passedCount += 1;
      } else {
        verdict = exec.status;
      }

      results.push({
        testCaseId: tc.id,
        visibility: tc.visibility,
        verdict,
        timeMs: exec.timeMs,
        stderr: exec.stderr || undefined,
      });

      if (exec.status === 'CE' || exec.status === 'SYSTEM_ERROR') {
        break;
      }
    }

    const allPassed = passedCount === problem.testCases.length;

    await this.db.problem.update({
      where: { id: problemId },
      data: {
        referenceSolution: dto.sourceCode,
        referenceLanguage: dto.language,
        isVerified: allPassed,
      },
    });

    return {
      problemId,
      verified: allPassed,
      passedCount,
      totalTests: problem.testCases.length,
      sandboxMode: this.sandbox.getSandboxMode(),
      results,
    };
  }

  // =========================================================
  // Review & Publish Workflow
  // =========================================================

  async submitForReview(problemId: string) {
    const problem = await this.assertEditableProblem(problemId);
    await this.validateReadyForPublish(problem.id, problem.scoringType);

    return this.db.problem.update({
      where: { id: problemId },
      data: {
        status: ProblemStatus.IN_REVIEW,
        reviewComment: null,
      },
    });
  }

  async review(problemId: string, dto: ReviewProblemDto, reviewer?: AuthUser) {
    const problem = await this.db.problem.findUnique({ where: { id: problemId } });
    if (!problem) throw new NotFoundException('Problem not found');
    if (problem.status !== ProblemStatus.IN_REVIEW) {
      throw new ConflictException(`Problem must be IN_REVIEW to be reviewed (current: ${problem.status})`);
    }

    const nextStatus =
      dto.decision === 'APPROVE' ? ProblemStatus.APPROVED : ProblemStatus.REJECTED;

    return this.db.problem.update({
      where: { id: problemId },
      data: {
        status: nextStatus,
        reviewComment: dto.comment ?? null,
        reviewerId: reviewer && !reviewer.viaApiKey ? reviewer.userId : null,
      },
    });
  }

  async publish(problemId: string) {
    return this.db.$transaction(async (tx) => {
      const problem = await tx.problem.findUnique({ where: { id: problemId } });
      if (!problem) throw new NotFoundException('Problem not found');
      if (problem.status === ProblemStatus.PUBLISHED) {
        throw new ConflictException('Problem is already published');
      }
      if (problem.status === ProblemStatus.REJECTED) {
        throw new ConflictException('Rejected problem must be edited before publishing');
      }

      const hiddenCount = await tx.testCase.count({
        where: { problemId, visibility: TestVisibility.HIDDEN },
      });
      if (hiddenCount < 1) {
        throw new BadRequestException('At least one hidden test case is required to publish');
      }

      if (problem.scoringType === ScoringType.IOI) {
        const subtasks = await tx.subtask.findMany({ where: { problemId } });
        if (subtasks.length === 0) {
          throw new BadRequestException('IOI problem must have at least one subtask');
        }
      }

      return tx.problem.update({
        where: { id: problemId },
        data: { status: ProblemStatus.PUBLISHED },
      });
    });
  }

  private async assertEditableProblem(problemId: string) {
    const problem = await this.db.problem.findUnique({ where: { id: problemId } });
    if (!problem) throw new NotFoundException('Problem not found');
    if (problem.status !== ProblemStatus.DRAFT && problem.status !== ProblemStatus.REJECTED) {
      throw new ConflictException(`Only DRAFT or REJECTED problems can be modified (current: ${problem.status})`);
    }
    return problem;
  }

  private async validateReadyForPublish(problemId: string, scoringType: ScoringType) {
    const [sampleCount, hiddenCount] = await Promise.all([
      this.db.testCase.count({ where: { problemId, visibility: TestVisibility.SAMPLE } }),
      this.db.testCase.count({ where: { problemId, visibility: TestVisibility.HIDDEN } }),
    ]);

    if (sampleCount < 1) {
      throw new BadRequestException('At least one sample test case is required');
    }
    if (hiddenCount < 1) {
      throw new BadRequestException('At least one hidden test case is required');
    }

    if (scoringType === ScoringType.IOI) {
      const subtasks = await this.db.subtask.findMany({ where: { problemId } });
      if (subtasks.length === 0) {
        throw new BadRequestException('IOI problem must define at least one subtask');
      }
    }
  }
}
