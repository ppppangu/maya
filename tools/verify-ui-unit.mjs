#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(workspaceRoot, 'projects', 'claude-ui');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'ui-unit.json');
const command = process.platform === 'win32' ? 'cmd.exe' : 'pnpm';
const args = process.platform === 'win32'
  ? ['/d', '/s', '/c', 'pnpm exec vitest run --config vitest.config.ts']
  : ['exec', 'vitest', 'run', '--config', 'vitest.config.ts'];

const result = spawnSync(command, args, {
  cwd: packageRoot,
  stdio: 'inherit',
});

writeReport({
  schemaVersion: 1,
  ok: result.status === 0,
  command: 'cd projects/claude-ui && pnpm exec vitest run --config vitest.config.ts',
  error: result.error ? { message: result.error.message, code: result.error.code } : undefined,
  status: result.status,
  signal: result.signal,
});

process.exit(result.status ?? 1);

function writeReport(report) {
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}
