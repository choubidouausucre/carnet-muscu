/* Fabrique l'appli à partir de src/.
   npm run build       : écrit index.html et met à jour CACHE dans sw.js, avec un nouveau numéro de version.
   npm run test-build  : écrit une copie complète dans dist/, sans toucher à la version en ligne. */
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('.', import.meta.url));
const test = process.argv.includes('--test');
const out = test ? `${root}dist/` : root;

/* Heure UTC, AAAAMMJJhhmmss : l'appli compare ce numéro à celui en ligne pour savoir si elle est à jour. */
const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);

/* es2020 : même niveau que la version d'origine, pour ne pas exclure un iPhone plus ancien. */
const bundle = async (entry, options) => {
  const result = await build({
    absWorkingDir: root,
    entryPoints: [entry],
    bundle: true,
    minify: true,
    charset: 'utf8',
    target: 'es2020',
    write: false,
    ...options,
  });
  return result.outputFiles[0].text.trim();
};

const css = await bundle('src/style.css', { external: ['*.woff2'] });
const js = await bundle('src/js/main.js', { format: 'iife', define: { __VERSION__: JSON.stringify(`v${stamp}`) } });
if (/<\/(script|style)/i.test(js + css)) throw new Error('Balise fermante dans le code : la page serait coupée');

const replaceOnce = (text, search, value) => {
  if (text.split(search).length !== 2) throw new Error(`Repère introuvable ou en double : ${search}`);
  return text.replace(search, () => value);
};

let html = readFileSync(`${root}src/index.html`, 'utf8');
html = replaceOnce(html, '/* STYLE */', css);
html = replaceOnce(html, '/* SCRIPT */', js);

const sw = readFileSync(`${root}sw.js`, 'utf8');
const cache = sw.match(/const CACHE = '[^']*';/);
if (!cache) throw new Error('CACHE introuvable dans sw.js');

if (test) {
  mkdirSync(out, { recursive: true });
  for (const f of ['archivo.woff2', 'manifest.webmanifest', 'classique.html', 'icons']) {
    cpSync(root + f, out + f, { recursive: true });
  }
}
writeFileSync(`${out}index.html`, html);
writeFileSync(`${out}sw.js`, sw.replace(cache[0], `const CACHE = 'carnet-${stamp}';`));
console.log(`Version ${stamp} écrite dans ${test ? 'dist/' : 'index.html et sw.js'} (${Math.round(html.length / 1024)} Ko)`);
