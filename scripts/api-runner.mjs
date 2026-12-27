import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiDir = path.join(__dirname, '..', 'apps', 'api');
const logPath = path.join(apiDir, 'api.log');
fs.writeFileSync(logPath, `[${new Date().toISOString()}] starting api\n`);

const child = spawn(process.execPath, ['dist/main.js'], {
  cwd: apiDir,
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: false,
});

const log = fs.createWriteStream(logPath, { flags: 'a' });
child.stdout.pipe(log);
child.stderr.pipe(log);
child.on('exit', (code) => {
  log.write(`[${new Date().toISOString()}] exited code=${code}\n`);
});

process.on('SIGTERM', () => child.kill());
setInterval(() => {}, 1 << 30);
