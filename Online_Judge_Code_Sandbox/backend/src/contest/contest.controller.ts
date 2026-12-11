import { Body, Controller, Get, Param, ParseBoolPipe, ParseUUIDPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.decorators';
import { JwtAuthGuard } from '../auth/auth.guards';
import type { AuthUser } from '../auth/auth.types';
import { ContestProblemsDto, ContestSubmissionDto, CreateContestDto } from './contest.dto';
import { ContestService } from './contest.service';

@Controller('contests')
@UseGuards(JwtAuthGuard)
export class ContestController {
  constructor(private readonly contests: ContestService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) { return this.contests.list(user); }

  @Get(':id')
  detail(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.contests.detail(user, id); }

  @Post(':id/register')
  register(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.contests.register(user, id); }

  @Get(':id/enter')
  enter(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.contests.enter(user, id); }

  @Get(':id/problems/:code')
  problem(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Param('code') code: string) {
    return this.contests.problem(user, id, code);
  }

  @Get(':id/leaderboard')
  leaderboard(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Query('internal', new ParseBoolPipe({ optional: true })) internal?: boolean) {
    return this.contests.leaderboard(user, id, internal ?? false);
  }

  @Get(':id/submissions/:submissionId')
  submission(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Param('submissionId', ParseUUIDPipe) submissionId: string) {
    return this.contests.submission(user, id, submissionId);
  }
}

@Controller('admin/contests')
@UseGuards(JwtAuthGuard)
export class AdminContestController {
  constructor(private readonly contests: ContestService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: CreateContestDto) { return this.contests.create(user, body); }

  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() body: CreateContestDto) {
    return this.contests.update(user, id, body);
  }

  @Put(':id/problems')
  problems(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() body: ContestProblemsDto) {
    return this.contests.replaceProblems(user, id, body.problemIds);
  }

  @Post(':id/schedule')
  schedule(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.contests.schedule(user, id); }

  @Post(':id/finalize')
  finalize(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.contests.finalize(user, id); }

  @Post(':id/submissions/:submissionId/retry')
  retry(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Param('submissionId', ParseUUIDPipe) submissionId: string) {
    return this.contests.retry(user, id, submissionId);
  }
}

@Controller('submissions')
@UseGuards(JwtAuthGuard)
export class ContestSubmissionController {
  constructor(private readonly contests: ContestService) {}

  @Post()
  submit(@CurrentUser() user: AuthUser, @Body() dto: ContestSubmissionDto) { return this.contests.submit(user, dto); }
}
