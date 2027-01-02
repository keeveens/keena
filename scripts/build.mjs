// Copies the static site into ./dist (what Vercel serves). No dependencies.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';

const out = 'dist';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const f of ['index.html', 'style.css', 'script.js', 'notes.js', 'assets.js', 'bouquet.js']) cpSync(f, `${out}/${f}`);
for (const d of ['img', 'audio']) if (existsSync(d)) cpSync(d, `${out}/${d}`, { recursive: true });
console.log(`built -> ${out}/`);
