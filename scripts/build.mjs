import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { publicPages } from '../web/public-pages.mjs';

const { outputFiles } = await build({
  entryPoints: ['web/app.js'],
  outdir: 'dist/client',
  bundle: true,
  write: false,
  minify: true,
  jsx: 'automatic',
  format: 'esm',
  define: { 'process.env.NODE_ENV': '"production"' },
});
const assets = {
  ...publicPages,
  '/': { type: 'text/html; charset=utf-8', body: await readFile('web/index.html', 'utf8') },
};
for (const file of outputFiles) {
  const css = file.path.endsWith('.css');
  assets[css ? '/style.css' : '/app.js'] = {
    type: (css ? 'text/css' : 'text/javascript') + '; charset=utf-8',
    body: file.text,
  };
}
await mkdir('dist/server', { recursive: true });
await writeFile('dist/server/assets.js', 'export const assets = ' + JSON.stringify(assets) + ';\n');
await copyFile('web/model.js', 'dist/server/model.js');
await copyFile('worker/index.js', 'dist/server/index.js');
await copyFile('worker/session.js', 'dist/server/session.js');
