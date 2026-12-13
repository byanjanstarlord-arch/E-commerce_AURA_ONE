import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const windows = process.platform === 'win32';
const candidates = [path.join(root, '.venv', windows ? 'Scripts/python.exe' : 'bin/python'), path.join(root, '.runtime/python/python.exe')];
const python = process.env.PYTHON || candidates.find(existsSync) || (windows ? 'py' : 'python3');
const pythonArgs = python === 'py' ? ['-3'] : [];
const next = path.join(root, 'frontend/node_modules/next/dist/bin/next');
if (!existsSync(next)) { console.error('Install frontend dependencies first: npm --prefix frontend ci'); process.exit(1); }
mkdirSync(path.join(root, '.artifacts'), { recursive: true });
const children = [
  spawn(python, [...pythonArgs, '-u', path.join(root, 'backend/manage.py'), 'runserver', '127.0.0.1:8000', '--noreload'], { cwd: root, stdio: 'inherit', windowsHide: true }),
  spawn(process.execPath, [next, 'dev', '--hostname', '127.0.0.1'], { cwd: path.join(root, 'frontend'), stdio: 'inherit', windowsHide: true }),
];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.pid) continue;
    if (windows) spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
    else child.kill('SIGTERM');
  }
  process.exitCode = code;
}
for (const child of children) {
  child.on('error', error => { console.error(error.message); stop(1); });
  child.on('exit', code => stop(code || 0));
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
console.log('AURA ONE: http://127.0.0.1:3000. Press Ctrl+C to stop both services.');
