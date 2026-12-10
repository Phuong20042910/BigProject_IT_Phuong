import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { JudgeModule } from './judge/judge.module';
import { PrismaService } from './prisma.service';
import { AdminProblemsController, ProblemVisibilityRequestsController, ProblemsController } from './problems.controller';
import { ProblemsService } from './problems.service';
import { ProgrammingLanguagesController } from './programming-languages.controller';

@Module({
  imports: [AuthModule, JudgeModule],
  controllers: [ProblemsController, AdminProblemsController, ProblemVisibilityRequestsController, ProgrammingLanguagesController],
  providers: [ProblemsService, PrismaService],
})
export class AppModule {}
