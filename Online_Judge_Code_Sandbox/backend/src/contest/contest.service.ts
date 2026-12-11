import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma, ProblemStatus, ProblemVisibility, Role, TenantStatus } from '@prisma/client';
import type { AuthUser } from '../auth/auth.types';
import { SandboxService } from '../judge/sandbox.service';
import { isLanguageAllowed, outputsMatch } from '../judge/judge.types';
import { PrismaService } from '../prisma.service';
import type { ContestSubmissionDto, CreateContestDto } from './contest.dto';
import { freezeAt, phaseAt, scoreContest } from './contest-scoring';

const contestInclude = { problems: { orderBy: { position: 'asc' } } } satisfies Prisma.ContestInclude;
type Contest = Prisma.ContestGetPayload<{ include: typeof contestInclude }>;
type Tx = Prisma.TransactionClient;

@Injectable()
export class ContestService {
  constructor(private readonly db: PrismaService, private readonly sandbox: SandboxService) {}

  private async tenant(user: AuthUser) {
    if (!user.tenantId || user.viaApiKey) throw new ForbiddenException('A tenant-scoped Bearer token is required');
    const member = await this.db.tenantMember.findUnique({
      where: { tenantId_userId: { tenantId: user.tenantId, userId: user.userId } },
      select: { roles: true, tenant: { select: { status: true } } },
    });
    if (!member || member.tenant.status !== TenantStatus.ACTIVE) throw new ForbiddenException('Tenant membership is inactive');
    return { tenantId: user.tenantId, roles: member.roles };
  }

  private canManage(user: AuthUser, roles: Role[], contest: Contest) {
    return roles.includes('TA') || (roles.includes('PS') && contest.createdById === user.userId);
  }

  private requireRole(roles: Role[], allowed: Role[]) {
    if (!allowed.some((role) => roles.includes(role))) throw new ForbiddenException('This role cannot perform the operation');
  }

