import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const MAX_OUTPUT_BYTES = 64 * 1024;

export interface TestCaseInput {
  id: string;
  name: string;
  input: string;
  expectedOutput: string;
}

export interface RunnerAvailability {
  javascript: boolean;
  python: boolean;
  cpp: boolean;
  java: boolean;
}

function commandExists(cmd: string, args: string[]): boolean {
  try {
    execFileSync(cmd, args, { stdio: 'ignore', timeout: 2000 });
    return true;
  } catch {
    return false;
  }
}

let cachedRunners: RunnerAvailability | null = null;

export function detectRunners(): RunnerAvailability {
  if (cachedRunners) return cachedRunners;
  cachedRunners = {
    javascript: true,
    python: commandExists('python3', ['--version']),
    cpp: commandExists('g++', ['--version']),
    java: commandExists('javac', ['-version']) && commandExists('java', ['-version']),
  };
  return cachedRunners;
}

function normalizeOutput(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

function runIsolatedProcess(params: {
  command: string;
  args: string[];
  cwd: string;
  stdin: string;
  timeoutMs: number;
}): Promise<{ stdout: string; stderr: string; exitCode: number | null; timedOut: boolean; elapsedMs: number }> {
  return new Promise((resolve) => {
    const start = Date.now();
    let stdout = '';
    let stderr = '';
    let stdoutTruncated = false;
    let stderrTruncated = false;
    let timedOut = false;
    let settled = false;

    const child = spawn(params.command, params.args, {
      cwd: params.cwd,
      shell: false,
      env: {
        PATH: '/usr/local/bin:/usr/bin:/bin',
        HOME: params.cwd,
        TMPDIR: params.cwd,
        NODE_NO_WARNINGS: '1',
      },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, params.timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdout.length >= MAX_OUTPUT_BYTES) {
        stdoutTruncated = true;
        return;
      }
      stdout += chunk.toString('utf8').slice(0, MAX_OUTPUT_BYTES - stdout.length);
    });

    child.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length >= MAX_OUTPUT_BYTES) {
        stderrTruncated = true;
        return;
      }
      stderr += chunk.toString('utf8').slice(0, MAX_OUTPUT_BYTES - stderr.length);
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: stderr || err.message,
        exitCode: 1,
        timedOut,
        elapsedMs: Date.now() - start,
      });
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (stdoutTruncated) stdout += '\n[output truncated at 64KB]';
      if (stderrTruncated) stderr += '\n[stderr truncated at 64KB]';
      resolve({
        stdout,
        stderr,
        exitCode: code,
        timedOut,
        elapsedMs: Date.now() - start,
      });
    });

    try {
      child.stdin.write(params.stdin);
      child.stdin.end();
    } catch {
      // Process may have exited early on compile/runtime error
    }
  });
}

function safeJoin(baseDir: string, fileName: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolved = path.resolve(resolvedBase, fileName);
  if (!resolved.startsWith(resolvedBase + path.sep)) {
    throw new Error('Invalid sandbox file path.');
  }
  return resolved;
}

