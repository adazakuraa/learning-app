// 色彩検定2級用のSVG部品。色は画面上の近似（sRGB）で、イメージをつかむためのもの。
import { K, text, wrap, block, arrow, free } from '../boki/svg.mjs';
export { K, text, wrap, block, arrow, free };

// ---- 色の計算 ----
export const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const rgb2hex = (r) => '#' + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A.map((v, i) => v + (B[i] - v) * t)); };
/** 暗い背景でも明るい背景でも文字が読める色（色票の上のラベル用） */
export const inkOn = (h) => { const [r, g, b] = hex2rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#1f2328' : '#ffffff'; };

// ---- PCCS 24色相（ビビッドトーンの近似色） ----
export const PCCS = [
  [1, 'pR', '紫みの赤', '#c8164d'], [2, 'R', '赤', '#e60012'], [3, 'yR', '黄みの赤', '#e8381d'], [4, 'rO', '赤みの橙', '#ee5a12'],
  [5, 'O', '橙', '#f08300'], [6, 'yO', '黄みの橙', '#f5a300'], [7, 'rY', '赤みの黄', '#f8c800'], [8, 'Y', '黄', '#ffe100'],
  [9, 'gY', '緑みの黄', '#d4de00'], [10, 'YG', '黄緑', '#9fcc00'], [11, 'yG', '黄みの緑', '#5bb800'], [12, 'G', '緑', '#00a15c'],
  [13, 'bG', '青みの緑', '#00a27a'], [14, 'BG', '青緑', '#00a1a0'], [15, 'BG', '青緑', '#0094b3'], [16, 'gB', '緑みの青', '#0083c8'],
  [17, 'B', '青', '#0062b8'], [18, 'B', '青', '#0044a8'], [19, 'pB', '紫みの青', '#2b3aa0'], [20, 'V', '青紫', '#4a2d9c'],
  [21, 'bP', '青みの紫', '#6e2c91'], [22, 'P', '紫', '#8e1f8c'], [23, 'rP', '赤みの紫', '#a31d78'], [24, 'RP', '赤紫', '#c4126a'],
];
export const hueColor = (n) => PCCS[n - 1][3];
// ---- PCCS 12トーン：[記号, 日本語, 混ぜる色, 割合] ----
export const TONES = [
  ['v', 'ビビッド', '#000000', 0], ['b', 'ブライト', '#ffffff', 0.3], ['s', 'ストロング', '#808080', 0.2], ['dp', 'ディープ', '#000000', 0.32],
  ['lt', 'ライト', '#ffffff', 0.5], ['sf', 'ソフト', '#c0b8b0', 0.4], ['d', 'ダル', '#8c8c8c', 0.5], ['dk', 'ダーク', '#000000', 0.55],
  ['p', 'ペール', '#ffffff', 0.75], ['ltg', 'ライトグレイッシュ', '#c8c8c8', 0.6], ['g', 'グレイッシュ', '#909090', 0.65], ['dkg', 'ダークグレイッシュ', '#383838', 0.65],
];
export const toneColor = (tone, hue) => { const t = TONES.find((x) => x[0] === tone); return mix(hueColor(hue), t[2], t[3]); };

/** 色票（四角＋ラベル） */
export function chip(x, y, w, h, color, label = '', o = {}) {
  const lines = String(label).split('\n');
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 6}" fill="${color}" stroke="${o.stroke ?? '#00000030'}" stroke-width="1.2"/>` +
    lines.map((l, i) => l ? `<text x="${x + w / 2}" y="${y + h / 2 + (i - (lines.length - 1) / 2) * ((o.size ?? 14) + 3) + (o.size ?? 14) / 3}" font-size="${o.size ?? 14}" font-weight="bold" fill="${o.tc ?? inkOn(color)}" text-anchor="middle">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>` : '').join('');
}
/** ラベル付き色票の横並び */
export function chipRow(items, o = {}) {
  const w = o.cw ?? 90, h = o.ch ?? 70, gap = o.gap ?? 10, pad = 20, n = items.length;
  const W = pad * 2 + n * w + (n - 1) * gap;
  const b = items.map(([c, l, sub], i) => chip(pad + i * (w + gap), 14, w, h, c, l ?? '', { size: o.size ?? 15 }) + (sub ? text(pad + i * (w + gap) + w / 2, 14 + h + 22, sub, { size: 13, anchor: 'middle', color: 'gray' }) : '')).join('');
  return wrap(W, h + 28 + (items.some((i) => i[2]) ? 26 : 0), b, o.title);
}

