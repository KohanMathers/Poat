import { spawn } from 'node:child_process';

const run = (script) => spawn('npm', ['run', '--silent', script], { stdio: 'inherit', shell: process.platform === 'win32' });
const children = [run('dev:server'), run('dev:client')];

const stop = () => {
  for (const child of children) child.kill();
  process.exit();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
for (const child of children) child.on('exit', stop);
