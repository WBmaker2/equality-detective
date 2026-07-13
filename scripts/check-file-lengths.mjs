import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const extensions = new Set(['.html', '.css', '.js', '.mjs']);
const roots = ['index.html', 'playwright.config.mjs', 'scripts', 'src', 'tests'];
const files = [];

async function collect(entry) {
  try {
    const children = await readdir(entry, { withFileTypes: true });
    for (const child of children) {
      await collect(path.join(entry, child.name));
    }
  } catch (error) {
    if (error.code !== 'ENOTDIR') throw error;
    if (extensions.has(path.extname(entry))) files.push(entry);
  }
}

for (const root of roots) await collect(root);

let tooLong = false;
for (const file of files.sort()) {
  const lineCount = (await readFile(file, 'utf8')).split(/\r?\n/).length;
  console.log(`${String(lineCount).padStart(4)} ${file}`);
  if (lineCount >= 500) tooLong = true;
}

if (tooLong) {
  console.error('500줄 이상인 코드 파일이 있습니다. 기능별로 분리하세요.');
  process.exitCode = 1;
}
