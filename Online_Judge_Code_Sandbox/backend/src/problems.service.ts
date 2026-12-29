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
  VisibilityRequestStatus,
  Role,
  ScoringType,
  TestVisibility,
} from '@prisma/client';
import type { AuthUser } from './auth/auth.types';
import {
  CreateProblemDto,
  CreateSubtaskDto,
  CreateTestCaseDto,
  ReviewProblemDto,
  RequestPublicVisibilityDto,
  UpdateProblemDto,
  UpdateTestCaseDto,
  VerifySolutionDto,
} from './dto';
import { isLanguageAllowed, outputsMatch } from './judge/judge.types';
import { getLanguageAdjustedLimits } from './judge/language-limits';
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
    const activeLanguages = await this.db.programmingLanguage.findMany({
      where: { isActive: true },
      select: { languageCode: true },
    });
    const activeLanguageCodes = activeLanguages.map(({ languageCode }) => languageCode);
    const requestedLanguages = data.allowedLanguages.length
      ? data.allowedLanguages.filter((code) => activeLanguageCodes.includes(code))
      : activeLanguageCodes;
    if (requestedLanguages.length === 0) {
      throw new BadRequestException('Không có ngôn ngữ đang hoạt động trong database để gán cho đề.');
    }
    const tenantId = user?.tenantId ?? null;
    const authorId = user && !user.viaApiKey ? user.userId : null;
    const finalSlug = slug ? slugify(slug) : `${slugify(dto.title)}-${Date.now().toString(36).slice(-4)}`;

    return this.db.problem.create({
      data: {
        ...data,
        allowedLanguages: requestedLanguages,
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
        scoringType: true,
        author: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return items;
  }

  async listAdmin(user: AuthUser, status?: ProblemStatus) {
    const where: Prisma.ProblemWhereInput = {};
    if (status) where.status = status;
    if (!user.isSuperAdmin) {
      if (!user.tenantId) return [];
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
        _count: {
          select: {
            testCases: true,
            subtasks: true,
          },
        },
        testCases: { select: { id: true, visibility: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async listActiveLanguages() {
    return this.db.programmingLanguage.findMany({
      where: { isActive: true },
      select: {
        languageCode: true,
        languageName: true,
        fileExtension: true,
        version: true,
        timeMultiplier: true,
        memoryBonusMb: true,
        technicalNote: true,
      },
      orderBy: [{ languageName: 'asc' }, { version: 'asc' }],
    });
  }

  private practiceVisibility(user?: AuthUser): Prisma.ProblemWhereInput[] {
    return [
      { visibility: ProblemVisibility.GLOBAL_PUBLIC },
      ...(user?.tenantId ? [{ visibility: ProblemVisibility.TENANT_PRIVATE, tenantId: user.tenantId }] : []),
    ];
  }

  async getPublic(id: string, user?: AuthUser) {
    const [problem, hiddenTestCount] = await Promise.all([
      this.db.problem.findFirst({
        where: {
          id,
          status: ProblemStatus.PUBLISHED,
          OR: this.practiceVisibility(user),
        },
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
      }),
      this.db.testCase.count({
        where: { problemId: id, visibility: TestVisibility.HIDDEN },
      }),
    ]);
    if (!problem) {
      throw new NotFoundException('Problem not found');
    }

    return {
      ...problem,
      hiddenTestCount,
    };
  }

  async getDraft(id: string, user: AuthUser) {
    const problem = await this.db.problem.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, fullName: true, email: true } },
        reviewer: { select: { id: true, fullName: true, email: true } },
        visibilityRequests: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, status: true, requestComment: true, reviewComment: true, createdAt: true },
        },
        subtasks: { orderBy: { orderIndex: 'asc' } },
        testCases: { orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }] },
      },
    });
    if (!problem || !this.hasTenantAccess(problem, user)) throw new NotFoundException('Problem not found');
    return problem;
  }


  async deleteDraft(id: string, user: AuthUser) {
    const problem = await this.db.problem.findUnique({
      where: { id },
      select: { id: true, tenantId: true, status: true },
    });
    if (!problem || !this.hasTenantAccess(problem, user)) {
      throw new NotFoundException('Problem not found');
    }
    if (problem.status !== ProblemStatus.DRAFT) {
      throw new ConflictException('Chỉ có thể xóa đề ở trạng thái DRAFT.');
    }

    const [submissionCount, contestProblemCount] = await Promise.all([
      this.db.submission.count({ where: { problemId: id } }),
      this.db.contestProblem.count({ where: { problemId: id } }),
    ]);
    if (submissionCount > 0 || contestProblemCount > 0) {
      throw new ConflictException('Không thể xóa đề đã có bài nộp hoặc đã được thêm vào kỳ thi.');
    }

    try {
      await this.db.problem.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException('Đề đang được dữ liệu khác sử dụng nên không thể xóa.');
      }
      throw error;
    }
    return { id, deleted: true };
  }

  async update(id: string, dto: UpdateProblemDto, user: AuthUser) {
    const existing = await this.db.problem.findUnique({ where: { id } });
    if (!existing || !this.hasTenantAccess(existing, user)) throw new NotFoundException('Problem not found');

    if (existing.status !== ProblemStatus.DRAFT && existing.status !== ProblemStatus.REJECTED) {
      throw new ConflictException(`Cannot edit problem in status "${existing.status}". Only DRAFT or REJECTED can be edited.`);
    }

    if (dto.allowedLanguages !== undefined) {
      const activeLanguages = await this.db.programmingLanguage.findMany({
        where: { isActive: true },
        select: { languageCode: true },
      });
      const activeCodes = new Set(activeLanguages.map(({ languageCode }) => languageCode));
      if (dto.allowedLanguages.some((code) => !activeCodes.has(code))) {
        throw new BadRequestException('Chỉ được chọn ngôn ngữ đang hoạt động trong database.');
      }
    }

    const invalidateVerification =
      dto.statement !== undefined ||
      dto.inputDescription !== undefined ||
      dto.outputDescription !== undefined ||
      dto.constraints !== undefined ||
      dto.timeLimitMs !== undefined ||
      dto.memoryLimitMb !== undefined ||
      dto.scoringType !== undefined ||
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

  async addSubtask(problemId: string, dto: CreateSubtaskDto, user: AuthUser) {
    const problem = await this.assertEditableProblem(problemId, user);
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

  async deleteSubtask(problemId: string, subtaskId: string, user: AuthUser) {
    await this.assertEditableProblem(problemId, user);
    const existing = await this.db.subtask.findFirst({ where: { id: subtaskId, problemId } });
    if (!existing) throw new NotFoundException('Subtask not found');
    await this.db.subtask.delete({ where: { id: subtaskId } });
    return { deleted: true, id: subtaskId };
  }

  // =========================================================
  // Test Cases (Sample & Hidden)
  // =========================================================

  async addTest(problemId: string, dto: CreateTestCaseDto, user: AuthUser) {
    await this.assertEditableProblem(problemId, user);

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

  async tests(problemId: string, user: AuthUser) {
    const problem = await this.db.problem.findUnique({ where: { id: problemId }, select: { id: true, tenantId: true } });
    if (!problem || !this.hasTenantAccess(problem, user)) throw new NotFoundException('Problem not found');
    return this.db.testCase.findMany({
      where: { problemId },
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async updateTest(problemId: string, testCaseId: string, dto: UpdateTestCaseDto, user: AuthUser) {
    await this.assertEditableProblem(problemId, user);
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

  async deleteTest(problemId: string, testCaseId: string, user: AuthUser) {
    await this.assertEditableProblem(problemId, user);
    const existing = await this.db.testCase.findFirst({ where: { id: testCaseId, problemId } });
    if (!existing) throw new NotFoundException('Test case not found');

    await this.db.$transaction(async (tx) => {
      await tx.testCase.delete({ where: { id: testCaseId } });
      const remaining = await tx.testCase.findMany({
        where: { problemId },
        orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
        select: { id: true },
      });
      for (const [orderIndex, testCase] of remaining.entries()) {
        await tx.testCase.update({ where: { id: testCase.id }, data: { orderIndex } });
      }
      await tx.problem.update({ where: { id: problemId }, data: { isVerified: false } });
    });
    return { deleted: true, id: testCaseId };
  }

  // =========================================================
  // Reference Solution Verification (uses Flow 3 Sandbox)
  // =========================================================

  async saveReferenceSolution(problemId: string, dto: VerifySolutionDto, user: AuthUser) {
    const problem = await this.assertEditableProblem(problemId, user);
    if (!isLanguageAllowed(dto.language, problem.allowedLanguages)) {
      throw new BadRequestException(`Language "${dto.language}" is not allowed for this problem`);
    }

    return this.db.problem.update({
      where: { id: problemId },
      data: {
        referenceSolution: dto.sourceCode,
        referenceLanguage: dto.language,
        isVerified: false,
      },
      select: { id: true, referenceSolution: true, referenceLanguage: true, isVerified: true },
    });
  }

  async verifySolution(problemId: string, dto: VerifySolutionDto, user: AuthUser) {
    const problem = await this.db.problem.findUnique({
      where: { id: problemId },
      include: {
        testCases: { orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }] },
      },
    });
    if (!problem || !this.hasTenantAccess(problem, user)) throw new NotFoundException('Problem not found');
    if (problem.status !== ProblemStatus.DRAFT && problem.status !== ProblemStatus.REJECTED) {
      throw new ConflictException(`Only DRAFT or REJECTED problems can be verified (current: ${problem.status})`);
    }

    if (!isLanguageAllowed(dto.language, problem.allowedLanguages)) {
      throw new BadRequestException(
        `Language "${dto.language}" is not allowed for this problem`,
      );
    }
    if (problem.testCases.length === 0) {
      throw new BadRequestException('Cannot verify solution: problem has no test cases');
    }

    const limits = await getLanguageAdjustedLimits(
      this.db,
      dto.language,
      problem.timeLimitMs,
      problem.memoryLimitMb,
    );

    const results: Array<{
      testCaseId: string;
      visibility: TestVisibility;
      verdict: 'AC' | 'WA' | 'TLE' | 'MLE' | 'RE' | 'CE' | 'SYSTEM_ERROR';
      timeMs: number;
      memoryKb: number;
      stderr?: string;
    }> = [];

    let passedCount = 0;

    for (const tc of problem.testCases) {
      const exec = await this.sandbox.execute({
        language: dto.language,
        sourceCode: dto.sourceCode,
        stdin: tc.input,
        ...limits,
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
        memoryKb: exec.memoryKb,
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

  async submitForReview(problemId: string, user: AuthUser) {
    const problem = await this.assertEditableProblem(problemId, user);
    await this.validateReadyForPublish(problem.id, problem.scoringType);

    return this.db.problem.update({
      where: { id: problemId },
      data: {
        status: ProblemStatus.IN_REVIEW,
        reviewComment: null,
      },
    });
  }

  async review(problemId: string, dto: ReviewProblemDto, reviewer: AuthUser) {
    const problem = await this.db.problem.findUnique({ where: { id: problemId } });
    if (!problem || !this.hasTenantAccess(problem, reviewer)) throw new NotFoundException('Problem not found');
    if (problem.status !== ProblemStatus.IN_REVIEW) {
      throw new ConflictException(`Problem must be IN_REVIEW to be reviewed (current: ${problem.status})`);
    }
    if (dto.decision === 'APPROVE' && !problem.isVerified) {
      throw new BadRequestException('Problem reference solution must pass verification before approval');
    }

    const nextStatus =
      dto.decision === 'APPROVE' ? ProblemStatus.APPROVED : ProblemStatus.REJECTED;

    return this.db.problem.update({
      where: { id: problemId },
      data: {
        status: nextStatus,
        reviewComment: dto.comment ?? null,
        reviewerId: !reviewer.viaApiKey ? reviewer.userId : null,
      },
    });
  }

  async requestPublicVisibility(problemId: string, dto: RequestPublicVisibilityDto, requester: AuthUser) {
    if (!dto.comment.trim()) throw new BadRequestException('Hãy ghi lý do đề nghị công khai.');
    const problem = await this.db.problem.findUnique({
      where: { id: problemId },
      select: { id: true, tenantId: true, authorId: true, status: true, visibility: true },
    });
    if (
      !problem ||
      (!requester.isSuperAdmin && (!requester.tenantId || problem.tenantId !== requester.tenantId))
    ) throw new NotFoundException('Problem not found');
    if (problem.status !== ProblemStatus.APPROVED || problem.visibility !== ProblemVisibility.TENANT_PRIVATE) {
      throw new ConflictException('Chỉ có thể yêu cầu công khai cho đề APPROVED đang ở phạm vi TENANT_PRIVATE.');
    }
    if (
      !requester.isSuperAdmin &&
      problem.authorId !== requester.userId &&
      !requester.roles.some((role) => role === Role.TA)
    ) throw new NotFoundException('Problem not found');

    const pending = await this.db.problemVisibilityRequest.findFirst({
      where: { problemId, status: VisibilityRequestStatus.PENDING },
      select: { id: true },
    });
    if (pending) throw new ConflictException('Đề đã có yêu cầu công khai đang chờ Hội đồng xử lý.');

    try {
      return await this.db.problemVisibilityRequest.create({
        data: {
          problemId,
          tenantId: problem.tenantId,
          requesterId: requester.userId,
          requestComment: dto.comment.trim(),
        },
        include: {
          requester: { select: { id: true, fullName: true, email: true } },
          problem: { select: { id: true, title: true, status: true, visibility: true } },
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Đề đã có yêu cầu công khai đang chờ Hội đồng xử lý.');
      }
      throw error;
    }
  }

  async listPublicVisibilityRequests(reviewer: AuthUser) {
    if (!reviewer.isSuperAdmin && !reviewer.tenantId) return [];
    return this.db.problemVisibilityRequest.findMany({
      where: {
        status: VisibilityRequestStatus.PENDING,
        ...(reviewer.isSuperAdmin ? {} : { tenantId: reviewer.tenantId }),
      },
      select: {
        id: true,
        status: true,
        requestComment: true,
        reviewComment: true,
        createdAt: true,
        requester: { select: { id: true, fullName: true, email: true } },
        problem: {
          select: {
            id: true,
            title: true,
            status: true,
            visibility: true,
            difficulty: true,
            tags: true,
            scoringType: true,
            timeLimitMs: true,
            memoryLimitMb: true,
            isVerified: true,
            _count: { select: { testCases: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getPublicVisibilityRequest(requestId: string, reviewer: AuthUser) {
    const request = await this.db.problemVisibilityRequest.findUnique({
      where: { id: requestId },
      include: {
        requester: { select: { id: true, fullName: true, email: true } },
        problem: {
          include: {
            author: { select: { id: true, fullName: true, email: true } },
            subtasks: { orderBy: { orderIndex: 'asc' } },
            testCases: { orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }] },
          },
        },
      },
    });
    if (
      !request ||
      (!reviewer.isSuperAdmin && (!reviewer.tenantId || request.tenantId !== reviewer.tenantId)) ||
      request.status !== VisibilityRequestStatus.PENDING
    ) throw new NotFoundException('Visibility request not found');
    return request;
  }

  async reviewPublicVisibilityRequest(requestId: string, dto: ReviewProblemDto, reviewer: AuthUser) {
    const request = await this.db.problemVisibilityRequest.findUnique({
      where: { id: requestId },
      include: { problem: { select: { id: true, tenantId: true, status: true, visibility: true } } },
    });
    if (
      !request ||
      (!reviewer.isSuperAdmin && (!reviewer.tenantId || request.tenantId !== reviewer.tenantId))
    ) throw new NotFoundException('Visibility request not found');
    if (request.status !== VisibilityRequestStatus.PENDING) {
      throw new ConflictException('Yêu cầu công khai này đã được xử lý.');
    }
    if (
      request.problem.status !== ProblemStatus.APPROVED ||
      request.problem.visibility !== ProblemVisibility.TENANT_PRIVATE
    ) throw new ConflictException('Đề không còn ở trạng thái phù hợp để chuyển phạm vi.');
    if (dto.decision === 'REJECT' && !dto.comment?.trim()) {
      throw new BadRequestException('Cần ghi lý do từ chối yêu cầu công khai.');
    }

    return this.db.$transaction(async (tx) => {
      const nextStatus = dto.decision === 'APPROVE'
        ? VisibilityRequestStatus.APPROVED
        : VisibilityRequestStatus.REJECTED;
      const decision = await tx.problemVisibilityRequest.updateMany({
        where: { id: requestId, status: VisibilityRequestStatus.PENDING },
        data: {
          status: nextStatus,
          reviewComment: dto.comment?.trim() || null,
          reviewerId: reviewer.viaApiKey ? null : reviewer.userId,
          reviewedAt: new Date(),
        },
      });
      if (decision.count !== 1) throw new ConflictException('Yêu cầu công khai đã được xử lý bởi thành viên khác.');

      if (dto.decision === 'APPROVE') {
        const updatedProblem = await tx.problem.updateMany({
          where: {
            id: request.problemId,
            status: ProblemStatus.APPROVED,
            visibility: ProblemVisibility.TENANT_PRIVATE,
          },
          data: { visibility: ProblemVisibility.GLOBAL_PUBLIC },
        });
        if (updatedProblem.count !== 1) throw new ConflictException('Phạm vi đề đã được cập nhật hoặc đề không còn phù hợp.');
      }
      return tx.problemVisibilityRequest.findUniqueOrThrow({ where: { id: requestId } });
    });
  }

  async publish(problemId: string, user: AuthUser) {
    return this.db.$transaction(async (tx) => {
      const problem = await tx.problem.findUnique({ where: { id: problemId } });
      if (!problem || !this.hasTenantAccess(problem, user)) throw new NotFoundException('Problem not found');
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

  private hasTenantAccess(problem: { tenantId: string | null }, user: AuthUser) {
    return user.isSuperAdmin || Boolean(user.tenantId && problem.tenantId === user.tenantId);
  }

  private async assertEditableProblem(problemId: string, user: AuthUser) {
    const problem = await this.db.problem.findUnique({ where: { id: problemId } });
    if (!problem || !this.hasTenantAccess(problem, user)) throw new NotFoundException('Problem not found');
    if (problem.status !== ProblemStatus.DRAFT && problem.status !== ProblemStatus.REJECTED) {
      throw new ConflictException(`Only DRAFT or REJECTED problems can be modified (current: ${problem.status})`);
    }
    return problem;
  }

  private async validateReadyForPublish(problemId: string, scoringType: ScoringType) {
    const [problem, sampleCount, hiddenCount] = await Promise.all([
      this.db.problem.findUnique({ where: { id: problemId }, select: { referenceSolution: true, isVerified: true } }),
      this.db.testCase.count({ where: { problemId, visibility: TestVisibility.SAMPLE } }),
      this.db.testCase.count({ where: { problemId, visibility: TestVisibility.HIDDEN } }),
    ]);

    if (!problem?.referenceSolution || !problem.isVerified) {
      throw new BadRequestException('Cần lưu lời giải chuẩn và vượt qua toàn bộ Test Case trước khi gửi duyệt.');
    }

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
