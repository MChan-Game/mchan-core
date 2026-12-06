#!/usr/bin/env node
// Comprobador del estándar MChan. Se ejecuta en la raíz de un juego (lo lanza su CI).
// Sale con código 1 si algo no cumple el estándar.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gameManifestSchema } from '../dist/contract/index.js';
import { LANGS } from '../dist/i18n/langs.js';
import { missingKeys } from '../dist/i18n/index.js';

const root = process.cwd();
const errors = [];
const warns = [];
const fail = (msg) => errors.push(msg);
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

// 1. game.json válido
if (!existsSync(join(root, 'game.json'))) fail('Falta game.json en la raíz');
else {
  const r = gameManifestSchema.safeParse(readJson('game.json'));
  if (!r.success) for (const i of r.error.issues) fail(`game.json → ${i.path.join('.') || '(raíz)'}: ${i.message}`);
  // Busca Rivales: obligatorio en los juegos de varios jugadores con servidor
  else if (r.data.server && r.data.players.max > 1 && !r.data.modes.includes('quick'))
    warns.push('game.json: los juegos multijugador deben ofrecer «Busca Rivales» (modo "quick", ver README del core)');
}

// 2. Usa @mchan/core
const pkg = existsSync(join(root, 'package.json')) ? readJson('package.json') : {};
// En monorepos (npm workspaces) basta con que lo use algún paquete del juego
const wsPkgs = ['client', 'server', 'packages/shared'].map((d) => join(d, 'package.json')).filter((p) => existsSync(join(root, p))).map(readJson);
const deps = Object.assign({}, ...[pkg, ...wsPkgs].flatMap((p) => [p.dependencies, p.devDependencies]));
if (!deps['@mchan/core']) fail('package.json no depende de @mchan/core');
else if (!/#v\d+\.\d+\.\d+$/.test(deps['@mchan/core']) && !String(deps['@mchan/core']).startsWith('file:'))
  warns.push('@mchan/core no fija una versión (usa github:MChan-Game/mchan-core#vX.Y.Z)');

// Ficheros de código del juego
const SRC = ['src', 'client/src'].map((d) => join(root, d)).filter((d) => existsSync(d));
if (SRC.length === 0) fail('No hay carpeta src/');
const files = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) {
      if (f !== 'node_modules' && f !== 'dist') walk(p);
    } else if (/\.(tsx?|jsx?|css|scss)$/.test(f) && !/\.test\./.test(f)) files.push(p);
  }
};
SRC.forEach(walk);
const code = files.map((f) => ({ f, text: readFileSync(f, 'utf8') }));

// 3. Usa el envoltorio común (pantallas de entrada, sala de espera y resultados del core)
const all = code.map((c) => c.text).join('\n');
if (!/@mchan\/core\/react/.test(all) && !/@mchan\/core/.test(all)) fail('El código no importa @mchan/core');
for (const comp of ['MchanProvider', 'GameShell', 'EntryScreen']) {
  if (!new RegExp(`<${comp}\\b`).test(all)) fail(`No se usa <${comp}> del core (pantallas comunes obligatorias)`);
}
if (!/@mchan\/core\/styles\.css/.test(all)) fail('No se importan los estilos comunes (@mchan/core/styles.css)');

// 4. Sin colores escritos a mano: solo variables de la marca
const COLOR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
// Arte del juego (dados, tapetes, ilustraciones): puede tener colores propios si el fichero lo declara
// con «mchan-art» al principio. La interfaz (botones, paneles, textos) nunca.
const art = code.filter((c) => c.text.slice(0, 400).includes('mchan-art'));
if (art.length) warns.push(`${art.length} fichero(s) de arte con colores propios: ${art.map((c) => relative(root, c.f)).join(', ')}`);
for (const { f, text } of code) {
  if (art.some((a) => a.f === f)) continue;
  text.split('\n').forEach((line, i) => {
    if (line.includes('mchan-allow-color')) return;
    // Ignora comentarios de línea y anclas de URL tipo "#session="
    const clean = line.replace(/\/\/.*$/, '').replace(/['"`]#[a-z-]+=/g, '');
    if (COLOR.test(clean)) fail(`${relative(root, f)}:${i + 1} color escrito a mano; usa var(--brand-*)`);
  });
}

// 5. Textos en los cuatro idiomas
const i18nDir = ['src/i18n', 'client/src/i18n'].map((d) => join(root, d)).find((d) => existsSync(d));
if (!i18nDir) fail('Falta src/i18n con es.json, en.json, de.json y pt.json');
else {
  const msgs = {};
  for (const l of LANGS) {
    const p = join(i18nDir, `${l}.json`);
    if (!existsSync(p)) fail(`Falta ${relative(root, p)}`);
    else msgs[l] = JSON.parse(readFileSync(p, 'utf8'));
  }
  for (const m of missingKeys(msgs)) fail(`Texto sin traducir: ${m.key} (${m.lang})`);
}

// 6. CLAUDE.md con las normas
if (!existsSync(join(root, 'CLAUDE.md'))) fail('Falta CLAUDE.md (cópialo de mchan-game-template)');

// 7. Ficha del proyecto (PROYECTO.md) importada desde CLAUDE.md
const ficha = join(root, 'PROYECTO.md');
if (!existsSync(ficha)) fail('Falta PROYECTO.md (ficha del proyecto: cópiala de mchan-game-template y rellénala)');
else {
  const txt = readFileSync(ficha, 'utf8');
  for (const sec of ['Qué es', 'Estado', 'Pendiente'])
    if (!new RegExp('^## +' + sec, 'm').test(txt)) fail(`PROYECTO.md sin la sección «## ${sec}»`);
  // La plantilla (id mi-juego) es la única que puede dejar el modelo sin rellenar
  const id = existsSync(join(root, 'game.json')) ? readJson('game.json').id : '';
  if (id !== 'mi-juego' && /\(Una o dos frases|<nombre>|<id>/.test(txt)) fail('PROYECTO.md sin rellenar (quedan textos del modelo)');
}
if (existsSync(join(root, 'CLAUDE.md')) && !readFileSync(join(root, 'CLAUDE.md'), 'utf8').includes('@PROYECTO.md'))
  fail('CLAUDE.md no importa la ficha: añade «@PROYECTO.md»');

for (const w of warns) console.warn(`⚠  ${w}`);
if (errors.length) {
  console.error(`\n✖ El juego no cumple el estándar MChan (${errors.length}):\n`);
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}
console.log('✔ Cumple el estándar MChan');
