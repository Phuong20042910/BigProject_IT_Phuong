import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { spawn } from 'child_process';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import {
  type CanonicalLanguage,
  normalizeLanguage,
  type SandboxRunRequest,
  type SandboxRunResult,
} from './judge.types';

const MAX_OUTPUT_BYTES = 64 * 1024; // 64 KB cap to prevent output flooding
const COMPILE_TIMEOUT_MS = 15_000;
const DOCKER_STARTUP_TIMEOUT_MS = Number(process.env.SANDBOX_STARTUP_TIMEOUT_MS || 120_000);

interface DockerLangSpec {
  image: string;
  sourceFile: string;
  compileCmd?: string;
  runCmd: string;
}

const DOCKER_SPECS: Record<CanonicalLanguage, DockerLangSpec> = {
  python: {
    image: process.env.SANDBOX_IMAGE_PYTHON || 'python:3.11-alpine',
    sourceFile: 'main.py',
    runCmd: 'python3 -I /src/main.py',
  },
  javascript: {
    image: process.env.SANDBOX_IMAGE_NODE || 'node:20-alpine',
    sourceFile: 'main.js',
    runCmd: 'node /src/main.js',
  },
  cpp: {
    image: process.env.SANDBOX_IMAGE_CPP || 'gcc:13',
    sourceFile: 'main.cpp',
    compileCmd: 'g++ -O2 -std=c++20 /src/main.cpp -o /work/main',
    runCmd: '/work/main',
  },
  java: {
    image: process.env.SANDBOX_IMAGE_JAVA || 'eclipse-temurin:17-jdk-alpine',
    sourceFile: 'Main.java',
    compileCmd: 'javac -d /work /src/Main.java',
    runCmd: 'java -Xmx128m -cp /work Main',
  },
  go: {
    image: process.env.SANDBOX_IMAGE_GO || 'golang:1.22-alpine',
    sourceFile: 'main.go',
    compileCmd: 'GOCACHE=/tmp/gocache go build -o /work/main /src/main.go',
    runCmd: '/work/main',
  },
};

interface ProcessExecResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
  startupTimedOut: boolean;
  compileTimedOut: boolean;
  executionStarted: boolean;
  timeMs: number;
  spawnError?: string;
}

interface ProcessTimingOptions {
  compileStartMarker?: string;
  compileTimeoutMs?: number;
  executionStartMarker?: string;
  executionTimeoutMs?: number;
}

@Injectable()
export class SandboxService {
  private readonly logger = new Logger(SandboxService.name);

  getSandboxMode(): 'docker' | 'local' {
    return (process.env.SANDBOX_MODE || 'docker').toLowerCase() === 'local' ? 'local' : 'docker';
  }

  async execute(req: SandboxRunRequest): Promise<SandboxRunResult> {
    const canonical = normalizeLanguage(req.language);
    if (!canonical) {
      throw new BadRequestException(`Unsupported language: ${req.language}`);
    }

    const timeLimitMs = Math.min(Math.max(req.timeLimitMs, 100), 15_000);
    const memoryLimitMb = Math.min(Math.max(req.memoryLimitMb, 32), 1024);

    if (this.getSandboxMode() === 'local') {
      return this.executeLocal(canonical, req.sourceCode, req.stdin, timeLimitMs);
    }

    return this.executeDocker(canonical, req.sourceCode, req.stdin, timeLimitMs, memoryLimitMb);
  }

