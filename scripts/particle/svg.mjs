// 素粒子物理と宇宙物理用のSVG部品（簿記3級の svg.mjs の上に作る。明るい背景のカード）
import { K, text as text0, wrap, block, arrow, free, lines } from '../boki/svg.mjs';
export { K, wrap, block, arrow, free, lines };
/** 文字。 ^{...} の部分は上付き、_{...} は下付きにする（上付き文字の字形がフォントによって崩れるのを避ける） */
export function text(x, y, s, o = {}) {
  const str = String(s);
  if (!/[\^_]\{/.test(str)) return text0(x, y, str, o);
  const size = o.size ?? 18;
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const inner = str.split(/([\^_]\{[^}]*\})/).filter(Boolean).map((t) => {
    const m = t.match(/^([\^_])\{([^}]*)\}$/);
    return m ? `<tspan dy="${m[1] === '^' ? -size * 0.4 : size * 0.25}" font-size="${size * 0.72}">${esc(m[2])}</tspan><tspan dy="${m[1] === '^' ? size * 0.4 : -size * 0.25}"></tspan>` : esc(t);
  }).join('');
  return text0(x, y, '', o).replace('></text>', `>${inner}</text>`);
}
Object.assign(K, { q: '#2f6fc4', lep: '#2f8f55', gauge: '#d07a1e', higgs: '#7d4fc0', red: '#c94b50', teal: '#1f8a8a', sun: '#c98a00', dark: '#4b5563' });
const col = (c) => K[c] ?? c;

/** 丸い粒子（中に短いラベル） */
export const ball = (cx, cy, r, label, c = 'q', o = {}) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col(c)}" fill-opacity="${o.op ?? 0.16}" stroke="${col(c)}" stroke-width="2.4"/>` +
  (label ? text(cx, cy + (o.size ?? 18) / 3, label, { size: o.size ?? 18, anchor: 'middle', weight: 'bold', color: o.tc ?? c }) : '');
/** 線（点線にもできる） */
export const line = (x1, y1, x2, y2, c = 'gray', o = {}) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${col(c)}" stroke-width="${o.w ?? 2.4}" fill="none"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
export const rect = (x, y, w, h, c = 'gray', o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 6}" fill="${o.fill ?? col(c)}" fill-opacity="${o.op ?? 0.12}" stroke="${col(c)}" stroke-width="${o.w ?? 2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
/** 波線（ボソンの線） */
export function wavy(x1, y1, x2, y2, c = 'gauge', o = {}) {
  const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(L / (o.wl ?? 22))), amp = o.amp ?? 6, a = Math.atan2(y2 - y1, x2 - x1);
  let d = `M${x1} ${y1}`;
  for (let i = 0; i < n * 8; i++) { const t = (i + 1) / (n * 8), s = Math.sin(t * n * 2 * Math.PI) * amp * Math.min(1, t * 8, (1 - t) * 8); d += ` L${x1 + (x2 - x1) * t - Math.sin(a) * s} ${y1 + (y2 - y1) * t + Math.cos(a) * s}`; }
  return `<path d="${d}" stroke="${col(c)}" stroke-width="2.4" fill="none"/>`;
}
/** 矢印つきの粒子の線（向きを中央の三角で示す） */
export function fline(x1, y1, x2, y2, c = 'ink', o = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, s = 8, d = o.rev ? -1 : 1;
  const p = (ang, r) => `${mx + d * r * Math.cos(a + ang)},${my + d * r * Math.sin(a + ang)}`;
  return line(x1, y1, x2, y2, c, o) + `<path d="M${p(0, s)} L${p(2.5, s)} L${p(-2.5, s)} Z" fill="${col(c)}"/>`;
}
/** 簡単なグラフの枠。plot 領域 [x0,y0,x1,y1]（SVG座標）。ticksX/ticksY: [[値の位置(SVG座標), ラベル], ...] */
export function axes(x0, y0, x1, y1, o = {}) {
  let b = `<path d="M${x0} ${y1} V${y0} M${x0} ${y1} H${x1}" stroke="${K.ink}" stroke-width="2" fill="none"/>`;
  for (const [x, l] of o.ticksX ?? []) b += line(x, y1, x, y1 + 6, 'ink', { w: 1.6 }) + text(x, y1 + 24, l, { size: 14, anchor: 'middle' });
  for (const [y, l] of o.ticksY ?? []) b += line(x0 - 6, y, x0, y, 'ink', { w: 1.6 }) + text(x0 - 10, y + 5, l, { size: 14, anchor: 'end' });
  if (o.xl) b += text((x0 + x1) / 2, y1 + (o.xlDy ?? 50), o.xl, { size: 15, anchor: 'middle', color: 'gray' });
  if (o.yl) b += `<g transform="translate(${o.ylx ?? x0 - 54},${(y0 + y1) / 2}) rotate(-90)">${text(0, 0, o.yl, { size: 15, anchor: 'middle', color: 'gray' })}</g>`;
  return b;
}
/** 折れ線/曲線: pts は SVG座標の配列 */
export const curve = (pts, c = 'q', o = {}) => `<path d="M${pts.map((p) => p.join(' ')).join(' L')}" stroke="${col(c)}" stroke-width="${o.w ?? 3}" fill="none"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
export const pt = (x, y, c = 'q', r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col(c)}" stroke="#fbfaf6" stroke-width="1.5"/>`;
/** 10のn乗の表記（上付き文字） */
export const pow10 = (n) => (n === 0 ? '1' : `10^{${String(n).replace('-', '−')}}`);
