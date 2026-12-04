// Genera src/brand/brands.generated.ts a partir de brands/<id>/brand.json y sus logos SVG.
// Así los logos viajan dentro del JS y no dependen de cómo empaquete cada juego los recursos.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'brands');
const svg = (id, file) => {
  const p = join(dir, id, file ?? '');
  if (!file || !existsSync(p)) return '';
  // Sin comentarios ni saltos para incrustarlo limpio
  return readFileSync(p, 'utf8').replace(/<!--[\s\S]*?-->/g, '').trim();
};

const brands = {};
for (const id of readdirSync(dir)) {
  const file = join(dir, id, 'brand.json');
  if (!existsSync(file)) continue;
  const b = JSON.parse(readFileSync(file, 'utf8'));
  if (b.id !== id) throw new Error(`brands/${id}/brand.json: el id debe ser "${id}"`);
  delete b._note;
  b.logoSvg = svg(id, b.logo);
  b.logoHorizontalSvg = svg(id, b.logoHorizontal) || b.logoSvg;
  brands[id] = b;
}

writeFileSync(
  join(root, 'src/brand/brands.generated.ts'),
  `// Generado por scripts/build-brands.mjs. No editar a mano: cambia brands/<id>/brand.json\nimport type { Brand } from './types.js';\n\nexport const BRAND_DATA: Record<string, Brand> = ${JSON.stringify(brands, null, 2)};\n`,
);
console.log(`Marcas: ${Object.keys(brands).join(', ')}`);