  private async executeDocker(
    lang: CanonicalLanguage,
    sourceCode: string,
    stdin: string,
    timeLimitMs: number,
    memoryLimitMb: number,
  ): Promise<SandboxRunResult> {
    const spec = DOCKER_SPECS[lang];
    const runId = randomUUID().replace(/-/g, '').slice(0, 12);
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), `oj-sandbox-${runId}-`));
    const containerName = `oj-sbx-${runId}`;

    try {
      await fs.writeFile(path.join(tempDir, spec.sourceFile), sourceCode, 'utf8');

      // Shell script inside container: compile (if needed) then run with strict exit code separation
      const compileStartMarker = `__OJ_COMPILE_START_${runId}__`;
      const executionStartMarker = `__OJ_EXEC_START_${runId}__`;
      const innerCmd = spec.compileCmd
        ? `printf '%s\\n' '${compileStartMarker}' >&2; ${spec.compileCmd} || exit 101; printf '%s\\n' '${executionStartMarker}' >&2; exec ${spec.runCmd}`
        : `printf '%s\\n' '${executionStartMarker}' >&2; exec ${spec.runCmd}`;

      const dockerArgs: string[] = [
        'run',
        '--rm',
        '-i',
        '--name',
        containerName,
        '--network=none',
        '--read-only',
        '--cap-drop=ALL',
        '--security-opt=no-new-privileges',
        `--memory=${memoryLimitMb}m`,
        `--memory-swap=${memoryLimitMb}m`,
        '--cpus=1',
        '--pids-limit=32',
        '--tmpfs',
        '/tmp:rw,noexec,nosuid,size=32m',
        '--tmpfs',
        '/work:rw,exec,nosuid,nodev,size=64m',
        '--user',
        process.env.SANDBOX_DOCKER_USER || '1000:1000',
        '-v',
        `${tempDir}:/src:ro`,
        spec.image,
        'sh',
        '-c',
        innerCmd,
      ];

      // Docker startup and image pulls happen before compile/run; count those separately from contestant runtime.
      const execResult = await this.spawnBounded(
        'docker',
        dockerArgs,
        stdin,
        DOCKER_STARTUP_TIMEOUT_MS,
        {
          ...(spec.compileCmd ? { compileStartMarker, compileTimeoutMs: COMPILE_TIMEOUT_MS } : {}),
          executionStartMarker,
          executionTimeoutMs: timeLimitMs,
        },
      );

      if (execResult.startupTimedOut) {
        this.forceRemoveContainer(containerName);
        return {
          status: 'SYSTEM_ERROR',
          stdout: execResult.stdout,
          stderr: 'Docker chưa khởi động được sandbox trong thời gian cho phép. Hãy kiểm tra Docker và image ngôn ngữ.',
          exitCode: null,
          timeMs: 0,
          memoryKb: 0,
          sandboxMode: 'docker',
        };
      }

      if (execResult.timedOut) {
        this.forceRemoveContainer(containerName);
        return {
          status: 'TLE',
          stdout: execResult.stdout,
          stderr: `Time Limit Exceeded (${execResult.timeMs} ms > ${timeLimitMs} ms)`,
          exitCode: null,
          timeMs: execResult.timeMs,
          memoryKb: 0,
          sandboxMode: 'docker',
        };
      }

      if (execResult.compileTimedOut) {
        this.forceRemoveContainer(containerName);
        return {
          status: 'CE',
          stdout: execResult.stdout,
          stderr: execResult.stderr || `Compilation timed out (${COMPILE_TIMEOUT_MS} ms)`,
          exitCode: 101,
          timeMs: 0,
          memoryKb: 0,
          sandboxMode: 'docker',
        };
      }

      if (execResult.spawnError) {
        this.logger.warn(`Docker sandbox spawn error: ${execResult.spawnError}`);
        return {
          status: 'SYSTEM_ERROR',
          stdout: '',
          stderr: `Docker sandbox unavailable: ${execResult.spawnError}`,
          exitCode: null,
          timeMs: execResult.timeMs,
          memoryKb: 0,
          sandboxMode: 'docker',
        };
      }

      if (execResult.exitCode === 101) {
        return {
          status: 'CE',
          stdout: execResult.stdout,
          stderr: execResult.stderr || 'Compilation Error',
          exitCode: 101,
          timeMs: execResult.timeMs,
          memoryKb: 0,
          sandboxMode: 'docker',
        };
      }

      if (!execResult.executionStarted) {
        return {
          status: 'SYSTEM_ERROR',
          stdout: execResult.stdout,
          stderr: execResult.stderr || 'Docker không khởi chạy được chương trình trong sandbox.',
          exitCode: execResult.exitCode,
          timeMs: execResult.timeMs,
          memoryKb: 0,
          sandboxMode: 'docker',
        };
      }

      if (execResult.exitCode === 137) {
        return {
          status: 'MLE',
          stdout: execResult.stdout,
          stderr: execResult.stderr || `Memory Limit Exceeded (${memoryLimitMb} MB)`,
          exitCode: 137,
          timeMs: execResult.timeMs,
          memoryKb: memoryLimitMb * 1024,
          sandboxMode: 'docker',
        };
      }

      if (execResult.exitCode !== 0) {
        return {
          status: 'RE',
          stdout: execResult.stdout,
          stderr: execResult.stderr || `Runtime Error (exit code ${execResult.exitCode})`,
          exitCode: execResult.exitCode,
          timeMs: execResult.timeMs,
          memoryKb: 0,
          sandboxMode: 'docker',
        };
      }

      if (execResult.timeMs > timeLimitMs) {
        return {
          status: 'TLE',
          stdout: execResult.stdout,
          stderr: `Time Limit Exceeded (${execResult.timeMs} ms > ${timeLimitMs} ms)`,
          exitCode: 0,
          timeMs: execResult.timeMs,
          memoryKb: 0,
          sandboxMode: 'docker',
        };
      }

      return {
        status: 'OK',
        stdout: execResult.stdout,
        stderr: execResult.stderr,
        exitCode: 0,
        timeMs: execResult.timeMs,
        memoryKb: 0,
        sandboxMode: 'docker',
      };
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
    }
  }

  /**
   * Local dev fallback (SANDBOX_MODE=local) for rapid testing without Docker images.
   * NOT for production use — production must always use SANDBOX_MODE=docker.
   */
  private async executeLocal(
    lang: CanonicalLanguage,
    sourceCode: string,
    stdin: string,
    timeLimitMs: number,
  ): Promise<SandboxRunResult> {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'oj-local-'));
    try {
      let cmd: string;
      let args: string[];

      if (lang === 'javascript') {
        const filePath = path.join(tempDir, 'main.js');
        await fs.writeFile(filePath, sourceCode, 'utf8');
        cmd = process.execPath;
        args = [filePath];
      } else if (lang === 'python') {
        const filePath = path.join(tempDir, 'main.py');
        await fs.writeFile(filePath, sourceCode, 'utf8');
        cmd = process.platform === 'win32' ? 'python' : 'python3';
        args = ['-I', filePath];
      } else {
        return {
          status: 'SYSTEM_ERROR',
          stdout: '',
          stderr: `Local dev mode only supports javascript & python. Set SANDBOX_MODE=docker for ${lang}.`,
          exitCode: null,
          timeMs: 0,
          memoryKb: 0,
          sandboxMode: 'local',
        };
      }

      const execResult = await this.spawnBounded(cmd, args, stdin, timeLimitMs);

      if (execResult.timedOut) {
        return {
          status: 'TLE',
          stdout: execResult.stdout,
          stderr: execResult.stderr || `Time Limit Exceeded (${timeLimitMs} ms)`,
          exitCode: null,
          timeMs: timeLimitMs,
          memoryKb: 0,
          sandboxMode: 'local',
        };
      }

      if (execResult.spawnError) {
        return {
          status: 'SYSTEM_ERROR',
          stdout: '',
          stderr: execResult.spawnError,
          exitCode: null,
          timeMs: execResult.timeMs,
          memoryKb: 0,
          sandboxMode: 'local',
        };
      }

      return {
        status: execResult.exitCode === 0 ? 'OK' : 'RE',
        stdout: execResult.stdout,
        stderr: execResult.stderr,
        exitCode: execResult.exitCode,
        timeMs: execResult.timeMs,
        memoryKb: 0,
        sandboxMode: 'local',
      };
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
    }
  }

  private spawnBounded(
    command: string,
    args: string[],
    stdinData: string,
    timeoutMs: number,
    timing?: ProcessTimingOptions,
  ): Promise<ProcessExecResult> {
    return new Promise((resolve) => {
      const start = Date.now();
      let settled = false;
      let timedOut = false;
      let startupTimedOut = false;
      let compileTimedOut = false;
      let phase: 'startup' | 'compile' | 'execution' = timing ? 'startup' : 'execution';
      let executionStartedAt: number | null = timing ? null : start;
      let stdoutBuf = Buffer.alloc(0);
      let stderrBuf = Buffer.alloc(0);

      const child = spawn(command, args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      });

      let timer: ReturnType<typeof setTimeout> | undefined;
      const armTimer = (durationMs: number) => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          if (phase === 'startup') startupTimedOut = true;
          else if (phase === 'compile') compileTimedOut = true;
          else timedOut = true;
          try {
            child.kill('SIGKILL');
          } catch {
            // ignore
          }
        }, durationMs);
      };
      armTimer(timeoutMs);

      const finish = (exitCode: number | null, spawnError?: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({
          stdout: stdoutBuf.toString('utf8'),
          stderr: stderrBuf.toString('utf8'),
          exitCode,
          timedOut,
          startupTimedOut,
          compileTimedOut,
          executionStarted: executionStartedAt !== null,
          timeMs: Date.now() - (executionStartedAt ?? start),
          spawnError,
        });
      };

      child.stdout.on('data', (chunk: Buffer) => {
        if (stdoutBuf.length < MAX_OUTPUT_BYTES) {
          const remaining = MAX_OUTPUT_BYTES - stdoutBuf.length;
          stdoutBuf = Buffer.concat([stdoutBuf, chunk.subarray(0, remaining)]);
        }
      });

      child.stderr.on('data', (chunk: Buffer) => {
        if (stderrBuf.length < MAX_OUTPUT_BYTES) {
          const remaining = MAX_OUTPUT_BYTES - stderrBuf.length;
          stderrBuf = Buffer.concat([stderrBuf, chunk.subarray(0, remaining)]);
        }

        const activateMarker = (value: string, nextPhase: 'compile' | 'execution') => {
          const marker = Buffer.from(value, 'utf8');
          const markerIndex = stderrBuf.indexOf(marker);
          if (markerIndex < 0) return false;

          stderrBuf = Buffer.concat([
            stderrBuf.subarray(0, markerIndex),
            stderrBuf.subarray(markerIndex + marker.length),
          ]);
          phase = nextPhase;
          if (nextPhase === 'compile') {
            armTimer(timing?.compileTimeoutMs ?? COMPILE_TIMEOUT_MS);
          } else {
            executionStartedAt = Date.now();
            armTimer(timing?.executionTimeoutMs ?? timeoutMs);
          }
          return true;
        };

        if (timing && phase === 'startup') {
          if (timing.compileStartMarker) {
            activateMarker(timing.compileStartMarker, 'compile');
          } else if (timing.executionStartMarker) {
            activateMarker(timing.executionStartMarker, 'execution');
          }
        }
        if (timing && phase === 'compile' && timing.executionStartMarker) {
          activateMarker(timing.executionStartMarker, 'execution');
        }
      });

      child.on('error', (err) => finish(null, err.message));
      child.on('close', (code) => finish(code));

      if (stdinData.length > 0) {
        child.stdin.write(stdinData);
      }
      child.stdin.end();
    });
  }

  private forceRemoveContainer(containerName: string) {
    try {
      const killer = spawn('docker', ['rm', '-f', containerName], {
        stdio: 'ignore',
        windowsHide: true,
      });
      killer.unref();
    } catch {
      // ignore cleanup error
    }
  }
}
