import {
  LANGUAGES,
  type JudgeStatus,
  type Language,
  type Submission,
  type TestCaseResult,
  type Verdict,
} from "@/lib/types";

/**
 * Định dạng mốc thời gian ISO cố định không phụ thuộc múi giờ máy khách
 * Ví dụ: "2026-12-01T13:02:00+07:00" -> "13:02 · 01/12"
 */
export function formatSubmissionTime(iso: string): string {
  if (iso.length >= 16) {
    return `${iso.slice(11, 16)} · ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  }
  return iso;
}

export function getLanguageLabel(lang: Language): string {
  return LANGUAGES.find((l) => l.id === lang)?.label ?? lang;
}

export function getLanguageMonaco(lang: Language): string {
  return LANGUAGES.find((l) => l.id === lang)?.monaco ?? "cpp";
}

/** Test dừng sớm tất định theo loại Verdict khi mô phỏng chấm ACM */
export function getDeterministicFailTest(verdict: Verdict, totalTests: number): number {
  const rawMap: Record<Verdict, number> = {
    AC: totalTests,
    WA: 7,
    TLE: 10,
    RE: 4,
    MLE: 9,
    CE: 1,
  };
  return Math.max(1, Math.min(totalTests, rawMap[verdict]));
}

export function buildCompileErrorLog(lang: Language): string {
  switch (lang) {
    case "cpp20":
      return `g++ -std=c++20 -O2 -pipe -static -s solution.cpp -o solution\nsolution.cpp: In function 'int main()':\nsolution.cpp:20:41: error: expected ';' before '}' token\n   20 |                 cout << i + 1 << " " << j + 1\n      |                                         ^\n      |                                         ;\n   21 |             }`;
    case "python311":
      return `python3 -m py_compile solution.py\n  File "solution.py", line 11\n    if a[i] + a[j] == target\n                            ^\nSyntaxError: expected ':'`;
    case "java17":
      return `javac -encoding UTF-8 Main.java\nMain.java:16: error: ';' expected\n                    System.out.println((i + 1) + " " + (j + 1))\n                                                               ^\n1 error`;
    case "go122":
      return `go build -o solution main.go\n# command-line-arguments\n./main.go:16:33: syntax error: unexpected newline, expecting comma or )`;
    case "node20":
      return `node --check solution.js\nsolution.js:8\n      console.log(i + 1, j + 1\n                              ^\nSyntaxError: missing ) after argument list`;
  }
}

export function buildRuntimeErrorLog(lang: Language): string {
  switch (lang) {
    case "cpp20":
      return `sandbox: process terminated by signal SIGSEGV (Segmentation fault — address 0x0)\nExit code: 139 · Cgroup PIDs: 1/64 · Network: isolated (--network=none)`;
    case "python311":
      return `Traceback (most recent call last):\n  File "/sandbox/work/solution.py", line 14, in main\n    if a[i] + a[j] == target:\nIndexError: list index out of range`;
    case "java17":
      return `Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException: Index 100000 out of bounds for length 100000\n    at Main.main(Main.java:14)`;
    case "go122":
      return `panic: runtime error: index out of range [100000] with length 100000\n\ngoroutine 1 [running]:\nmain.main()\n\t/sandbox/work/main.go:14 +0x12c`;
    case "node20":
      return `RangeError: Maximum call stack size exceeded\n    at solve (/sandbox/work/solution.js:6:17)`;
  }
}

/**
 * Dựng bảng kết quả từng test hoàn toàn tất định (không gọi Math.random)
 * phục vụ cả trang Lịch sử nộp bài và tab Bài nộp trong IDE.
 */
export function buildDeterministicTests(sub: Submission): TestCaseResult[] {
  const seed = Number.parseInt(sub.id.replace(/\D/g, ""), 10) || 101;
  const total = Math.max(1, sub.totalTests);
  const baseTime = sub.timeMs ?? 60;
  const baseMem = sub.memoryKb ?? 9200;

  if (sub.verdict === "CE") {
    return Array.from({ length: total }, (_, idx) => ({
      index: idx + 1,
      status: "SKIPPED" as JudgeStatus,
    }));
  }

  const failAt =
    sub.verdict === "AC"
      ? total + 1
      : (sub.failedAt ?? getDeterministicFailTest(sub.verdict, total));

  return Array.from({ length: total }, (_, idx) => {
    const testNo = idx + 1;
    if (testNo < failAt) {
      // Các test đầu vượt qua AC với thời gian & bộ nhớ tăng nhẹ theo kích thước test
      const ratio = 0.25 + (0.65 * testNo) / total;
      const jitter = ((seed + testNo * 17) % 19) - 9;
      const t = Math.max(4, Math.round(Math.min(baseTime * 0.85, baseTime * ratio) + jitter));
      const m = Math.max(2048, Math.round(baseMem * (0.78 + (0.2 * testNo) / total)));
      return {
        index: testNo,
        status: "AC" as JudgeStatus,
        timeMs: t,
        memoryKb: m,
      };
    }

    if (testNo === failAt) {
      return {
        index: testNo,
        status: sub.verdict,
        timeMs: sub.timeMs ?? 1000,
        memoryKb: sub.memoryKb ?? 16384,
      };
    }

    return {
      index: testNo,
      status: "SKIPPED" as JudgeStatus,
    };
  });
}
