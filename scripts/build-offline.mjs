import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { build } from 'vite';

const destination = resolve(process.argv[2] || 'dist/last-call.html');
const result = await build({
  configFile: false,
  base: './',
  build: {
    write: false,
    copyPublicDir: false,
    assetsInlineLimit: 100_000,
    chunkSizeWarningLimit: 750,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const script = result.output.find(file => file.type === 'chunk' && file.isEntry);
const style = result.output.find(file => file.fileName.endsWith('.css'));
const art = await Promise.all((await readdir('public/art')).filter(name => name.endsWith('.webp')).map(async name => {
  const bytes = await readFile('public/art/' + name);
  return [name, 'data:image/webp;base64,' + bytes.toString('base64')];
}));
const licenses = await Promise.all(['three', '@fontsource/barlow-condensed', '@fontsource/ibm-plex-mono'].map(async name => {
  const license = await readFile(`node_modules/${name}/LICENSE`, 'utf8');
  return `${name}\n${license}`;
}));
const html = await readFile('index.html', 'utf8');
const entry = '<script type="module" src="/src/main.js"></script>';
if (!html.includes(entry) || !script || !style) {
  throw new Error('Could not find the application entry and stylesheet.');
}
const js = script.code.replace(/<\/script/gi, '<\\/script');
const css = String(style.source).replace(/<\/style/gi, '<\\/style');
const notices = licenses.join('\n\n').replaceAll('-->', '-- >');
const standalone = html
  .replace('</head>', () => `<style>${css}</style>\n  </head>`)
  .replace(entry, () => `<!-- Third-party notices\n${notices}\n-->\n    <script type="module">globalThis.lastCallOfflineArt=${JSON.stringify(Object.fromEntries(art))};\n${js}</script>`);
await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, standalone);
console.log('Offline game: ' + destination);
