import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { JudgeModule } from './judge/judge.module';
import { PrismaService } from './prisma.service';
import { AdminProblemsController, ProblemVisibilityRequestsController, ProblemsController, ProblemTenantGuard } from './problems.controller';
import { ProblemsService } from './problems.service';
import { ProgrammingLanguagesController } from './programming-languages.controller';
import { ContestsController } from './contests.controller';
import { ContestsService } from './contests.service';
import { AdminContestController, ContestController, ContestSubmissionController } from './contest/contest.controller';
import { ContestService } from './contest/contest.service';

@Module({
  imports: [AuthModule, JudgeModule],
  controllers: [ProblemsController, AdminProblemsController, ProblemVisibilityRequestsController, ProgrammingLanguagesController, ContestsController, ContestController, AdminContestController, ContestSubmissionController],
  providers: [ProblemsService, ContestsService, PrismaService, ProblemTenantGuard, ContestService],
})
export class AppModule {}
