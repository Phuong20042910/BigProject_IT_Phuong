import {
  Body,
  CanActivate,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProblemDifficulty, ProblemStatus, Role, ScoringType } from '@prisma/client';
import { CurrentUser, Roles } from './auth/auth.decorators';
import { JwtAuthGuard, OptionalJwtAuthGuard, RolesGuard } from './auth/auth.guards';
import type { AuthenticatedRequest, AuthUser } from './auth/auth.types';
import { PrismaService } from './prisma.service';
import {
  CreateProblemDto,
  CreateSubtaskDto,
  CreateTestCaseDto,
  ReviewProblemDto,
  UpdateProblemDto,
  UpdateTestCaseDto,
  VerifySolutionDto,
} from './dto';
import { ProblemsService } from './problems.service';

/**
 * Public / Learner endpoints for browsing published problems
 */
@Controller('problems')
export class ProblemsController {
  constructor(private readonly service: ProblemsService) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  list(
    @CurrentUser() user: AuthUser | undefined,
    @Query('search') search?: string,
    @Query('difficulty') difficulty?: ProblemDifficulty,
    @Query('tag') tag?: string,
    @Query('scoringType') scoringType?: ScoringType,
  ) {
    return this.service.listPublic({ search, difficulty, tag, scoringType }, user);
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  get(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser | undefined) {
    return this.service.getPublic(id, user);
  }
}

/**
 * Flow 2: Problem Authoring, Subtasks, Test Cases, Verify Solution & Review/Publish
 */
@Injectable()
export class ProblemTenantGuard implements CanActivate {
  constructor(private readonly db: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest & { params?: { id?: string } }>();
    const id = req.params?.id;
    if (!id || req.user?.isSuperAdmin) return true;
    if (!req.user?.tenantId || !await this.db.problem.findFirst({
      where: { id, tenantId: req.user.tenantId }, select: { id: true },
    })) throw new NotFoundException('Problem not found');
    return true;
  }
}

@Controller('admin/problems')
@UseGuards(JwtAuthGuard, RolesGuard, ProblemTenantGuard)
export class AdminProblemsController {
  constructor(private readonly service: ProblemsService) {}

  @Get()
  @Roles(Role.PS, Role.PR, Role.TA, Role.SA)
  list(@CurrentUser() user: AuthUser, @Query('status') status?: ProblemStatus) {
    return this.service.listAdmin(user, status);
  }

  @Post()
  @Roles(Role.PS, Role.TA, Role.SA)
  create(@Body() dto: CreateProblemDto, @CurrentUser() user: AuthUser) {
    return this.service.create(dto, user);
  }

  @Get(':id')
  @Roles(Role.PS, Role.PR, Role.TA, Role.SA)
  getDraft(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getDraft(id);
  }

  @Put(':id')
  @Roles(Role.PS, Role.TA, Role.SA)
  replace(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProblemDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id')
  @Roles(Role.PS, Role.TA, Role.SA)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProblemDto) {
    return this.service.update(id, dto);
  }

  @Post(':id/subtasks')
  @Roles(Role.PS, Role.TA, Role.SA)
  addSubtask(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateSubtaskDto) {
    return this.service.addSubtask(id, dto);
  }

  @Delete(':id/subtasks/:subtaskId')
  @Roles(Role.PS, Role.TA, Role.SA)
  deleteSubtask(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('subtaskId', ParseUUIDPipe) subtaskId: string,
  ) {
    return this.service.deleteSubtask(id, subtaskId);
  }

  @Post(':id/test-cases')
  @Roles(Role.PS, Role.TA, Role.SA)
  addTest(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateTestCaseDto) {
    return this.service.addTest(id, dto);
  }

  @Get(':id/test-cases')
  @Roles(Role.PS, Role.PR, Role.TA, Role.SA)
  tests(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.tests(id);
  }

  @Put(':id/test-cases/:testCaseId')
  @Roles(Role.PS, Role.TA, Role.SA)
  updateTest(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('testCaseId', ParseUUIDPipe) testCaseId: string,
    @Body() dto: UpdateTestCaseDto,
  ) {
    return this.service.updateTest(id, testCaseId, dto);
  }

  @Delete(':id/test-cases/:testCaseId')
  @Roles(Role.PS, Role.TA, Role.SA)
  deleteTest(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('testCaseId', ParseUUIDPipe) testCaseId: string,
  ) {
    return this.service.deleteTest(id, testCaseId);
  }

  @Post(':id/verify-solution')
  @Roles(Role.PS, Role.PR, Role.TA, Role.SA)
  verifySolution(@Param('id', ParseUUIDPipe) id: string, @Body() dto: VerifySolutionDto) {
    return this.service.verifySolution(id, dto);
  }

  @Post(':id/submit-review')
  @Roles(Role.PS, Role.TA, Role.SA)
  submitForReview(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.submitForReview(id);
  }

  @Post(':id/review')
  @Roles(Role.PR, Role.TA, Role.SA)
  review(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewProblemDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.review(id, dto, user);
  }

  @Patch(':id/publish')
  @Roles(Role.PS, Role.PR, Role.TA, Role.SA)
  publishPatch(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.publish(id);
  }

  @Post(':id/publish')
  @Roles(Role.PS, Role.PR, Role.TA, Role.SA)
  publishPost(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.publish(id);
  }
}
