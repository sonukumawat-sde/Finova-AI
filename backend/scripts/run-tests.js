import { spawn } from 'child_process';
import { createRequire } from 'module';

// Fix Vitest 1.x Windows issue when launched from a lowercase drive letter (e.g. e:\ vs E:\)
const normalizedCwd = process.cwd().replace(/^[a-z]:/, (match) => match.toUpperCase());
const require = createRequire(import.meta.url);
const vitestBin = require.resolve('vitest/vitest.mjs');
const args = process.argv.slice(2);

const child = spawn(process.execPath, [vitestBin, ...args], {
  cwd: normalizedCwd,
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code) => {
  process.exit(code ?? 1);
});
