/**
 * TOTALCARE one-command development startup.
 *
 *   npm run dev
 *
 * Starts, in order: local database → API (watch) → web (Next.js dev).
 * Waits for each service to accept connections, prefixes and colours every
 * log line, and tears the whole tree down cleanly on Ctrl+C / SIGTERM.
 */
import { spawn } from 'node:child_process';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const IS_WIN = process.platform === 'win32';

// Run the toolchains directly with node — spawning npm.cmd on Windows throws
// EINVAL (Node blocks .cmd execution without a shell).
const NEST_BIN = path.join(ROOT, 'node_modules', '@nestjs', 'cli', 'bin', 'nest.js');
const NEXT_BIN = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');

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

const services = [
  {
    name: 'db',
    color: C.db,
    port: DB_PORT,
    cmd: process.execPath,
    args: ['scripts/db-server.mjs'],
    cwd: ROOT,
    readyHint: 'database',
    timeout: 60_000,
  },
  {
    name: 'api',
    color: C.api,
    port: API_PORT,
    cmd: process.execPath,
    args: [NEST_BIN, 'start', '--watch'],
    cwd: path.join(ROOT, 'apps', 'api'),
    readyHint: `http://localhost:${API_PORT}/api`,
    probeUrl: `http://127.0.0.1:${API_PORT}/api/health`,
    timeout: 180_000,
  },
  {
    name: 'web',
    color: C.web,
    port: WEB_PORT,
    cmd: process.execPath,
    args: [NEXT_BIN, 'dev'],
    cwd: path.join(ROOT, 'apps', 'web'),
    readyHint: `http://localhost:${WEB_PORT}`,
    probeUrl: `http://127.0.0.1:${WEB_PORT}`,
    timeout: 180_000,
  },
];

const children = [];
let shuttingDown = false;

function log(name, color, line) {
  if (line === undefined) return;
  const text = String(line).replace(/\s+$/, '');
  if (!text) return;
  for (const part of text.split(/\r?\n/)) {
    process.stdout.write(`${color}[${name}]${C.reset} ${part}\n`);
  }
}

function tcpOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host });
    const done = (value) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(value);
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

async function waitFor(service) {
  const started = Date.now();
  while (Date.now() - started < service.timeout) {
    if (shuttingDown) return false;
    const up = service.probeUrl ? await httpOk(service.probeUrl) : await tcpOpen(service.port);
    if (up) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

function pipeOutput(service, child) {
  const attach = (stream, isError) => {
    let buffer = '';
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) log(service.name, service.color, line);
    });
    stream.on('end', () => {
      if (buffer) log(service.name, service.color, buffer);
    });
    if (isError) stream.on('error', () => undefined);
  };
  attach(child.stdout, false);
  attach(child.stderr, true);
}

function killTree(child) {
  if (!child || child.exitCode !== null || child.killed) return;
  if (IS_WIN) {
    spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    child.kill('SIGTERM');
  }
}

async function shutdown(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  process.stdout.write(`\n${C.dim}Stopping TOTALCARE services…${C.reset}\n`);
  for (const { child } of children) killTree(child);
  await new Promise((r) => setTimeout(r, 1500));
  process.exit(code);
}

process.on('SIGINT', () => void shutdown(0));
process.on('SIGTERM', () => void shutdown(0));

async function main() {
  console.log(`\n${C.ok}TOTALCARE${C.reset} ${C.dim}starting development services…${C.reset}\n`);

  for (const service of services) {
    if (await tcpOpen(service.port)) {
      console.log(
        `${service.color}[${service.name}]${C.reset} port ${service.port} already in use — reusing the running instance`,
      );
      continue;
    }

    console.log(
      `${service.color}[${service.name}]${C.reset} starting ${C.dim}${service.cmd} ${service.args.join(' ')}${C.reset}`,
    );
    const child = spawn(service.cmd, service.args, {
      cwd: service.cwd,
      env: { ...process.env, FORCE_COLOR: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    children.push({ service, child });
    pipeOutput(service, child);

    child.on('error', (err) => {
      log(service.name, C.err, `failed to start: ${err.message}`);
      void shutdown(1);
    });
    child.on('exit', (code, signal) => {
      if (shuttingDown) return;
      log(
        service.name,
        C.err,
        `exited (code=${code ?? 'null'}${signal ? ` signal=${signal}` : ''})`,
      );
      void shutdown(1);
    });

    const ready = await waitFor(service);
    if (!ready) {
      log(
        service.name,
        C.err,
        `did not become ready within ${Math.round(service.timeout / 1000)}s`,
      );
      await shutdown(1);
      return;
    }
    log(service.name, C.ok, `ready → ${service.readyHint}`);
  }

  console.log(`
${C.ok}✔ All services are running${C.reset}
  ${C.web}Web${C.reset}   http://localhost:${WEB_PORT}
  ${C.api}API${C.reset}   http://localhost:${API_PORT}/api
  ${C.db}DB${C.reset}    postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres

  ${C.dim}Admin login: admin@totalcare.io / Admin123!
  Press Ctrl+C to stop everything.${C.reset}
`);

  // Keep the process alive so Ctrl+C always reaches our shutdown handler,
  // even when every service was reused from a previous run.
  setInterval(() => {}, 1 << 30);
}

main().catch((err) => {
  console.error(`${C.err}Startup failed:${C.reset}`, err);
  void shutdown(1);
});
