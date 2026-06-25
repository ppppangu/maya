import { spawnSync } from 'node:child_process';

runDiffCheck(['diff', '--exit-code'], 'working tree diff');
runDiffCheck(['diff', '--cached', '--exit-code'], 'staged diff');
runCleanOutputCheck(['ls-files', '--others', '--exclude-standard'], 'untracked files');

function runDiffCheck(args, label) {
  const result = spawnSync('git', args, {
    encoding: 'utf8',
    windowsHide: true,
  });

  if (result.status === 0) return;

  process.stderr.write(`${label} is not clean.\n`);
  if (result.stdout) process.stderr.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  process.exit(result.status ?? 1);
}

function runCleanOutputCheck(args, label) {
  const result = spawnSync('git', args, {
    encoding: 'utf8',
    windowsHide: true,
  });

  if (result.status !== 0) {
    process.stderr.write(`Unable to check ${label}.\n`);
    if (result.stdout) process.stderr.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    process.exit(result.status ?? 1);
  }

  if (!result.stdout.trim()) return;

  process.stderr.write(`${label} are not clean.\n`);
  process.stderr.write(result.stdout);
  process.exit(1);
}
