import { spawn, type ChildProcess } from 'node:child_process';
import { mkdir, rm, stat } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export interface LocalA11yApp {
  baseUrl: string;
  backendUrl: string;
  stop: () => Promise<void>;
}

interface TrackedChild extends ChildProcess {
  recentOutput?: string;
  spawnError?: Error;
}

export async function startLocalA11yApp(): Promise<LocalA11yApp> {
  const runId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const backendPort = await findAvailablePort(9100);
  const webPort = await findAvailablePort(5300);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const baseUrl = `http://127.0.0.1:${webPort}`;
  const tempStorePath = path.join(workspaceRoot, '.tmp', `a11y-keyboard-store-${runId}.json`);
  const backendDistPath = path.join(workspaceRoot, 'projects', 'claude-webbackend', 'dist', 'server.js');
  const children: TrackedChild[] = [];
  const stop = async () => {
    for (const child of [...children].reverse()) {
      await killProcessTree(child);
    }
    await rm(tempStorePath, { force: true });
  };

  try {
    await stat(backendDistPath).catch(() => {
      throw new Error(`Backend build is missing at ${backendDistPath}. Run pnpm build:backend before the a11y verifier.`);
    });
    await mkdir(path.dirname(tempStorePath), { recursive: true });

    const backend = trackChild(spawn(process.execPath, ['--enable-source-maps', backendDistPath], {
      cwd: workspaceRoot,
      env: {
        ...process.env,
        PORT: String(backendPort),
        ASSISTANT_PROVIDER_MODE: 'mock',
        ASSISTANT_MOCK_STREAM_SCENARIO: 'simple',
        ASSISTANT_STORE_PATH: tempStorePath,
        SILICONFLOW_API_KEY: '',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    }));
    children.push(backend);
    await waitForHttp(`${backendUrl}/health`, 20_000, backend);

    const web = trackChild(spawnPnpm(['--filter', '@maya/assistant-web', 'exec', 'vite', '--force', '--host', '127.0.0.1', '--port', String(webPort), '--strictPort'], {
      VITE_ASSISTANT_API_BASE: backendUrl,
      VITE_CLAUDE_ORGANIZATION_ID: process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000',
    }));
    children.push(web);
    await waitForHttp(`${baseUrl}/new`, 30_000, web);

    return {
      baseUrl,
      backendUrl,
      stop,
    };
  } catch (error) {
    await stop();
    throw error;
  }
}

function spawnPnpm(args: string[], env: NodeJS.ProcessEnv) {
  if (process.platform === 'win32') {
    return spawn(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', 'pnpm', ...args], {
      cwd: workspaceRoot,
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
  }

  return spawn('pnpm', args, {
    cwd: workspaceRoot,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function trackChild(child: ChildProcess): TrackedChild {
  const tracked = child as TrackedChild;
  tracked.recentOutput = '';
  const rememberOutput = (chunk: Buffer | string) => {
    tracked.recentOutput = `${tracked.recentOutput}${String(chunk)}`.slice(-4000);
  };
  tracked.stdout?.on('data', rememberOutput);
  tracked.stderr?.on('data', rememberOutput);
  tracked.on('error', (error) => {
    tracked.spawnError = error;
  });
  return tracked;
}

async function waitForHttp(url: string, timeoutMs: number, child: TrackedChild) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (child.spawnError) throw child.spawnError;
    if (child.exitCode !== null || child.signalCode) {
      throw new Error(`Process exited while waiting for ${url}; exitCode=${child.exitCode}; signal=${child.signalCode ?? 'none'}; output=${child.recentOutput ?? 'none'}`);
    }

    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      await sleep(150);
    }
  }

  throw new Error(`Timed out waiting for ${url}; output=${child.recentOutput ?? 'none'}`);
}

async function killProcessTree(child: TrackedChild) {
  if (!child.pid) return;
  if (child.exitCode !== null || child.signalCode) return;

  if (process.platform === 'win32') {
    await new Promise<void>((resolve) => {
      const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
      const timeout = setTimeout(resolve, 5000);
      killer.on('error', () => {
        clearTimeout(timeout);
        resolve();
      });
      killer.on('close', () => {
        clearTimeout(timeout);
        resolve();
      });
    });
    return;
  }

  child.kill('SIGTERM');
  await new Promise<void>((resolve) => {
    const timeout = setTimeout(resolve, 5000);
    child.once('close', () => {
      clearTimeout(timeout);
      resolve();
    });
  });
}

async function findAvailablePort(startPort: number) {
  for (let port = startPort; port < startPort + 300; port += 1) {
    if (await isPortAvailable(port)) return port;
  }

  throw new Error(`No available local port found from ${startPort}`);
}

function isPortAvailable(port: number) {
  return new Promise<boolean>((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => {
      server.close(() => resolve(true));
    });
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
