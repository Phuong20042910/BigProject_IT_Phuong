export const ALLOWED_LANGUAGES = [
  'cpp',
  'cpp20',
  'python',
  'python311',
  'java',
  'java17',
  'javascript',
  'node20',
  'go',
  'go122',
] as const;

export type SupportedLanguage = (typeof ALLOWED_LANGUAGES)[number];

export type CanonicalLanguage = 'cpp' | 'python' | 'java' | 'javascript' | 'go';

export type ExecutionStatus = 'OK' | 'CE' | 'TLE' | 'MLE' | 'RE' | 'SYSTEM_ERROR';

export interface SandboxRunRequest {
  language: string;
  sourceCode: string;
  stdin: string;
  timeLimitMs: number;
  memoryLimitMb: number;
}

export interface SandboxRunResult {
  status: ExecutionStatus;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timeMs: number;
  memoryKb: number;
  sandboxMode: 'docker' | 'local';
}

export function normalizeLanguage(lang: string): CanonicalLanguage | null {
  switch (lang.trim().toLowerCase()) {
    case 'cpp':
    case 'cpp20':
      return 'cpp';
    case 'python':
    case 'python311':
      return 'python';
    case 'java':
    case 'java17':
      return 'java';
    case 'javascript':
    case 'js':
    case 'node20':
      return 'javascript';
    case 'go':
    case 'go122':
      return 'go';
    default:
      return null;
  }
}

export function isLanguageAllowed(requested: string, allowedLanguages: string[]): boolean {
  const canonical = normalizeLanguage(requested);
  if (!canonical) return false;
  return allowedLanguages.some((item) => normalizeLanguage(item) === canonical);
}

export function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trimEnd();
}

export function outputsMatch(actual: string, expected: string): boolean {
  return normalizeOutput(actual) === normalizeOutput(expected);
}
