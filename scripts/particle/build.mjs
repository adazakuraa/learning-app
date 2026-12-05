// 素粒子物理と宇宙物理の教材を一括生成: node scripts/particle/build.mjs
import fs from 'node:fs';
import { finish } from './lib.mjs';
const dir = new URL('./text/', import.meta.url);
for (const f of fs.readdirSync(dir).filter((f) => /^ch\d+\.mjs$/.test(f)).sort()) await import(new URL(f, dir));
finish();
