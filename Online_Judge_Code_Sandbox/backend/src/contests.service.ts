import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import {
  ContestParticipantStatus,
  ContestScoringMode,
  ContestStatus,
  Prisma,
  ProblemStatus,
  ProblemVisibility,
  Role,
  ScoringType,
} from '@prisma/client';
import type { AuthUser } from './auth/auth.types';
import { CreateContestDto } from './contests.dto';
import { phaseAt } from './contest/contest-scoring';
import { PrismaService } from './prisma.service';

@Injectable()
export class ContestsService {
  constructor(private readonly db: PrismaService) {}

  async list(user: AuthUser) {
    if (!user.tenantId && !user.isSuperAdmin) return [];

    const draftViewerRoles: Role[] = [Role.PS, Role.PR, Role.TA, Role.SA];
    const canViewDrafts = user.isSuperAdmin || user.roles.some((role) =>
      draftViewerRoles.includes(role),
    );
    const contests = await this.db.contest.findMany({
      where: {
        ...(!user.isSuperAdmin || user.tenantId ? { tenantId: user.tenantId } : {}),
        ...(!canViewDrafts ? { status: { in: [ContestStatus.SCHEDULED, ContestStatus.RUNNING, ContestStatus.FROZEN, ContestStatus.ENDED, ContestStatus.FINALIZED] } } : {}),
      },
      include: {
        problems: { orderBy: { orderIndex: 'asc' }, select: { problemId: true } },
        _count: {
          select: {
            participants: { where: { status: ContestParticipantStatus.REGISTERED } },
          },
        },
      },
      orderBy: [{ startTime: 'asc' }, { createdAt: 'desc' }],
    });

    return contests.map((contest) => this.toResponse(contest));
  }

  async listAvailableProblems(user: AuthUser) {
    const visibilityScope: Prisma.ProblemWhereInput[] = [
      { visibility: ProblemVisibility.GLOBAL_PUBLIC },
    ];
    if (user.tenantId) visibilityScope.push({ tenantId: user.tenantId });
    else if (user.isSuperAdmin) visibilityScope.push({ tenantId: null });

    return this.db.problem.findMany({
      where: {
        status: { in: [ProblemStatus.APPROVED, ProblemStatus.PUBLISHED] },
        OR: visibilityScope,
      },
      select: { id: true, title: true, difficulty: true, scoringType: true, slug: true },
      orderBy: [{ title: 'asc' }],
    });
  }

  async create(dto: CreateContestDto, user: AuthUser) {
    if (user.viaApiKey) {
      throw new ForbiddenException('Tạo kỳ thi cần tài khoản người dùng có trong hệ thống.');
    }
    if (!user.tenantId && !user.isSuperAdmin) {
      throw new ForbiddenException('Tài khoản chưa được gán vào tổ chức.');
    }
    const startsAt = new Date(dto.startsAt);
    if (Number.isNaN(startsAt.getTime())) {
      throw new BadRequestException('Thời điểm bắt đầu kỳ thi không hợp lệ.');
    }
    if (startsAt.getTime() <= Date.now()) {
      throw new BadRequestException('Thời điểm bắt đầu kỳ thi phải ở trong tương lai.');
    }
    if (dto.freezeMinutes > dto.durationMinutes) {
      throw new BadRequestException('Thời gian đóng băng không được dài hơn thời lượng kỳ thi.');
    }

    const visibleProblems = await this.listAvailableProblems(user);
    const visibleProblemIds = new Set(visibleProblems.map((problem) => problem.id));
    const unavailableIds = dto.problemIds.filter((id) => !visibleProblemIds.has(id));
    if (unavailableIds.length > 0) {
      throw new BadRequestException('Một hoặc nhiều đề đã chọn không còn khả dụng trong tổ chức hiện tại.');
    }

    const endsAt = new Date(startsAt.getTime() + dto.durationMinutes * 60_000);
    const contest = await this.db.$transaction((tx) => tx.contest.create({
      data: {
        tenantId: user.tenantId,
        createdBy: user.userId,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        startTime: startsAt,
        endTime: endsAt,
        freezeMinutes: dto.freezeMinutes,
        proctoring: dto.proctoring,
        codePlayback: dto.codePlayback,
        scoringMode: dto.scoringType === ScoringType.ACM_ICPC ? ContestScoringMode.ICPC : ContestScoringMode.IOI,
        status: ContestStatus.DRAFT,
        problems: {
          create: dto.problemIds.map((problemId, orderIndex) => ({
            problemId,
            orderIndex,
            maxScore: 100,
            penaltyMinutes: 20,
          })),
        },
      },
      include: {
        problems: { orderBy: { orderIndex: 'asc' }, select: { problemId: true } },
        _count: { select: { participants: true } },
      },
    }));

    return this.toResponse(contest);
  }

  private toResponse(contest: {
    id: string;
    title: string;
    description: string | null;
    startTime: Date;
    endTime: Date;
    scoringMode: ContestScoringMode;
    status: ContestStatus;
    freezeMinutes: number;
    proctoring: boolean;
    codePlayback: boolean;
    problems: { problemId: string }[];
    _count: { participants: number };
  }) {
    return {
      id: contest.id,
      title: contest.title,
      description: contest.description ?? '',
      scoringType: contest.scoringMode === ContestScoringMode.ICPC ? ScoringType.ACM_ICPC : ScoringType.IOI,
      status: phaseAt({ status: contest.status, startsAt: contest.startTime, endsAt: contest.endTime, freezeMinutes: contest.freezeMinutes }, new Date()),
      startsAt: contest.startTime.toISOString(),
      durationMinutes: Math.max(1, Math.round((contest.endTime.getTime() - contest.startTime.getTime()) / 60_000)),
      freezeMinutes: contest.freezeMinutes,
      participants: contest._count.participants,
      problemIds: contest.problems.map(({ problemId }) => problemId),
      proctoring: contest.proctoring,
      codePlayback: contest.codePlayback,
    };
  }
}
