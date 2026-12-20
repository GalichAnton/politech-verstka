import { copyFile, cp, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { compile } from 'sass';
import { build } from 'vite';

const source = resolve('src/pages/matryoshka');
const standalone = resolve(source, 'standalone');
const destination = resolve('dist/matryoshka');

// Обычные скрипты работают и через file:// после распаковки архива.
// React собирается отдельно, чтобы код самой игры оставался читаемым.
const globals = {
  react: 'GameRuntime.React',
  'react-dom/client': 'GameRuntime.client',
  'react/jsx-runtime': 'GameRuntime.jsx',
};

async function buildScript(entry, filename, runtime) {
  await build({
    configFile: false,
    publicDir: false,
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      outDir: resolve(destination, 'js'),
      emptyOutDir: false,
      minify: runtime,
      license: runtime ? { fileName: 'licenses.txt' } : false,
      lib: {
        entry: resolve(standalone, entry),
        formats: ['iife'],
        name: runtime ? 'GameRuntime' : 'Matryoshka',
        fileName: () => filename,
      },
      rolldownOptions: runtime ? {} : { external: Object.keys(globals), output: { globals } },
    },
  });
}

await buildScript('runtime.ts', 'runtime.js', true);
await buildScript('main.tsx', 'game.js', false);

for (const item of ['index.htm', 'images', 'pages']) {
  await cp(resolve(standalone, item), resolve(destination, item), { recursive: true });
}

// В архиве остаются все исходники для повторной компиляции scss/game.scss.
const scss = resolve(destination, 'scss');
await mkdir(scss, { recursive: true });
await mkdir(resolve(destination, 'css'), { recursive: true });
for (const name of ['selection', 'matryoshka', 'shell']) {
  await copyFile(resolve(source, 'ui', name + '.css'), resolve(scss, '_' + name + '.scss'));
}
await copyFile(resolve(standalone, 'game.scss'), resolve(scss, 'game.scss'));
const { css } = compile(resolve(scss, 'game.scss'));
await writeFile(resolve(destination, 'css/game.css'), css);
