import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ProblemStatus, TestVisibility } from '@prisma/client';
import { PrismaService } from './prisma.service';
import { CreateProblemDto, CreateTestCaseDto, UpdateProblemDto } from './dto';
@Injectable()
export class ProblemsService {
  constructor(private readonly db: PrismaService) {}
  async create(dto: CreateProblemDto) {
    const {samples = [], ...data} = dto;
    return this.db.problem.create({data: {...data, testCases: {create: samples.map(s => ({...s, visibility: TestVisibility.SAMPLE}))}}, include: {testCases: true}});
  }
  list() { return this.db.problem.findMany({where:{status:ProblemStatus.PUBLISHED}, select:{id:true,title:true,timeLimitMs:true,memoryLimitMb:true,allowedLanguages:true,createdAt:true}, orderBy:{createdAt:'desc'}}); }
  async getPublic(id: string) {
    const problem = await this.db.problem.findFirst({where:{id,status:ProblemStatus.PUBLISHED}, include:{testCases:{where:{visibility:TestVisibility.SAMPLE}, select:{id:true,input:true,output:true,explanation:true}}}});
    if (!problem) throw new NotFoundException('Problem not found');
    return problem;
  }
  async getDraft(id: string) { const p = await this.db.problem.findUnique({where:{id}}); if (!p) throw new NotFoundException('Problem not found'); return p; }
  async update(id: string, dto: UpdateProblemDto) {
    const result = await this.db.problem.updateMany({where:{id,status:ProblemStatus.DRAFT},data:dto});
    if (!result.count) { await this.getDraft(id); throw new ConflictException('Only drafts can be changed'); }
    return this.getDraft(id);
  }
  async addTest(id: string, dto: CreateTestCaseDto) {
    return this.db.$transaction(async tx => {
      const updated = await tx.problem.updateMany({where:{id,status:ProblemStatus.DRAFT},data:{updatedAt:new Date()}});
      if (!updated.count) { const p = await tx.problem.findUnique({where:{id}}); if (!p) throw new NotFoundException('Problem not found'); throw new ConflictException('Only drafts can be changed'); }
      return tx.testCase.create({data:{...dto,problemId:id}});
    });
  }
  async tests(id: string) { await this.getDraft(id); return this.db.testCase.findMany({where:{problemId:id},orderBy:{createdAt:'asc'}}); }
  async publish(id: string) {
    return this.db.$transaction(async tx => {
      const locked = await tx.problem.updateMany({where:{id,status:ProblemStatus.DRAFT},data:{updatedAt:new Date()}});
      if (!locked.count) { const p = await tx.problem.findUnique({where:{id}}); if (!p) throw new NotFoundException('Problem not found'); throw new ConflictException('Problem is already published'); }
      const count = await tx.testCase.count({where:{problemId:id,visibility:TestVisibility.HIDDEN}});
      if (!count) throw new BadRequestException('At least one hidden test case is required');
      return tx.problem.update({where:{id},data:{status:ProblemStatus.PUBLISHED}});
    });
  }
}
