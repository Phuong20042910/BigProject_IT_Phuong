import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { JudgeModule } from './judge/judge.module';
import { PrismaService } from './prisma.service';
import { AdminProblemsController, ProblemsController } from './problems.controller';
import { ProblemsService } from './problems.service';

@Module({
  imports: [AuthModule, JudgeModule],
  controllers: [ProblemsController, AdminProblemsController],
  providers: [ProblemsService, PrismaService],
})
export class AppModule {}
