import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { JudgeController } from './judge.controller';
import { SandboxService } from './sandbox.service';

@Module({
  controllers: [JudgeController],
  providers: [SandboxService, PrismaService],
  exports: [SandboxService],
})
export class JudgeModule {}
