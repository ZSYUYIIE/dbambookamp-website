import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';

const assets = {};
for (const [file, route, type] of [
  ['index.html', '/', 'text/html; charset=utf-8'],
  ['style.css', '/style.css', 'text/css; charset=utf-8'],
  ['app.js', '/app.js', 'text/javascript; charset=utf-8'],
  ['model.js', '/model.js', 'text/javascript; charset=utf-8'],
  ['templates.js', '/templates.js', 'text/javascript; charset=utf-8'],
  ['demo.js', '/demo.js', 'text/javascript; charset=utf-8'],
]) assets[route] = { type, body: await readFile('web/' + file, 'utf8') };

await mkdir('dist/server', { recursive: true });
await writeFile('dist/server/assets.js', 'export const assets = ' + JSON.stringify(assets) + ';\n');
await copyFile('web/model.js', 'dist/server/model.js');
await copyFile('worker/index.js', 'dist/server/index.js');
await copyFile('worker/decisions.js', 'dist/server/decisions.js');
