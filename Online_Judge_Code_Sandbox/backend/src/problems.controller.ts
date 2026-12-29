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
  RequestPublicVisibilityDto,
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

  @Delete(':id')
  @Roles(Role.PS, Role.TA, Role.SA)
  deleteDraft(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.deleteDraft(id, user);
  }

  @Get(':id')
  @Roles(Role.PS, Role.PR, Role.TA, Role.SA)
  getDraft(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.getDraft(id, user);
  }

  @Put(':id')
  @Roles(Role.PS, Role.TA, Role.SA)
  replace(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProblemDto, @CurrentUser() user: AuthUser) {
    return this.service.update(id, dto, user);
  }

  @Patch(':id')
  @Roles(Role.PS, Role.TA, Role.SA)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProblemDto, @CurrentUser() user: AuthUser) {
    return this.service.update(id, dto, user);
  }

  @Post(':id/subtasks')
  @Roles(Role.PS, Role.TA, Role.SA)
  addSubtask(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateSubtaskDto, @CurrentUser() user: AuthUser) {
    return this.service.addSubtask(id, dto, user);
  }

  @Delete(':id/subtasks/:subtaskId')
  @Roles(Role.PS, Role.TA, Role.SA)
  deleteSubtask(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('subtaskId', ParseUUIDPipe) subtaskId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.deleteSubtask(id, subtaskId, user);
  }

  @Post(':id/test-cases')
  @Roles(Role.PS, Role.TA, Role.SA)
  addTest(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateTestCaseDto, @CurrentUser() user: AuthUser) {
    return this.service.addTest(id, dto, user);
  }

  @Get(':id/test-cases')
  @Roles(Role.PS, Role.PR, Role.TA, Role.SA)
  tests(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.tests(id, user);
  }

  @Put(':id/test-cases/:testCaseId')
  @Roles(Role.PS, Role.TA, Role.SA)
  updateTest(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('testCaseId', ParseUUIDPipe) testCaseId: string,
    @Body() dto: UpdateTestCaseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.updateTest(id, testCaseId, dto, user);
  }

  @Delete(':id/test-cases/:testCaseId')
  @Roles(Role.PS, Role.TA, Role.SA)
  deleteTest(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('testCaseId', ParseUUIDPipe) testCaseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.deleteTest(id, testCaseId, user);
  }

  @Post(':id/verify-solution')
  @Roles(Role.PS, Role.PR, Role.TA, Role.SA)
  verifySolution(@Param('id', ParseUUIDPipe) id: string, @Body() dto: VerifySolutionDto, @CurrentUser() user: AuthUser) {
    return this.service.verifySolution(id, dto, user);
  }

  @Put(':id/reference-solution')
  @Roles(Role.PS, Role.TA, Role.SA)
  saveReferenceSolution(@Param('id', ParseUUIDPipe) id: string, @Body() dto: VerifySolutionDto, @CurrentUser() user: AuthUser) {
    return this.service.saveReferenceSolution(id, dto, user);
  }

  @Post(':id/submit-review')
  @Roles(Role.PS, Role.TA, Role.SA)
  submitForReview(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.submitForReview(id, user);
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

  @Post(':id/request-public')
  @Roles(Role.PS, Role.TA, Role.SA)
  requestPublicVisibility(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RequestPublicVisibilityDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.requestPublicVisibility(id, dto, user);
  }

  @Patch(':id/publish')
  @Roles(Role.PS, Role.PR, Role.TA, Role.SA)
  publishPatch(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.publish(id, user);
  }

  @Post(':id/publish')
  @Roles(Role.PS, Role.PR, Role.TA, Role.SA)
  publishPost(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.publish(id, user);
  }
}

@Controller('admin/visibility-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProblemVisibilityRequestsController {
  constructor(private readonly service: ProblemsService) {}

  @Get()
  @Roles(Role.PR, Role.TA, Role.SA)
  list(@CurrentUser() user: AuthUser) {
    return this.service.listPublicVisibilityRequests(user);
  }

  @Get(':id')
  @Roles(Role.PR, Role.TA, Role.SA)
  get(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.getPublicVisibilityRequest(id, user);
  }

  @Post(':id/review')
  @Roles(Role.PR, Role.TA, Role.SA)
  review(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewProblemDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.reviewPublicVisibilityRequest(id, dto, user);
  }
}