// ---- 色相環 ----
function sector(cx, cy, r0, r1, a0, a1, fill) {
  const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
  return `<path d="M${x0} ${y0} A${r1} ${r1} 0 0 1 ${x1} ${y1} L${x2} ${y2} A${r0} ${r0} 0 0 0 ${x3} ${y3} Z" fill="${fill}" stroke="#fbfaf6" stroke-width="1.5"/>`;
}
/** 色相環。colors: 色の配列（上から時計回り）、labels: 同じ長さの文字（任意）。center: 中央に書く文字 */
export function hueWheel(colors, labels = [], o = {}) {
  const n = colors.length, R = o.R ?? 190, r0 = o.r0 ?? R * 0.45, cx = R + 70, cy = R + 40, W = (R + 70) * 2, H = (R + 40) * 2;
  let b = '';
  colors.forEach((c, i) => {
    const a0 = -Math.PI / 2 + (i / n) * 2 * Math.PI - Math.PI / n, a1 = a0 + (2 * Math.PI) / n;
    b += sector(cx, cy, r0, R, a0, a1, c);
    if (labels[i] != null && labels[i] !== '') {
      const am = (a0 + a1) / 2, rr = (R + r0) / 2;
      b += `<text x="${cx + rr * Math.cos(am)}" y="${cy + rr * Math.sin(am) + 5}" font-size="${o.lsize ?? 14}" font-weight="bold" fill="${inkOn(c)}" text-anchor="middle">${labels[i]}</text>`;
    }
  });
  if (o.outer) o.outer.forEach((t, i) => { if (!t) return; const am = -Math.PI / 2 + (i / n) * 2 * Math.PI; b += `<text x="${cx + (R + 24) * Math.cos(am)}" y="${cy + (R + 24) * Math.sin(am) + 5}" font-size="${o.osize ?? 15}" font-weight="bold" fill="${K.ink}" text-anchor="middle">${t}</text>`; });
  if (o.center) b += o.center.split('\n').map((l, i, a) => text(cx, cy + 6 + (i - (a.length - 1) / 2) * 24, l, { size: 18, anchor: 'middle', weight: 'bold', color: 'gray' })).join('');
  b += (o.extra ?? '');
  return wrap(W, H, b, o.title);
}

// ---- 光のスペクトル ----
export function wl2hex(w) {
  let r = 0, g = 0, b = 0;
  if (w >= 380 && w < 440) { r = -(w - 440) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = -(w - 510) / 20; }
  else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = -(w - 645) / 65; } else if (w <= 780) { r = 1; }
  let f = 1; if (w < 420) f = 0.3 + 0.7 * (w - 380) / 40; else if (w > 700) f = 0.3 + 0.7 * (780 - w) / 80;
  return rgb2hex([r, g, b].map((v) => 255 * Math.pow(v * f, 0.8)));
}
export function spectrumBar(x, y, w, h, from = 380, to = 780) {
  let s = '';
  const n = 80;
  for (let i = 0; i < n; i++) s += `<rect x="${x + (w * i) / n}" y="${y}" width="${w / n + 0.6}" height="${h}" fill="${wl2hex(from + ((to - from) * (i + 0.5)) / n)}"/>`;
  return s;
}

