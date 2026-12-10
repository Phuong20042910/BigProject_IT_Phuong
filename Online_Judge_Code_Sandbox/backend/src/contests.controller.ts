import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser, Roles } from './auth/auth.decorators';
import { JwtAuthGuard, RolesGuard } from './auth/auth.guards';
import type { AuthUser } from './auth/auth.types';
import { CreateContestDto } from './contests.dto';
import { ContestsService } from './contests.service';

@Controller('contests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ContestsController {
  constructor(private readonly service: ContestsService) {}

  @Get()
  @Roles(Role.CT, Role.PS, Role.PR, Role.TA, Role.SA)
  list(@CurrentUser() user: AuthUser) {
    return this.service.list(user);
  }

  @Get('available-problems')
  @Roles(Role.PS, Role.TA, Role.SA)
  listAvailableProblems(@CurrentUser() user: AuthUser) {
    return this.service.listAvailableProblems(user);
  }

  @Post()
  @Roles(Role.PS, Role.TA, Role.SA)
  create(@Body() dto: CreateContestDto, @CurrentUser() user: AuthUser) {
    return this.service.create(dto, user);
  }
}
