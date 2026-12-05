// 素粒子物理と宇宙物理: chapter.yaml / unit.yaml / source.md / SVG を書き出す（簿記3級の scripts/boki/text/lib.mjs と同じ方式）
import fs from 'node:fs';
import path from 'node:path';
export const ROOT = 'content/22-particle-cosmo';
fs.mkdirSync(ROOT, { recursive: true });
fs.writeFileSync(`${ROOT}/subject.yaml`, 'id: particle-cosmo\ntitle: 素粒子物理と宇宙物理\ngroup: 理系学問\norder: 22\n');
let chap = null, uorder = 0;
export function chapter(code, title, order) {
  chap = path.join(ROOT, code); uorder = 0;
  fs.mkdirSync(chap, { recursive: true });
  fs.writeFileSync(path.join(chap, 'chapter.yaml'), `id: ${code.toLowerCase()}\ntitle: ${title}\norder: ${order}\n`);
}
/** figs: { 'name.svg': svgString } — Markdown から ![説明](name.svg) で参照する */
export function unit(code, title, summary, md, figs = {}) {
  const dir = path.join(chap, code); uorder++;
  fs.mkdirSync(dir, { recursive: true });
  const uy = path.join(dir, 'unit.yaml');
  let extra = '';
  if (fs.existsSync(uy)) { const old = fs.readFileSync(uy, 'utf8'); const i = old.indexOf('\nvideo:'); if (i >= 0) extra = old.slice(i + 1); }
  fs.writeFileSync(uy, `id: particle-cosmo-${code.toLowerCase()}\ncode: ${code}\ntitle: ${title}\norder: ${uorder}\nsummary: ${summary}\n${extra}`);
  for (const [n, s] of Object.entries(figs)) fs.writeFileSync(path.join(dir, n), s);
  for (const m of md.matchAll(/\]\(([^)]+\.svg)\)/g)) if (!figs[m[1]]) throw new Error(`${code}: missing fig ${m[1]}`);
  fs.writeFileSync(path.join(dir, 'source.md'), `# ${title}\n\n${md.trim()}\n`);
}

// ---- 章末クイズ（各章 3〜5問）と復習クイズ ----
import YAML from 'yaml';
const REVIEW = [];
/** 章末の練習問題: [{q, a:[...], r?, show?, explain?}] */
export function quiz(code, questions) {
  if (questions.length < 3 || questions.length > 5) throw new Error(`${code}: quiz must have 3-5 questions (${questions.length})`);
  fs.writeFileSync(path.join(ROOT, code, 'quiz.yaml'), YAML.stringify({ questions }, { lineWidth: 0 }));
}
/** 復習クイズ: [{u:'CL01-01', p:50, q, a:[...]}] */
export function review(list) { REVIEW.push(...list); }
export function finish() {
  fs.writeFileSync(path.join(ROOT, 'review.yaml'), YAML.stringify({ questions: REVIEW }, { lineWidth: 0, defaultStringType: 'PLAIN' }));
  console.log(`particle-cosmo: review ${REVIEW.length} questions`);
}