  private async locked<T>(user: AuthUser, id: string, work: (tx: Tx, contest: Contest, now: Date, roles: Role[]) => Promise<T>) {
    const { tenantId, roles } = await this.tenant(user);
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Contest" WHERE "id" = ${id} AND "tenantId" = ${tenantId} FOR UPDATE`;
      const contest = await tx.contest.findFirst({ where: { id, tenantId }, include: contestInclude });
      if (!contest) throw new NotFoundException('Contest not found');
      return work(tx, contest, new Date(), roles);
    }, { timeout: 15_000 });
  }

  private metadata(contest: Contest, now: Date) {
    const { problems, ...details } = contest;
    return { ...details, status: phaseAt(contest, now), problemCount: problems.length, serverTime: now };
  }

  async list(user: AuthUser) {
    const { tenantId, roles } = await this.tenant(user);
    const now = new Date();
    const contests = await this.db.contest.findMany({
      where: { tenantId, OR: [{ status: { not: 'DRAFT' } },
        ...(roles.includes('TA') ? [{ status: 'DRAFT' as const }] :
          roles.includes('PS') ? [{ status: 'DRAFT' as const, createdById: user.userId }] : [])] },
      include: contestInclude, orderBy: [{ startsAt: 'desc' }, { id: 'asc' }],
    });
    return contests.map((contest) => this.metadata(contest, now));
  }

  detail(user: AuthUser, id: string) {
    return this.locked(user, id, async (tx, contest, now, roles) => {
      const manager = this.canManage(user, roles, contest);
      if (contest.status === 'DRAFT' && !manager) throw new NotFoundException('Contest not found');
      const participant = await tx.contestParticipant.findUnique({
        where: { contestId_userId: { contestId: id, userId: user.userId } },
        select: { registeredAt: true, startedAt: true, disqualifiedAt: true },
      });
      return { ...this.metadata(contest, now), participant, ...(manager ? { problems: contest.problems } : {}) };
    });
  }

  private async problemConfig(tx: Tx, tenantId: string, ids: string[], ioi: boolean) {
    const problems = await tx.problem.findMany({
      where: { id: { in: ids }, status: ProblemStatus.PUBLISHED,
        OR: [{ tenantId }, { visibility: ProblemVisibility.GLOBAL_PUBLIC }] },
      include: { subtasks: true, testCases: { where: { visibility: 'HIDDEN' }, select: { subtaskId: true } } },
    });
    if (problems.length !== ids.length) throw new BadRequestException('Each problem must be published and accessible to this tenant');
    return ids.map((id, position) => {
      const problem = problems.find((row) => row.id === id)!;
      if (!problem.testCases.length) throw new BadRequestException('Each contest problem needs hidden tests');
      const maxScore = problem.subtasks.reduce((sum, task) => sum + task.maxScore, 0);
      if (ioi && (maxScore <= 0 || problem.testCases.some((test) => !problem.subtasks.some((task) => task.id === test.subtaskId))
        || problem.subtasks.some((task) => task.maxScore < 0 || !problem.testCases.some((test) => test.subtaskId === task.id)))) {
        throw new BadRequestException('IOI problems require scored subtasks with hidden tests assigned to each subtask');
      }
      return { problemId: id, position, code: String.fromCharCode(65 + position), maxScore: ioi ? maxScore : null };
    });
  }

  private draftData(dto: CreateContestDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    const freezeMinutes = dto.freezeMinutes ?? 0;
    if (!dto.title.trim() || !/(Z|[+-]\d{2}:\d{2})$/i.test(dto.startsAt) || !/(Z|[+-]\d{2}:\d{2})$/i.test(dto.endsAt)
      || !Number.isFinite(+startsAt) || !Number.isFinite(+endsAt)
      || +endsAt - +startsAt <= freezeMinutes * 60_000) {
      throw new BadRequestException('Provide a title, timezone-qualified dates, and a freeze shorter than the contest');
    }
    return {
      title: dto.title.trim(), description: dto.description, startsAt, endsAt, freezeMinutes,
      scoringType: dto.scoringType, wrongPenaltyMinutes: dto.wrongPenaltyMinutes,
      proctoring: dto.proctoring, codePlayback: dto.codePlayback,
    };
  }

  async create(user: AuthUser, dto: CreateContestDto) {
    const { tenantId, roles } = await this.tenant(user);
    this.requireRole(roles, ['PS', 'TA']);
    const data = this.draftData(dto);
    return this.db.$transaction(async (tx) => {
      const problems = await this.problemConfig(tx, tenantId, dto.problemIds ?? [], dto.scoringType === 'IOI');
      return tx.contest.create({ data: {
        ...data, tenantId, createdById: user.userId, problems: { create: problems },
      }, include: contestInclude });
    });
  }

  update(user: AuthUser, id: string, dto: CreateContestDto) {
    return this.locked(user, id, async (tx, contest, _now, roles) => {
      if (!this.canManage(user, roles, contest)) throw new ForbiddenException();
      if (contest.status !== 'DRAFT') throw new ConflictException('Only a draft can be edited');
      const data = this.draftData(dto);
      const ids = dto.problemIds ?? contest.problems.map((item) => item.problemId);
      const problems = await this.problemConfig(tx, contest.tenantId, ids, data.scoringType === 'IOI');
      await tx.contestProblem.deleteMany({ where: { contestId: id } });
      return tx.contest.update({ where: { id }, data: { ...data, problems: { create: problems } }, include: contestInclude });
    });
  }

  replaceProblems(user: AuthUser, id: string, ids: string[]) {
    return this.locked(user, id, async (tx, contest, _now, roles) => {
      if (!this.canManage(user, roles, contest)) throw new ForbiddenException();
      if (contest.status !== 'DRAFT') throw new ConflictException('Only a draft can change its problem list');
      const problems = await this.problemConfig(tx, contest.tenantId, ids, contest.scoringType === 'IOI');
      await tx.contestProblem.deleteMany({ where: { contestId: id } });
      return tx.contest.update({ where: { id }, data: { problems: { create: problems } }, include: contestInclude });
    });
  }

  schedule(user: AuthUser, id: string) {
    return this.locked(user, id, async (tx, contest, now, roles) => {
      if (!this.canManage(user, roles, contest)) throw new ForbiddenException();
      if (contest.status === 'SCHEDULED' && phaseAt(contest, now) === 'SCHEDULED') return this.metadata(contest, now);
      if (contest.status !== 'DRAFT' || contest.startsAt <= now || !contest.problems.length) {
        throw new ConflictException('Scheduling requires a draft with problems and a future start');
      }
      await this.problemConfig(tx, contest.tenantId, contest.problems.map((item) => item.problemId), contest.scoringType === 'IOI');
      await tx.contest.update({ where: { id }, data: { status: 'SCHEDULED' } });
      return this.metadata({ ...contest, status: 'SCHEDULED' }, now);
    });
  }

  register(user: AuthUser, id: string) {
    return this.locked(user, id, async (tx, contest, now, roles) => {
      this.requireRole(roles, ['CT']);
      if (contest.status === 'DRAFT') throw new NotFoundException('Contest not found');
      const where = { contestId_userId: { contestId: id, userId: user.userId } };
      const existing = await tx.contestParticipant.findUnique({ where });
      if (existing) return existing;
      if (phaseAt(contest, now) !== 'SCHEDULED') throw new ConflictException('Registration is closed');
      return tx.contestParticipant.create({ data: { contestId: id, userId: user.userId, registeredAt: now } });
    });
  }

  private async eligible(tx: Tx, contest: Contest, user: AuthUser, now: Date) {
    const phase = phaseAt(contest, now);
    if (phase !== 'RUNNING' && phase !== 'FROZEN') throw new ConflictException('Contest is not open');
    const participant = await tx.contestParticipant.findUnique({
      where: { contestId_userId: { contestId: contest.id, userId: user.userId } },
    });
    if (!participant || participant.disqualifiedAt) throw new ForbiddenException('Participation is unavailable');
    return participant;
  }

  enter(user: AuthUser, id: string) {
    return this.locked(user, id, async (tx, contest, now) => {
      const participant = await this.eligible(tx, contest, user, now);
      if (!participant.startedAt) await tx.contestParticipant.update({
        where: { contestId_userId: { contestId: id, userId: user.userId } }, data: { startedAt: now },
      });
      return { contest: { ...this.metadata(contest, now), problems: contest.problems }, serverTime: now };
    });
  }

  problem(user: AuthUser, id: string, code: string) {
    return this.locked(user, id, async (tx, contest, now) => {
      await this.eligible(tx, contest, user, now);
      const entry = contest.problems.find((item) => item.code === code.toUpperCase());
      if (!entry) throw new NotFoundException('Contest problem not found');
      return tx.problem.findUniqueOrThrow({
        where: { id: entry.problemId },
        select: { id: true, title: true, statement: true, constraints: true, inputDescription: true, outputDescription: true,
          allowedLanguages: true, timeLimitMs: true, memoryLimitMb: true,
          testCases: { where: { visibility: 'SAMPLE' }, orderBy: { orderIndex: 'asc' },
            select: { input: true, output: true, explanation: true } } },
      });
    });
  }

  private async rows(tx: Tx, contest: Contest, cutoff: Date, freeze: boolean) {
    const participants = await tx.contestParticipant.findMany({
      where: { contestId: contest.id, registeredAt: { lte: cutoff },
        OR: [{ disqualifiedAt: null }, { disqualifiedAt: { gt: cutoff } }] },
      select: { userId: true, user: { select: { fullName: true } } },
    });
    const attempts = await tx.submission.findMany({
      where: { contestId: contest.id, submittedAt: { ...(freeze ? { lt: cutoff } : { lte: cutoff }) } },
      orderBy: [{ submittedAt: 'asc' }, { id: 'asc' }],
      select: { userId: true, problemId: true, submittedAt: true, judgments: {
        where: { judgedAt: { lte: cutoff } }, orderBy: { attempt: 'desc' }, take: 1,
        select: { verdict: true, subtaskScores: true },
      } },
    });
    return scoreContest(contest, contest.problems, participants.map((item) => ({ userId: item.userId, fullName: item.user.fullName })),
      attempts.map((item) => ({ ...item, judgment: item.judgments[0] })));
  }

  leaderboard(user: AuthUser, id: string, internal: boolean) {
    return this.locked(user, id, async (tx, contest, now, roles) => {
      if (contest.status === 'DRAFT') throw new NotFoundException('Contest not found');
      if (internal && !this.canManage(user, roles, contest) && !roles.includes('PR')) throw new ForbiddenException();
      const phase = phaseAt(contest, now);
      const frozen = !internal && contest.freezeMinutes > 0 && (phase === 'FROZEN' || phase === 'ENDED');
      const kind = phase === 'FINALIZED' ? 'FINAL' : frozen ? 'FROZEN' : undefined;
      let rows: ReturnType<typeof scoreContest>;
      if (kind) {
        const existing = await tx.contestSnapshot.findUnique({ where: { contestId_kind: { contestId: id, kind } } });
        if (existing) {
          rows = existing.rows as ReturnType<typeof scoreContest>;
        } else {
          rows = await this.rows(tx, contest, kind === 'FROZEN' ? freezeAt(contest) : contest.finalizedAt ?? now, frozen);
          await tx.contestSnapshot.create({ data: { contestId: id, kind, rows } });
        }
      } else rows = await this.rows(tx, contest, now, false);
      if (frozen) {
        const pending = await tx.submission.groupBy({
          by: ['userId', 'problemId'],
          where: { contestId: id, submittedAt: { gte: freezeAt(contest), lte: now } },
          _count: { _all: true },
        });
        const byUser = new Map(rows.map((row) => [row.userId, row]));
        const codes = new Map(contest.problems.map((item) => [item.problemId, item.code]));
        for (const item of pending) {
          const code = codes.get(item.problemId);
          const cell = code && byUser.get(item.userId)?.problemResults[code];
          if (cell) cell.pending += item._count._all;
        }
      }
      return { contestId: id, scoringType: contest.scoringType, status: phase, frozen, rows };
    });
  }

  finalize(user: AuthUser, id: string) {
    return this.locked(user, id, async (tx, contest, now, roles) => {
      this.requireRole(roles, ['TA']);
      if (contest.status === 'FINALIZED') return this.metadata(contest, now);
      if (phaseAt(contest, now) !== 'ENDED') throw new ConflictException('Contest has not ended');
      const attempts = await tx.submission.findMany({
        where: { contestId: id }, select: { judgments: { orderBy: { attempt: 'desc' }, take: 1, select: { verdict: true } } },
      });
      if (attempts.some(({ judgments }) => !judgments[0] || judgments[0].verdict === 'SYSTEM_ERROR')) {
        throw new ConflictException('Contest still has unresolved submissions');
      }
      const rows = await this.rows(tx, contest, now, false);
      for (const { userId, solvedCount, penaltyMinutes, totalScore, problemResults } of rows) {
        const score = { solvedCount, penaltyMinutes, totalScore, problemResults };
        await tx.contestScore.upsert({ where: { contestId_userId: { contestId: id, userId } },
          create: { contestId: id, userId, ...score }, update: score });
      }
      await tx.contestSnapshot.create({ data: { contestId: id, kind: 'FINAL', rows } });
      await tx.contest.update({ where: { id }, data: { status: 'FINALIZED', finalizedAt: now } });
      return this.metadata({ ...contest, status: 'FINALIZED', finalizedAt: now }, now);
    });
  }

  async submit(user: AuthUser, dto: ContestSubmissionDto) {
    if (this.sandbox.getSandboxMode() !== 'docker') throw new ServiceUnavailableException('Contest judging requires Docker mode');
    const submission = await this.locked(user, dto.contestId, async (tx, contest, now) => {
      const entrant = await this.eligible(tx, contest, user, now);
      if (!entrant.startedAt) throw new ForbiddenException('Enter the contest before submitting');
      if (!contest.problems.some((item) => item.problemId === dto.problemId)) throw new NotFoundException('Contest problem not found');
      const problem = await tx.problem.findUniqueOrThrow({ where: { id: dto.problemId }, select: { allowedLanguages: true } });
      if (!isLanguageAllowed(dto.language, problem.allowedLanguages) || !dto.sourceCode.trim()) throw new BadRequestException('Invalid submission');
      const pending = await tx.submission.findFirst({ where: { contestId: contest.id, userId: user.userId, judgments: { none: {} } } });
      if (pending) throw new ConflictException('A submission is already waiting for judgment');
      return tx.submission.create({ data: { ...dto, tenantId: contest.tenantId, userId: user.userId, submittedAt: now } });
    });
    return this.judge(user, dto.contestId, submission, 1);
  }

  submission(user: AuthUser, id: string, submissionId: string) {
    return this.locked(user, id, async (tx) => {
      const result = await tx.submission.findFirst({
        where: { id: submissionId, contestId: id, userId: user.userId },
        select: { id: true, contestId: true, problemId: true, submittedAt: true,
          judgments: { take: 1, orderBy: { attempt: 'desc' } } },
      });
      if (!result) throw new NotFoundException('Submission not found');
      const { judgments, ...metadata } = result;
      return { ...metadata, judgment: judgments[0] ?? null };
    });
  }

  async retry(user: AuthUser, id: string, submissionId: string) {
    if (this.sandbox.getSandboxMode() !== 'docker') throw new ServiceUnavailableException('Contest judging requires Docker mode');
    const { submission, attempt } = await this.locked(user, id, async (tx, contest, now, roles) => {
      this.requireRole(roles, ['TA']);
      if (contest.status === 'FINALIZED') throw new ConflictException('Contest has already been published');
      const submission = await tx.submission.findFirst({
        where: { id: submissionId, contestId: id }, include: { judgments: { orderBy: { attempt: 'desc' }, take: 1 } },
      });
      if (!submission) throw new NotFoundException('Submission not found');
      const last = submission.judgments[0];
      if (last ? last.verdict !== 'SYSTEM_ERROR' : +now - +submission.submittedAt < 30 * 60_000) {
        throw new ConflictException('Only system errors or interrupted judgments older than 30 minutes may be retried');
      }
      return { submission, attempt: (last?.attempt ?? 0) + 1 };
    });
    return this.judge(user, id, submission, attempt);
  }

  private async judge(user: AuthUser, contestId: string, submission: { id: string; problemId: string; language: string; sourceCode: string }, attempt: number) {
    const contest = await this.db.contest.findUniqueOrThrow({ where: { id: contestId }, select: { scoringType: true } });
    const problem = await this.db.problem.findUniqueOrThrow({ where: { id: submission.problemId },
      include: { subtasks: true, testCases: { where: { visibility: 'HIDDEN' }, orderBy: [{ orderIndex: 'asc' }, { id: 'asc' }] } } });
    const ioi = contest.scoringType === 'IOI';
    const failedSubtasks = new Set<string>();
    let verdict = problem.testCases.length ? 'AC' : 'SYSTEM_ERROR';
    let timeMs = 0;
    let memoryKb = 0;
    try {
      for (const test of problem.testCases) {
        const result = await this.sandbox.execute({ language: submission.language, sourceCode: submission.sourceCode, stdin: test.input,
          timeLimitMs: problem.timeLimitMs, memoryLimitMb: problem.memoryLimitMb });
        timeMs = Math.max(timeMs, result.timeMs);
        memoryKb = Math.max(memoryKb, result.memoryKb);
        const outcome = result.status === 'OK' ? outputsMatch(result.stdout, test.output) ? 'AC' : 'WA' : result.status;
        if (outcome === 'AC') continue;
        if (outcome === 'CE' || outcome === 'SYSTEM_ERROR') {
          verdict = outcome;
          break;
        }
        if (verdict === 'AC') verdict = outcome;
        if (!ioi) break;
        if (test.subtaskId) failedSubtasks.add(test.subtaskId);
        else {
          verdict = 'SYSTEM_ERROR';
          break;
        }
      }
    } catch {
      verdict = 'SYSTEM_ERROR';
    }
    const subtaskScores = ioi ? Object.fromEntries(
      problem.subtasks.map((task) => [task.id, verdict === 'CE' || verdict === 'SYSTEM_ERROR' || failedSubtasks.has(task.id) ? 0 : task.maxScore]),
    ) : undefined;
    return this.locked(user, contestId, async (tx, current, now) => {
      const where = { submissionId_attempt: { submissionId: submission.id, attempt } };
      const judgment = await tx.submissionJudgment.findUnique({ where }) ?? await tx.submissionJudgment.create({
        data: { submissionId: submission.id, attempt, verdict, subtaskScores, timeMs, memoryKb, judgedAt: now,
          score: subtaskScores ? Object.values(subtaskScores).reduce((sum, points) => sum + points, 0) : undefined },
      });
      return { id: submission.id, contestId: current.id, problemId: submission.problemId, judgment };
    });
  }
}