// ---- 加法混色・減法混色の円（重なりを明示的に塗る） ----
export function venn(cols, mixes, o = {}) {
  const r = o.r ?? 85, cx = 190, cy = 150, d = r * 0.62;
  const P = [[cx, cy - d], [cx - d * 0.95, cy + d * 0.55], [cx + d * 0.95, cy + d * 0.55]];
  const id = o.id ?? 'v';
  let b = `<defs>${P.map((p, i) => `<clipPath id="${id}${i}"><circle cx="${p[0]}" cy="${p[1]}" r="${r}"/></clipPath>`).join('')}</defs>`;
  if (o.bg) b += `<rect x="20" y="10" width="340" height="290" rx="10" fill="${o.bg}"/>`;
  P.forEach((p, i) => { b += `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${cols[i]}"/>`; });
  // 2色の重なり
  const pairs = [[0, 1, mixes[0]], [1, 2, mixes[1]], [2, 0, mixes[2]]];
  for (const [i, j, c] of pairs) b += `<g clip-path="url(#${id}${i})"><circle cx="${P[j][0]}" cy="${P[j][1]}" r="${r}" fill="${c}"/></g>`;
  // 3色の重なり
  b += `<g clip-path="url(#${id}0)"><g clip-path="url(#${id}1)"><circle cx="${P[2][0]}" cy="${P[2][1]}" r="${r}" fill="${mixes[3]}"/></g></g>`;
  return b;
}

// ---- xy色度図（スペクトル軌跡） ----
export const LOCUS = [[380, .1741, .005], [460, .144, .0297], [470, .1241, .0578], [480, .0913, .1327], [490, .0454, .295], [500, .0082, .5384], [510, .0139, .7502], [520, .0743, .8338], [530, .1547, .8059], [540, .2296, .7543], [550, .3016, .6923], [560, .3731, .6245], [570, .4441, .5547], [580, .5125, .4866], [590, .5752, .4242], [600, .627, .3725], [610, .6658, .334], [620, .6915, .3083], [630, .7079, .292], [700, .7347, .2653]];

/**
 * 折れ線／曲線グラフ。ラベルは図の右側の余白（ガター）に、重ならないよう間隔をあけて置く（線とは重ならない）。
 * curves: [{pts:[[x,y],...] (0〜1に正規化), color, label, labelY?(ラベルの目標位置0〜1。省略時は線の右端)}]
 * xlabels: [[位置0〜1, 文字]]、vlines: [[位置0〜1, 文字]]（縦の補助線）
 */
