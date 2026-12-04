import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AdminGuard } from './auth';
import { CreateProblemDto, CreateTestCaseDto, UpdateProblemDto } from './dto';
import { ProblemsService } from './problems.service';
@Controller('problems')
export class ProblemsController {
  constructor(private readonly service: ProblemsService) {}
  @Post() @UseGuards(AdminGuard) create(@Body() dto: CreateProblemDto) { return this.service.create(dto); }
  @Get() list() { return this.service.list(); }
  @Get(':id') get(@Param('id', ParseUUIDPipe) id: string) { return this.service.getPublic(id); }
  @Patch(':id') @UseGuards(AdminGuard) update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProblemDto) { return this.service.update(id, dto); }
  @Post(':id/test-cases') @UseGuards(AdminGuard) addTest(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateTestCaseDto) { return this.service.addTest(id, dto); }
  @Get(':id/test-cases') @UseGuards(AdminGuard) tests(@Param('id', ParseUUIDPipe) id: string) { return this.service.tests(id); }
  @Post(':id/publish') @UseGuards(AdminGuard) publish(@Param('id', ParseUUIDPipe) id: string) { return this.service.publish(id); }
  @Get(':id/draft') @UseGuards(AdminGuard) draft(@Param('id', ParseUUIDPipe) id: string) { return this.service.getDraft(id); }
}