export async function executeInSandbox(params: {
  language: 'python' | 'javascript' | 'cpp' | 'java';
  code: string;
  stdin?: string;
  testCases?: TestCaseInput[];
  timeoutMs?: number;
  memoryMb?: number;
}) {
  const runners = detectRunners();
  if (!runners[params.language]) {
    return {
      status: 'unsupported' as const,
      language: params.language,
      stdout: '',
      stderr: '',
      executionTimeMs: 0,
      message: `${params.language.toUpperCase()} compiler/runtime is not available on this host. Switch to Python, JavaScript, or C++ to execute directly.`,
      results: [],
      allPassed: false,
    };
  }

  const timeoutMs = Math.max(500, Math.min(10000, Math.round(params.timeoutMs ?? 3000)));
  const memoryMb = Math.max(64, Math.min(512, Math.round(params.memoryMb ?? 128)));
  const sandboxDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsa-mentor-run-'));

  try {
    let command = '';
    let baseArgs: string[] = [];

    if (params.language === 'javascript') {
      const filePath = safeJoin(sandboxDir, 'solution.cjs');
      await fs.writeFile(filePath, params.code, 'utf8');
      command = process.execPath;
      baseArgs = [`--max-old-space-size=${memoryMb}`, filePath];
    } else if (params.language === 'python') {
      const filePath = safeJoin(sandboxDir, 'solution.py');
      await fs.writeFile(filePath, params.code, 'utf8');
      command = 'python3';
      baseArgs = ['-I', '-B', filePath];
    } else if (params.language === 'cpp') {
      const srcPath = safeJoin(sandboxDir, 'solution.cpp');
      const binPath = safeJoin(sandboxDir, 'solution.out');
      await fs.writeFile(srcPath, params.code, 'utf8');
      const compile = await runIsolatedProcess({
        command: 'g++',
        args: ['-std=c++17', '-O2', srcPath, '-o', binPath],
        cwd: sandboxDir,
        stdin: '',
        timeoutMs: 8000,
      });
      if (compile.exitCode !== 0 || compile.timedOut) {
        return {
          status: 'compile_error' as const,
          language: params.language,
          stdout: compile.stdout,
          stderr: compile.timedOut ? 'Compilation timed out.' : compile.stderr || 'Compilation failed.',
          executionTimeMs: compile.elapsedMs,
          message: 'C++ compilation failed.',
          results: [],
          allPassed: false,
        };
      }
      command = binPath;
      baseArgs = [];
    } else {
      const srcPath = safeJoin(sandboxDir, 'Solution.java');
      await fs.writeFile(srcPath, params.code, 'utf8');
      const compile = await runIsolatedProcess({
        command: 'javac',
        args: [srcPath],
        cwd: sandboxDir,
        stdin: '',
        timeoutMs: 8000,
      });
      if (compile.exitCode !== 0 || compile.timedOut) {
        return {
          status: 'compile_error' as const,
          language: params.language,
          stdout: compile.stdout,
          stderr: compile.timedOut ? 'Compilation timed out.' : compile.stderr || 'Compilation failed.',
          executionTimeMs: compile.elapsedMs,
          message: 'Java compilation failed.',
          results: [],
          allPassed: false,
        };
      }
      command = 'java';
      baseArgs = [`-Xmx${memoryMb}m`, '-cp', sandboxDir, 'Solution'];
    }

    const cases = params.testCases ?? [];
    if (cases.length === 0) {
      const run = await runIsolatedProcess({
        command,
        args: baseArgs,
        cwd: sandboxDir,
        stdin: params.stdin ?? '',
        timeoutMs,
      });
      return {
        status: run.timedOut || run.exitCode !== 0 ? ('runtime_error' as const) : ('completed' as const),
        language: params.language,
        stdout: run.stdout,
        stderr: run.timedOut ? `Execution exceeded time limit (${timeoutMs} ms).` : run.stderr,
        executionTimeMs: run.elapsedMs,
        results: [],
        allPassed: !run.timedOut && run.exitCode === 0,
      };
    }

    const results = [];
    let totalTime = 0;
    let allPassed = true;

    for (const tc of cases.slice(0, 20)) {
      const run = await runIsolatedProcess({
        command,
        args: baseArgs,
        cwd: sandboxDir,
        stdin: tc.input,
        timeoutMs,
      });
      totalTime += run.elapsedMs;
      const actual = normalizeOutput(run.stdout);
      const expected = normalizeOutput(tc.expectedOutput);
      const passed = !run.timedOut && run.exitCode === 0 && actual === expected;
      if (!passed) allPassed = false;

      results.push({
        id: tc.id,
        name: tc.name,
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        actualOutput: actual,
        stderr: run.timedOut ? `Timed out after ${timeoutMs} ms` : run.stderr,
        passed,
        timedOut: run.timedOut,
        executionTimeMs: run.elapsedMs,
      });
    }

    return {
      status: 'completed' as const,
      language: params.language,
      stdout: results[0]?.actualOutput ?? '',
      stderr: results.map((r) => r.stderr).filter(Boolean).join('\n'),
      executionTimeMs: totalTime,
      results,
      allPassed,
    };
  } finally {
    await fs.rm(sandboxDir, { recursive: true, force: true }).catch(() => undefined);
  }
}
