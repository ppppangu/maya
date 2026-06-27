#!/usr/bin/env node

import { spawn } from 'node:child_process';
import { gateSequences } from './gate-commands.mjs';

const sequenceName = process.argv[2];
const commands = gateSequences[sequenceName];

if (!commands) {
  const available = Object.keys(gateSequences).sort().join(', ');
  throw new Error(`Unknown gate sequence "${sequenceName ?? ''}". Available: ${available}`);
}

for (const command of commands) {
  console.log(`\n$ ${command}`);
  await run(command);
}

function run(command) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, {
      cwd: process.cwd(),
      env: process.env,
      shell: true,
      stdio: 'inherit',
      windowsHide: true,
    });

    child.on('error', reject);
    child.on('exit', (code, signal) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(signal ? `${command} exited with signal ${signal}` : `${command} exited with code ${code}`));
    });
  });
}
