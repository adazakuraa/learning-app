// 図の品質チェック: 全SVGを描画し、(1)文字どうしの重なり (2)文字と線(path)の交差 (3)図の外へのはみ出し を検出する。
// 使い方: node scripts/color/check-figs.mjs [出力PNGフォルダ] [PCxx ...]   ※ playwright が必要
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('/opt/node-tools/');
const { chromium } = require('playwright');
const root = 'content/22-particle-cosmo';
const [outDir, ...only] = process.argv.slice(2);
const files = [];
for (const c of fs.readdirSync(root).filter((d) => /^PC\d+$/.test(d) && (!only.length || only.includes(d))).sort())
  for (const u of fs.readdirSync(path.join(root, c)).filter((d) => d.startsWith('PC')).sort())
    for (const f of fs.readdirSync(path.join(root, c, u)).filter((f) => f.endsWith('.svg'))) files.push(path.join(root, c, u, f));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 760, height: 600 } });
let bad = 0;
const sheets = [];
for (const f of files) {
  await p.setContent('<body style="margin:0;background:#fff">' + fs.readFileSync(f, 'utf8') + '</body>');
  const r = await p.evaluate(() => {
    const svg = document.querySelector('svg'), vb = svg.viewBox.baseVal, out = [];
    const texts = [...svg.querySelectorAll('text')].map((t) => ({ t, r: t.getBBox(), s: t.textContent }));
    const inter = (a, c, m = 1) => a.x + m < c.x + c.width && c.x + m < a.x + a.width && a.y + m < c.y + c.height && c.y + m < a.y + a.height;
    for (const { t, r, s } of texts) { // はみ出し
      const m = t.getCTM(), pts = [[r.x, r.y], [r.x + r.width, r.y + r.height]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
      if (pts[0][0] < -1 || pts[1][0] > vb.width + 1 || pts[0][1] < -1 || pts[1][1] > vb.height + 1) out.push(`はみ出し: 「${s}」`);
    }
    const tb = texts.map(({ t, r, s }) => { const m = t.getCTM(), p0 = [m.a * r.x + m.c * r.y + m.e, m.b * r.x + m.d * r.y + m.f]; const rot = Math.abs(m.b) > 0.5; return { s, box: rot ? { x: p0[0] - r.height, y: p0[1] - r.width, width: r.height, height: r.width } : { x: p0[0], y: p0[1], width: r.width * m.a, height: r.height * m.d } }; });
    for (let i = 0; i < tb.length; i++) for (let j = i + 1; j < tb.length; j++) if (inter(tb[i].box, tb[j].box, 2)) out.push(`文字が重なる: 「${tb[i].s}」×「${tb[j].s}」`);
    // 文字と線（fill=none の path）の交差
    for (const pa of svg.querySelectorAll('path')) {
      if (pa.getAttribute('fill') !== 'none' || !pa.getAttribute('stroke')) continue;
      const L = pa.getTotalLength(), m = pa.getCTM();
      if (!(L > 0)) continue;
      const hit = new Set();
      for (let k = 0; k <= L; k += 2) { const pt = pa.getPointAtLength(k), x = m.a * pt.x + m.c * pt.y + m.e, y = m.b * pt.x + m.d * pt.y + m.f; for (const q of tb) if (x > q.box.x + 1 && x < q.box.x + q.box.width - 1 && y > q.box.y + 3 && y < q.box.y + q.box.height - 3) hit.add(q.s); }
      for (const s of hit) out.push(`線と文字が交差: 「${s}」`);
    }
    return out;
  });
  if (r.length) { bad++; console.log(f + '\n  ' + [...new Set(r)].join('\n  ')); }
  if (outDir) { fs.mkdirSync(outDir, { recursive: true }); sheets.push(f); }
}
console.log(`${files.length} figures, ${bad} with problems`);
if (outDir) { // 目視用のコンタクトシート（8枚ずつ）
  for (let i = 0; i < sheets.length; i += 6) {
    await p.setContent('<body style="margin:6px;background:#fff">' + sheets.slice(i, i + 6).map((f) => `<div style="font:11px sans-serif;color:#888">${f.split('/').slice(-2).join('/')}</div>` + fs.readFileSync(f, 'utf8')).join('') + '</body>');
    await p.screenshot({ path: path.join(outDir, `sheet-${String(i / 6 + 1).padStart(2, '0')}.png`), fullPage: true });
  }
}
await b.close();
