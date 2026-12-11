/// <reference types="node" />

import {
  PrismaClient,
  ProblemDifficulty,
  ProblemStatus,
  ProblemVisibility,
  Role,
  ScoringType,
  TestVisibility,
} from '@prisma/client';
import { hashPassword } from '../src/common/crypto.util.ts';

const prisma = new PrismaClient();

async function main() {
  const programmingLanguages = [
    { languageCode: 'cpp20', languageName: 'C++', fileExtension: '.cpp', version: '20 (GCC 12)', timeMultiplier: 1, memoryBonusMb: 0, technicalNote: 'Chuẩn tham chiếu gốc (C++ ×1.0)' },
    { languageCode: 'go122', languageName: 'Go', fileExtension: '.go', version: '1.22', timeMultiplier: 1.5, memoryBonusMb: 64, technicalNote: 'Bù chi phí Goroutine scheduler và GC' },
    { languageCode: 'java17', languageName: 'Java', fileExtension: '.java', version: '17 (OpenJDK)', timeMultiplier: 2, memoryBonusMb: 128, technicalNote: 'Bù thời gian khởi tạo JVM và JIT (Java ×2.0)' },
    { languageCode: 'node20', languageName: 'Node.js', fileExtension: '.js', version: '20 (V8)', timeMultiplier: 2.5, memoryBonusMb: 128, technicalNote: 'Bù biên dịch động V8 JIT' },
    { languageCode: 'python311', languageName: 'Python', fileExtension: '.py', version: '3.11', timeMultiplier: 3, memoryBonusMb: 64, technicalNote: 'Bù vòng lặp thông dịch CPython (Python ×3.0)' },
  ];
  for (const language of programmingLanguages) {
    await prisma.programmingLanguage.upsert({
      where: { languageCode: language.languageCode },
      update: { ...language, isActive: true },
      create: { ...language, isActive: true },
    });
  }

  // 1. Seed Tenants
  const hust = await prisma.tenant.upsert({
    where: { slug: 'hust' },
    update: {},
    create: {
      slug: 'hust',
      name: 'Đại học Bách khoa Hà Nội (HUST)',
      shortName: 'HUST',
      brandColor: '#dc2626',
      plan: 'Enterprise',
      aiQuotaMonthly: 5000,
    },
  });

  const fpt = await prisma.tenant.upsert({
    where: { slug: 'fpt-software' },
    update: {},
    create: {
      slug: 'fpt-software',
      name: 'FPT Software Recruitment',
      shortName: 'FSoft',
      brandColor: '#2563eb',
      plan: 'Enterprise',
      aiQuotaMonthly: 3000,
    },
  });

  // 2. Seed Demo Users for all 5 roles (password: Password123!)
  const defaultPasswordHash = hashPassword('Password123!');

  const demoUsers: Array<{
    email: string;
    fullName: string;
    department: string;
    isSuperAdmin?: boolean;
    memberships: Array<{ tenantId: string; roles: Role[] }>;
  }> = [
    {
      email: 'student@hust.edu.vn',
      fullName: 'Nguyễn Văn An',
      department: 'K68 Khoa học máy tính',
      memberships: [
        { tenantId: hust.id, roles: [Role.CT] },
        { tenantId: fpt.id, roles: [Role.CT] },
      ],
    },
    {
      email: 'setter@hust.edu.vn',
      fullName: 'TS. Trần Minh',
      department: 'Viện CNTT&TT',
      memberships: [{ tenantId: hust.id, roles: [Role.PS, Role.CT] }],
    },
    {
      email: 'proctor@hust.edu.vn',
      fullName: 'ThS. Lê Hoa',
      department: 'Hội đồng thi',
      memberships: [{ tenantId: hust.id, roles: [Role.PR] }],
    },
    {
      email: 'admin@hust.edu.vn',
      fullName: 'PGS. Phạm Quang',
      department: 'Ban Quản trị Khoa',
      memberships: [{ tenantId: hust.id, roles: [Role.TA, Role.PS, Role.PR] }],
    },
    {
      email: 'root@codejudge.io',
      fullName: 'Platform Super Admin',
      department: 'Platform Ops',
      isSuperAdmin: true,
      memberships: [
        { tenantId: hust.id, roles: [Role.SA, Role.TA] },
        { tenantId: fpt.id, roles: [Role.SA, Role.TA] },
      ],
    },
  ];

  const createdUsers: Record<string, string> = {};
  for (const item of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: item.email },
      update: { fullName: item.fullName, department: item.department },
      create: {
        username: item.email,
        email: item.email,
        passwordHash: defaultPasswordHash,
        fullName: item.fullName,
        department: item.department,
        isSuperAdmin: Boolean(item.isSuperAdmin),
      },
    });
    createdUsers[item.email] = user.id;

    for (const m of item.memberships) {
      await prisma.tenantMember.upsert({
        where: { tenantId_userId: { tenantId: m.tenantId, userId: user.id } },
        update: { roles: m.roles },
        create: { tenantId: m.tenantId, userId: user.id, roles: m.roles },
      });
    }
  }

  // 3. Seed Sample Published Problem (ACM-ICPC)
  const existingSum = await prisma.problem.findUnique({
    where: { tenantId_slug: { tenantId: hust.id, slug: 'tong-hai-so' } },
  });

  if (!existingSum) {
    await prisma.problem.create({
      data: {
        tenantId: hust.id,
        slug: 'tong-hai-so',
        title: 'Tổng hai số nguyên (A + B)',
        difficulty: ProblemDifficulty.EASY,
        tags: ['math', 'implementation'],
        statement: 'Cho hai số nguyên `a` và `b`. Hãy tính và in ra tổng `a + b`.',
        inputDescription: 'Một dòng gồm hai số nguyên `a` và `b` cách nhau bởi dấu cách.',
        outputDescription: 'Một số nguyên duy nhất là tổng `a + b`.',
        constraints: '-10^9 <= a, b <= 10^9',
        timeLimitMs: 1000,
        memoryLimitMb: 128,
        allowedLanguages: ['python311', 'node20', 'cpp20', 'java17', 'go122'],
        scoringType: ScoringType.ACM_ICPC,
        visibility: ProblemVisibility.GLOBAL_PUBLIC,
        status: ProblemStatus.PUBLISHED,
        isVerified: true,
        authorId: createdUsers['setter@hust.edu.vn'],
        reviewerId: createdUsers['proctor@hust.edu.vn'],
        referenceLanguage: 'python311',
        referenceSolution: 'a, b = map(int, input().split())\nprint(a + b)\n',
        testCases: {
          create: [
            {
              input: '2 3\n',
              output: '5\n',
              explanation: '2 + 3 = 5',
              visibility: TestVisibility.SAMPLE,
              orderIndex: 0,
            },
            {
              input: '-10 25\n',
              output: '15\n',
              visibility: TestVisibility.HIDDEN,
              orderIndex: 1,
            },
            {
              input: '1000000000 1000000000\n',
              output: '2000000000\n',
              visibility: TestVisibility.HIDDEN,
              orderIndex: 2,
            },
          ],
        },
      },
    });
  }

  // 4. Seed Sample IOI Problem with Subtasks
  const existingMaxSubarray = await prisma.problem.findUnique({
    where: { tenantId_slug: { tenantId: hust.id, slug: 'day-con-tong-lon-nhat' } },
  });

  if (!existingMaxSubarray) {
    const ioiProblem = await prisma.problem.create({
      data: {
        tenantId: hust.id,
        slug: 'day-con-tong-lon-nhat',
        title: 'Dãy con liên tiếp có tổng lớn nhất (Kadane)',
        difficulty: ProblemDifficulty.MEDIUM,
        tags: ['dp', 'array'],
        statement:
          'Cho mảng số nguyên gồm `n` phần tử. Tìm tổng lớn nhất của một dãy con liên tiếp không rỗng.',
        inputDescription: 'Dòng 1: số nguyên dương `n`. Dòng 2: `n` số nguyên `a_i`.',
        outputDescription: 'Một số nguyên duy nhất là tổng lớn nhất tìm được.',
        constraints: '1 <= n <= 2*10^5, |a_i| <= 10^9',
        timeLimitMs: 1000,
        memoryLimitMb: 256,
        allowedLanguages: ['python311', 'node20', 'cpp20', 'java17', 'go122'],
        scoringType: ScoringType.IOI,
        visibility: ProblemVisibility.GLOBAL_PUBLIC,
        status: ProblemStatus.PUBLISHED,
        isVerified: true,
        authorId: createdUsers['setter@hust.edu.vn'],
        reviewerId: createdUsers['proctor@hust.edu.vn'],
        subtasks: {
          create: [
            { name: 'Subtask 1', constraintsNote: 'n <= 1000', maxScore: 30, orderIndex: 0 },
            { name: 'Subtask 2', constraintsNote: 'n <= 200000', maxScore: 70, orderIndex: 1 },
          ],
        },
      },
      include: { subtasks: { orderBy: { orderIndex: 'asc' } } },
    });

    await prisma.testCase.createMany({
      data: [
        {
          problemId: ioiProblem.id,
          input: '5\n-2 1 -3 4 -1\n',
          output: '4\n',
          explanation: 'Dãy con [4] có tổng lớn nhất là 4.',
          visibility: TestVisibility.SAMPLE,
          orderIndex: 0,
        },
        {
          problemId: ioiProblem.id,
          subtaskId: ioiProblem.subtasks[0]?.id,
          input: '9\n-2 1 -3 4 -1 2 1 -5 4\n',
          output: '6\n',
          visibility: TestVisibility.HIDDEN,
          orderIndex: 1,
        },
        {
          problemId: ioiProblem.id,
          subtaskId: ioiProblem.subtasks[1]?.id,
          input: '4\n-5 -2 -9 -1\n',
          output: '-1\n',
          visibility: TestVisibility.HIDDEN,
          orderIndex: 2,
        },
      ],
    });
  }

  console.log('Seed completed successfully. Demo password for all users: Password123!');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
