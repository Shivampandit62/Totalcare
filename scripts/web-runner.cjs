const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const webDir = path.join(__dirname, '..', 'apps', 'web');
const logPath = path.join(webDir, 'web.log');
const out = fs.createWriteStream(logPath, { flags: 'a' });

const child = spawn(
  process.execPath,
  [path.join(__dirname, '..', 'node_modules', 'next', 'dist', 'bin', 'next'), 'dev', '-p', '3100'],
  { cwd: webDir, stdio: ['ignore', 'pipe', 'pipe'], env: process.env },
);

child.stdout.pipe(out);
child.stderr.pipe(out);
child.on('exit', (code) => out.write(`\n[web] exited ${code}\n`));
console.log('web pid', child.pid);
