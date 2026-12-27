/**
 * TOTALCARE production startup.
 *
 *   npm run build   (first — produces apps/api/dist and apps/web/.next)
 *   npm run start
 *
 * Starts the local database (when DATABASE_URL points at 127.0.0.1),
 * the compiled API and the Next.js production server, with prefixed logs
 * and clean shutdown.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const IS_WIN = process.platform === 'win32';

const C = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  db: '\x1b[36m',
  api: '\x1b[32m',
  web: '\x1b[35m',
  err: '\x1b[31m',
  ok: '\x1b[32m',
};

const DB_PORT = Number(process.env.DB_PORT || 5433);
const API_PORT = Number(process.env.PORT || 4400);
const WEB_PORT = Number(process.env.WEB_PORT || 3000);

const children = [];
let shuttingDown = false;

function log(name, color, line) {
  const text = String(line ?? '').replace(/\s+$/, '');
  if (!text) return;
  for (const part of text.split(/\r?\n/)) {
    process.stdout.write(`${color}[${name}]${C.reset} ${part}\n`);
  }
}

function tcpOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    const done = (v) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(v);
    };
    socket.setTimeout(1500);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

function httpOk(url) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 2500 }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.on('error', () => resolve(false));
  });
}

async function waitFor(label, check, timeout) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (shuttingDown) return false;
    if (await check()) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  log(label, C.err, `timed out after ${Math.round(timeout / 1000)}s`);
  return false;
}

function pipeOutput(name, color, child) {
  for (const [stream, isErr] of [
    [child.stdout, false],
    [child.stderr, true],
  ]) {
    if (!stream) continue;
    let buffer = '';
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) log(name, isErr ? C.err : color, line);
    });
  }
}

function killTree(child) {
  if (!child || child.exitCode !== null || child.killed) return;
  if (IS_WIN) spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else child.kill('SIGTERM');
}

async function shutdown(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  process.stdout.write(`\n${C.dim}Stopping TOTALCARE…${C.reset}\n`);
  for (const { child } of children) killTree(child);
  await new Promise((r) => setTimeout(r, 1500));
  process.exit(code);
}

process.on('SIGINT', () => void shutdown(0));
process.on('SIGTERM', () => void shutdown(0));

function start(name, color, cmd, args, cwd, env = {}) {
  const child = spawn(cmd, args, {
    cwd,
    env: { ...process.env, NODE_ENV: 'production', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  children.push({ name, child });
  pipeOutput(name, color, child);
  child.on('error', (err) => {
    log(name, C.err, `failed to start: ${err.message}`);
    void shutdown(1);
  });
  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    log(name, C.err, `exited (code=${code ?? 'null'}${signal ? ` signal=${signal}` : ''})`);
    void shutdown(1);
  });
  return child;
}

async function main() {
  const apiDist = path.join(ROOT, 'apps', 'api', 'dist', 'main.js');
  const webBuild = path.join(ROOT, 'apps', 'web', '.next');

  if (!fs.existsSync(apiDist)) {
    console.error(`${C.err}apps/api/dist is missing — run "npm run build" first.${C.reset}`);
    process.exit(1);
  }
  if (!fs.existsSync(webBuild)) {
    console.error(`${C.err}apps/web/.next is missing — run "npm run build" first.${C.reset}`);
    process.exit(1);
  }

  console.log(`\n${C.ok}TOTALCARE${C.reset} ${C.dim}starting production services…${C.reset}\n`);

  // Local dev database only when DATABASE_URL targets localhost.
  const dbUrl = process.env.DATABASE_URL || '';
  if (!dbUrl || dbUrl.includes('127.0.0.1') || dbUrl.includes('localhost')) {
    if (await tcpOpen(DB_PORT)) {
      console.log(`${C.db}[db]${C.reset} port ${DB_PORT} already in use — reusing it`);
    } else {
      start('db', C.db, process.execPath, ['scripts/db-server.mjs'], ROOT, { NODE_ENV: '' });
      if (!(await waitFor('db', () => tcpOpen(DB_PORT), 60_000))) {
        await shutdown(1);
        return;
      }
      log('db', C.ok, `ready → postgresql://127.0.0.1:${DB_PORT}/postgres`);
    }
  }

  start('api', C.api, process.execPath, ['dist/main.js'], path.join(ROOT, 'apps', 'api'), {
    NODE_ENV: 'production',
  });
  if (!(await waitFor('api', () => httpOk(`http://127.0.0.1:${API_PORT}/api/health`), 60_000))) {
    await shutdown(1);
    return;
  }
  log('api', C.ok, `ready → http://localhost:${API_PORT}/api`);

  const NEXT_BIN = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
  start('web', C.web, process.execPath, [NEXT_BIN, 'start'], path.join(ROOT, 'apps', 'web'), {
    NODE_ENV: 'production',
    PORT: String(WEB_PORT),
  });
  if (!(await waitFor('web', () => httpOk(`http://127.0.0.1:${WEB_PORT}`), 90_000))) {
    await shutdown(1);
    return;
  }
  log('web', C.ok, `ready → http://localhost:${WEB_PORT}`);

  console.log(`
${C.ok}✔ TOTALCARE is running in production mode${C.reset}
  ${C.web}Web${C.reset}   http://localhost:${WEB_PORT}
  ${C.api}API${C.reset}   http://localhost:${API_PORT}/api

  ${C.dim}Press Ctrl+C to stop everything.${C.reset}
`);
}

main().catch((err) => {
  console.error(`${C.err}Startup failed:${C.reset}`, err);
  void shutdown(1);
});
