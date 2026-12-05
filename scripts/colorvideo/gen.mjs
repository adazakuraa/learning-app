// 色彩検定2級: 各単元の source.md から video/script.yaml を生成する（ナレーションはCIでVOICEVOX・ずんだもん）。
// 使い方: node scripts/colorvideo/gen.mjs [単元コード ...]
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { reading as baseReading } from '../textvideo.mjs';

const ROOT = 'content/21-color';
const COLORS = ['yellow', 'pink', 'blue', 'green'];
const NUM = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
const plain = (s) => s.replace(/^>\s*/, '').replace(/\*\*/g, '').replace(/`/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '');
const sayText = (s) => plain(s).replace(/[：]/g, '、').replace(/＋/g, 'と').replace(/。$/, '').replace(/→/g, '、').replace(/／/g, '、').replace(/[（(]/g, '、').replace(/[）)]/g, '、').replace(/※/g, '').replace(/、{2,}/g, '、').replace(/、([。！？])/g, '$1').replace(/^、|、$/g, '').replace(/\s+/g, '');

const WORDS = [['桿体', 'かんたい'], ['錐体', 'すいたい'], ['水晶体', 'すいしょうたい'], ['虹彩', 'こうさい'], ['網膜', 'もうまく'], ['硝子体', 'しょうしたい'], ['中心窩', 'ちゅうしんか'], ['盲斑', 'もうはん'], ['黄斑', 'おうはん'],
  ['補色', 'ほしょく'], ['暖色', 'だんしょく'], ['寒色', 'かんしょく'], ['明視性', 'めいしせい'], ['誘目性', 'ゆうもくせい'], ['視認性', 'しにんせい'], ['色立体', 'いろりったい'], ['等色相面', 'とうしきそうめん'],
  ['顕色系', 'けんしょくけい'], ['混色系', 'こんしょくけい'], ['色温度', 'いろおんど'], ['演色性', 'えんしょくせい'], ['色相', 'しきそう'], ['彩度', 'さいど'], ['明度', 'めいど'], ['色覚', 'しっかく'], ['恒常性', 'こうじょうせい'],
  ['巾木', 'はばき'], ['臙脂', 'えんじ'], ['鳶色', 'とびいろ'], ['禁色', 'きんじき'], ['黄櫨染', 'こうろぜん'], ['黄丹', 'おうに'], ['萌黄', 'もえぎ'], ['鼠色', 'ねずみいろ'], ['鼠', 'ねずみ'], ['杢', 'もく'], ['綾織', 'あやおり'], ['朱子織', 'しゅすおり'],
  ['十二単', 'じゅうにひとえ'], ['冠位十二階', 'かんいじゅうにかい'], ['聖徳太子', 'しょうとくたいし'], ['眩輝', 'げんき'], ['四十八茶百鼠', 'しじゅうはっちゃひゃくねずみ'], ['奢侈禁止令', 'しゃしきんしれい'],
  ['PCCS', 'ピーシーシーエス'], ['JIS', 'ジス'], ['CIE', 'シーアイイー'], ['NCS', 'エヌシーエス'], ['RGB', 'アールジービー'], ['CMY', 'シーエムワイ'], ['LED', 'エルイーディー'], ['TPO', 'ティーピーオー'], ['CUDO', 'クド'], ['CUD', 'シーユーディー'],
  ['XYZ', 'エックスワイゼット'], ['xy', 'エックスワイ'], ['SD法', 'エスディーほう'], ['AFT', 'エーエフティー'], ['JAFCA', 'ジャフカ'], ['DIC', 'ディーアイシー'], ['CMYK', 'シーエムワイケー'], ['nm', 'ナノメートル'], ['Ra', 'アールエー'], ['lm', 'ルーメン'], ['lx', 'ルクス'], ['cd', 'カンデラ']];
const reading = (s) => {
  let r = s.replace(/(\d+)\s*K\b/g, '$1ケルビン').replace(/\bK\b/g, 'ケルビン').replace(/([0-9.]+)\s*〜\s*([0-9.]+)/g, '$1から$2');
  for (const [w, k] of WORDS) r = r.split(w).join(k);
  return baseReading(r).replace(/①/g, '1番、').replace(/②/g, '2番、').replace(/③/g, '3番、').replace(/④/g, '4番、').replace(/×/g, 'かける').replace(/＝/g, 'イコール').replace(/≒/g, 'ほぼ');
};
const step = (say, show, extra = {}) => { const s = { say, show }; const r = reading(say); if (r !== say) s.read = r; return { ...s, ...extra }; };

function parseSections(md) {
  const secs = []; let cur = null;
  for (const ln of md.replace(/\r/g, '').split('\n')) {
    if (/^# /.test(ln)) continue;
    const h = ln.match(/^##+\s+(.*)/);
    if (h) { cur = { head: h[1].trim(), blocks: [] }; secs.push(cur); continue; }
    if (!cur) { cur = { head: '', blocks: [] }; secs.push(cur); }
    const last = cur.blocks[cur.blocks.length - 1];
    const im = ln.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (im) { cur.blocks.push({ type: 'img', alt: im[1], src: im[2] }); continue; }
    if (/^\s*([-*]|\d+\.)\s+/.test(ln)) { const item = ln.replace(/^\s*([-*]|\d+\.)\s+/, '').trim(); if (last?.type === 'list') last.items.push(item); else cur.blocks.push({ type: 'list', items: [item] }); }
    else if (/^\|/.test(ln)) {
      const cells = ln.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
      if (last?.type === 'table') last.rows.push(cells); else cur.blocks.push({ type: 'table', head: cells, rows: [] });
    } else if (ln.trim()) { if (last?.type === 'para' && !/^\*\*問\d+\./.test(ln.trim())) last.text += ' ' + ln.trim(); else cur.blocks.push({ type: 'para', text: ln.trim() }); }
  }
  return secs;
}

function svgSize(file) {
  const t = fs.readFileSync(file, 'utf8');
  const w = +t.match(/width="(\d+)"/)?.[1] || 700, h = +t.match(/height="(\d+)"/)?.[1] || 400;
  return [w, h];
}

function sectionScenes(sec, unitDir, ctx) {
  const scenes = []; let scene = null, load = 0, first = true;
  const title = plain(sec.head);
  const newScene = () => { scene = { board: 'whiteboard', steps: [] }; scenes.push(scene); load = 0; };
  const add = (say, show, cost, extra = {}) => {
    if (!scene || load + cost > 6) { newScene(); show = [{ type: 'title', text: scenes.length > 1 && title.length <= 14 ? `${title}（つづき）` : title }, ...show]; }
    if (first && title) { say = `次は、${sayText(title)}です。` + say; first = false; }
    scene.steps.push(step(say, show, extra)); load += cost;
  };
  for (const b of sec.blocks) {
    if (b.type === 'img') {
      const [w, h] = svgSize(path.join(unitDir, b.src));
      const k = Math.min(1060 / w, 500 / h, 2.2), W = Math.round(w * k), H = Math.round(h * k);
      newScene(); scene.steps.push(step(first && title ? `次は、${sayText(title)}です。図で確認しましょう。` : '図で確認しましょう。', [{ type: 'title', text: title || '図' }, { type: 'image', src: b.src, at: [Math.round((1280 - W) / 2), 130 + Math.max(0, Math.round((520 - H) / 2))], w: W }])); first = false; load = 6;
      scene.steps.push(step(sayText(b.alt || '図') + 'の図です。色や形、位置関係に注目してください。', []));
    } else if (b.type === 'list') {
      for (let i = 0; i < b.items.length; i += 3) {
        const items = b.items.slice(i, i + 3);
        add(items.map((x) => sayText(x) + '。').join(''), [{ type: 'list', items }], items.reduce((c, x) => c + (plain(x).length > 34 ? 1.6 : 1), 0));
      }
    } else if (b.type === 'table') {
      const hd = b.head;
      const isQA = /問い/.test(hd[0]) && /答え/.test(hd[1] ?? '');
      const isMock = hd[0] === '問' && /答え/.test(hd[1] ?? '');
      b.rows.forEach((r, i) => {
        if (isQA) {
          newScene(); first = false; load = 6;
          scene.steps.push(step(`問い。${sayText(r[0])}`, [{ type: 'title', text: '一問一答' }, { type: 'box', color: 'blue', w: 1100, title: '問い', text: plain(r[0]), at: [80, 200] }], { pause: 3 }));
          scene.steps.push(step(`答えは、${sayText(r[1])}。`, [{ type: 'box', color: 'yellow', w: 1100, title: '答え', text: plain(r[1]), at: [80, 400] }]));
          return;
        }
        const rest = r.slice(1).map((c, j) => (hd.length > 2 && hd[j + 1] ? `${plain(hd[j + 1])}：${c}` : c));
        const text = rest.join('　');
        let say;
        if (hd.length >= 5) say = i === 0 ? '表を見て、確認しましょう。' : (i % 3 === 0 ? 'つづきです。' : '');
        else if (isMock) say = `問${r[0]}の答えは、${sayText(r[1])}。${sayText(r[2] ?? '')}。`;
        else if (hd.length > 2) say = `${sayText(r[0])}。` + r.slice(1).map((c, j) => `${plain(hd[j + 1])}は、${sayText(c)}`).join('、') + '。';
        else say = `${sayText(r[0])}。${sayText(r[1] ?? '')}。`;
        if (!say) { scene && scene.steps.length && (scene.steps[scene.steps.length - 1].show.push({ type: 'box', color: COLORS[i % 4], w: 1100, title: r[0], text })); load += 1.6; return; }
        add(say, [{ type: 'box', color: COLORS[i % 4], w: 1100, title: isMock ? `問${r[0]}` : r[0], text: isMock ? text.replace(/^答え：/, '') : text }], text.length > 40 ? 2.2 : 1.6);
      });
    } else if (b.type === 'para') {
      const m = b.text.match(/^\*\*問(\d+)\.\*\*\s*(.*)$/);
      if (m) {
        const [q, ...opts] = m[2].split(/\s*\*\*([①②③④⑤])\*\*\s*/);
        const choices = []; for (let i = 0; i < opts.length; i += 2) choices.push(`${opts[i]} ${opts[i + 1] ?? ''}`.trim());
        newScene(); first = false; load = 6;
        scene.steps.push(step(`問${m[1]}。${sayText(q)}。選択肢は、${choices.map((c) => c.replace(/^(\S)\s*/, '$1、')).map((c) => sayText(c)).join('。')}。`, [{ type: 'title', text: `問${m[1]}` }, { type: 'text', text: plain(q), at: [80, 130], w: 1100 }, { type: 'list', items: choices.map((c) => plain(c).replace(/\s+/g, ' ')), at: [80, 280] }], { pause: 6 }));
      } else add(sayText(b.text).replace(/。?$/, '。'), [{ type: 'text', text: plain(b.text), w: 1100 }], plain(b.text).length > 40 ? 2 : 1);
    }
  }
  return scenes;
}

export function buildScript({ title, summary, chapter, chapterNo, chapterUnits, isFirst, md, unitDir }) {
  const secs = parseSections(md);
  const keySec = secs.find((s) => /まず覚えること/.test(s.head));
  const keys = keySec?.blocks.find((b) => b.type === 'list')?.items ?? [];
  const scenes = [];
  if (isFirst) scenes.push({ board: 'slide', steps: [
    step(`第${chapterNo}章、「${chapter}」です。`, [{ type: 'title', text: `第${chapterNo}章　${chapter}` }]),
    step(`この章では、${chapterUnits.map((t) => t.replace(/：.*/, '')).join('、')}を学びます。`, [{ type: 'list', items: chapterUnits }]),
  ] });
  const head = [step(`「${title}」です。${sayText(summary)}`, [{ type: 'title', text: title }])];
  const kstep = (k, i) => step(sayText(k) + '。', [{ type: 'box', color: COLORS[i % 4], w: 1100, text: `${NUM[i]} ${plain(k)}` }]);
  if (keys.length) head.push(step(`この単元で、まず覚えてほしいことは、${keys.length}つです。`, []), ...keys.slice(0, 4).map((k, i) => kstep(k, i)));
  scenes.push({ board: 'whiteboard', steps: head });
  for (let i = 4; i < keys.length; i += 4) scenes.push({ board: 'whiteboard', steps: keys.slice(i, i + 4).map((k, j) => { const s = kstep(k, i + j); if (j === 0) s.show.unshift({ type: 'title', text: '覚えること（つづき）' }); return s; }) });
  for (const s of secs) if (s !== keySec && s.head) scenes.push(...sectionScenes(s, unitDir));
  if (keys.length) scenes.push({ board: 'whiteboard', steps: [
    step('最後に、この単元で覚えることを、もう一度確認しましょう。', [{ type: 'title', text: 'まとめ' }, { type: 'list', items: keys.slice(0, 6).map((k, i) => `${NUM[i]} ${plain(k)}`) }]),
    step(keys.map((k) => sayText(k) + '。').join('') + 'これで、この単元は終わりです。', []),
  ] });
  for (const sc of scenes) for (const st of sc.steps) if (!st.show?.length) delete st.show;
  return { title, scenes };
}

const only = process.argv.slice(2);
const chapters = fs.readdirSync(ROOT).filter((d) => fs.existsSync(path.join(ROOT, d, 'chapter.yaml'))).sort();
let n = 0;
for (const ch of chapters) {
  if (ch === 'CL00') continue; // 第0章は scripts/intro/build.mjs が台本を作る
  const cy = YAML.parse(fs.readFileSync(path.join(ROOT, ch, 'chapter.yaml'), 'utf8'));
  const units = fs.readdirSync(path.join(ROOT, ch)).filter((d) => fs.existsSync(path.join(ROOT, ch, d, 'unit.yaml'))).sort();
  const metas = units.map((u) => YAML.parse(fs.readFileSync(path.join(ROOT, ch, u, 'unit.yaml'), 'utf8')));
  units.forEach((u, i) => {
    if (only.length && !only.includes(u)) return;
    const ud = path.join(ROOT, ch, u);
    const s = buildScript({ title: metas[i].title, summary: metas[i].summary, chapter: cy.title, chapterNo: cy.order, chapterUnits: metas.map((m) => m.title), isFirst: i === 0, md: fs.readFileSync(path.join(ud, 'source.md'), 'utf8'), unitDir: ud });
    fs.mkdirSync(path.join(ud, 'video'), { recursive: true });
    fs.writeFileSync(path.join(ud, 'video', 'script.yaml'), YAML.stringify(s, { lineWidth: 0 }));
    n++;
  });
}
console.log('colorvideo ok', n);