export function curveChart(curves, o = {}) {
  const W = o.w ?? 680, H = o.h ?? 320, L = 64, G = o.gutter ?? 120, T = 24, B = 62, pw = W - L - G, ph = H - T - B;
  const X = (x) => L + pw * x, Y = (y) => T + ph * (1 - y);
  let b = `<path d="M${L} ${T} V${T + ph} H${L + pw}" stroke="#9aa0a8" stroke-width="2" fill="none"/>`;
  for (const [p, s] of o.xlabels ?? []) b += `<path d="M${X(p)} ${T + ph} v6" stroke="#9aa0a8" stroke-width="2"/>` + text(X(p), T + ph + 28, s, { size: 16, anchor: 'middle', color: 'gray' });
  if (o.xtitle) b += text(L + pw / 2, H - 10, o.xtitle, { size: 16, anchor: 'middle', color: 'gray' });
  if (o.ytitle) b += `<text transform="translate(18 ${T + ph / 2}) rotate(-90)" font-size="16" fill="${K.gray}" text-anchor="middle">${o.ytitle}</text>`;
  for (const [p, s] of o.vlines ?? []) b += `<path d="M${X(p)} ${T} V${T + ph}" stroke="#d6d3cc" stroke-width="1.5"/>` + (s ? text(X(p), T - 6, s, { size: 14, anchor: 'middle', color: 'gray' }) : '');
  for (const c of curves) {
    const d = c.pts.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ');
    b += `<path d="${d}" fill="none" stroke="${K[c.color] ?? c.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  // 右ガターのラベル：目標位置の近い順に並べ、最小間隔をあける
  const items = curves.filter((c) => c.label).map((c) => ({ c, y: Y(c.labelY ?? c.pts[c.pts.length - 1][1]), ey: Y(c.pts[c.pts.length - 1][1]) })).sort((a, b) => a.y - b.y);
  const gap = 28;
  for (let i = 1; i < items.length; i++) if (items[i].y < items[i - 1].y + gap) items[i].y = items[i - 1].y + gap;
  for (let i = items.length - 1; i >= 0; i--) { const mx = i === items.length - 1 ? T + ph : items[i + 1].y - gap; if (items[i].y > mx) items[i].y = mx; }
  for (const { c, y, ey } of items) {
    const col = K[c.color] ?? c.color, x0 = L + pw;
    b += (c.noLeader ? '' : `<path d="M${x0 + 2} ${ey} L${x0 + 14} ${y}" stroke="${col}" stroke-width="1.5" fill="none"/>`) + `<circle cx="${x0 + 22}" cy="${y}" r="6" fill="${col}"/>` + text(x0 + 34, y + 6, c.label, { size: 17, weight: 'bold' });
  }
  return wrap(W, H, b, o.title);
}
/** 正規分布風のなめらかな山（中心 mu, 幅 sd, 0〜1）を点列にする */
export const bell = (mu, sd, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const x = i / n; return [x, Math.exp(-((x - mu) ** 2) / (2 * sd * sd))]; });

// ---- xy色度図（色つき）----
const inPoly = (x, y, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const xyToHex = (x, y) => { const X = x / y, Y = 1, Z = (1 - x - y) / y; let r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z, g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z, b = 0.0557 * X - 0.204 * Y + 1.057 * Z; const m = Math.max(r, g, b, 1e-6); [r, g, b] = [r, g, b].map((v) => { v = Math.max(0, v / m); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }); return rgb2hex([r, g, b]); };
export function chromaticity(o = {}) {
  const S = o.size ?? 440, L = 56, T = 24, k = S / 0.85; // 0〜0.85 を S px に
  const X = (x) => L + x * k, Y = (y) => T + (0.85 - y) * k;
  const poly = LOCUS.map(([, x, y]) => [x, y]);
  let b = `<defs><clipPath id="hs"><path d="${poly.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ')} Z"/></clipPath></defs><g clip-path="url(#hs)">`;
  const step = 0.012;
  for (let x = 0; x < 0.8; x += step) for (let y = 0.004; y < 0.85; y += step) if (inPoly(x + step / 2, y + step / 2, poly)) b += `<rect x="${X(x).toFixed(1)}" y="${(Y(y + step)).toFixed(1)}" width="${(step * k + 0.6).toFixed(1)}" height="${(step * k + 0.6).toFixed(1)}" fill="${xyToHex(x + step / 2, y + step / 2)}"/>`;
  b += '</g>';
  b += `<path d="${poly.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ')} Z" fill="none" stroke="#4b5563" stroke-width="2"/>`;
  b += `<path d="M${L} ${T} V${T + 0.85 * k} H${L + 0.85 * k}" stroke="#9aa0a8" stroke-width="2" fill="none"/>`;
  for (const t of [0, 0.2, 0.4, 0.6, 0.8]) b += text(X(t), T + 0.85 * k + 22, t.toFixed(1), { size: 14, anchor: 'middle', color: 'gray' }) + text(L - 10, Y(t) + 5, t.toFixed(1), { size: 14, anchor: 'end', color: 'gray' });
  b += text(L + 0.85 * k / 2 + 40, T + 0.85 * k + 46, 'x', { size: 17, anchor: 'middle', weight: 'bold', color: 'gray' }) + text(18, T + 0.85 * k / 2, 'y', { size: 17, anchor: 'middle', weight: 'bold', color: 'gray' });
  // 波長ラベル（外側へ）
  const cx = 0.33, cy = 0.33;
  for (const w of o.waves ?? [480, 500, 520, 540, 560, 580, 600, 620]) {
    const p = LOCUS.find((q) => q[0] === w); if (!p) continue;
    const dx = p[1] - cx, dy = p[2] - cy, d = Math.hypot(dx, dy), px = X(p[1]) + (dx / d) * 22, py = Y(p[2]) - (dy / d) * 22;
    b += `<circle cx="${X(p[1])}" cy="${Y(p[2])}" r="3.2" fill="#1f2328"/>` + text(px, py + 5, String(w), { size: 14, anchor: 'middle', weight: 'bold' });
  }
  b += o.extra ?? '';
  b += `<circle cx="${X(0.3127)}" cy="${Y(0.329)}" r="5" fill="#ffffff" stroke="#1f2328" stroke-width="2"/>`;
  return wrap(L + 0.85 * k + 150, T + 0.85 * k + 56, b, o.title);
}
