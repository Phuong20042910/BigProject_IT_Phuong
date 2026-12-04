import { Module } from '@nestjs/common';
import { ProblemsController } from './problems.controller';
import { ProblemsService } from './problems.service';
import { PrismaService } from './prisma.service';
import { AdminGuard } from './auth';
@Module({ controllers: [ProblemsController], providers: [ProblemsService, PrismaService, AdminGuard] })
export class AppModule {}
