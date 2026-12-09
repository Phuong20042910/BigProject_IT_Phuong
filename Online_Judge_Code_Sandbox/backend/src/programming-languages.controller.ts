import { Controller, Get, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from './auth/auth.decorators';
import { JwtAuthGuard, RolesGuard } from './auth/auth.guards';
import { ProblemsService } from './problems.service';

@Controller('admin/programming-languages')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProgrammingLanguagesController {
  constructor(private readonly problems: ProblemsService) {}

  @Get()
  @Roles(Role.PS, Role.TA, Role.SA)
  listActive() {
    return this.problems.listActiveLanguages();
  }
}
