import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { AdminContestController, ContestController, ContestSubmissionController } from './contest/contest.controller';
import { ContestService } from './contest/contest.service';
import { JudgeModule } from './judge/judge.module';
import { PrismaService } from './prisma.service';
import { AdminProblemsController, ProblemsController, ProblemTenantGuard } from './problems.controller';
import { ProblemsService } from './problems.service';

@Module({
  imports: [AuthModule, JudgeModule],
  controllers: [ProblemsController, AdminProblemsController, ContestController, AdminContestController, ContestSubmissionController],
  providers: [ProblemsService, PrismaService, ContestService, ProblemTenantGuard],
})
export class AppModule {}
