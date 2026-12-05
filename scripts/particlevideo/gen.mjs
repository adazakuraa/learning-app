// 素粒子物理と宇宙物理: 各単元の source.md から video/script.yaml を生成する（ナレーションはCIでVOICEVOX・ずんだもん）。
// 使い方: node scripts/particlevideo/gen.mjs [単元コード ...]
//
// source.md の書き方（動画向けの約束）
//   ## まず覚えること      … 箇条書き3〜4個（冒頭と最後のまとめで読む）
//   ![説明](x.svg)         … 図。直後の段落は「図を出したまま」読み上げる（図と文字は重ならない）
//   $$ tex $$              … 単独行の数式。直後の行に <!-- 読み: 式の読み上げ文 --> を必ず付ける
//   > **ポイント** …       … 強調ボックス（黄）として表示して読む
//   段落                   … 読み上げ中心。太字の語は「キーワード」として画面に出す
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { reading as baseReading } from '../textvideo.mjs';

const ROOT = 'content/22-particle-cosmo';
const COLORS = ['yellow', 'pink', 'blue', 'green'];
const NUM = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
const warns = [];

// ---- TeX → 読み上げ / 画面表示 ----
const GREEK = { alpha: ['α', 'アルファ'], beta: ['β', 'ベータ'], gamma: ['γ', 'ガンマ'], delta: ['δ', 'デルタ'], epsilon: ['ε', 'イプシロン'], eta: ['η', 'イータ'], theta: ['θ', 'シータ'], lambda: ['λ', 'ラムダ'], mu: ['μ', 'ミュー'], nu: ['ν', 'ニュー'], pi: ['π', 'パイ'], rho: ['ρ', 'ロー'], sigma: ['σ', 'シグマ'], tau: ['τ', 'タウ'], phi: ['φ', 'ファイ'], chi: ['χ', 'カイ'], omega: ['ω', 'オメガ'], Delta: ['Δ', 'デルタ'], Lambda: ['Λ', 'ラムダ'], Omega: ['Ω', 'オメガ'], Sigma: ['Σ', 'シグマ'], Phi: ['Φ', 'ファイ'] };
Object.assign(GREEK, { Lambda: ['Λ', 'ラムダ'], Phi: ['Φ', 'ファイ'], Omega: ['Ω', 'オメガ'], Sigma: ['Σ', 'シグマ'], Gamma: ['Γ', 'ガンマ'], Delta: ['Δ', 'デルタ'], Psi: ['Ψ', 'プサイ'], Theta: ['Θ', 'シータ'] });
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '+': '⁺' };
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };
const texUni = (t) => {
  let s = t.replace(/\\rm\s+([A-Za-z]+)/g, '\\mathrm{$1}').replace(/\\nabla/g, '∇').replace(/\\(?:mathrm|text|mathit|rm)\{([^}]*)\}/g, '$1').replace(/\\left|\\right|\\,|\;|\\!/g, '').replace(/\\times/g, '×').replace(/\\cdot/g, '・').replace(/\\approx/g, '≈').replace(/\\sim/g, '〜').replace(/\\neq/g, '≠').replace(/\\leq?/g, '≦').replace(/\\geq?/g, '≧').replace(/\\pm/g, '±').replace(/\\to/g, '→').replace(/\\rightarrow/g, '→').replace(/\\infty/g, '∞').replace(/\\sqrt\{([^}]*)\}/g, '√($1)').replace(/\\partial/g, '∂');
  s = s.replace(/\\([A-Za-z]+)/g, (m, n) => GREEK[n]?.[0] ?? m);
  s = s.replace(/\^\{([^}]*)\}/g, (m, a) => [...a].map((c) => SUP[c] ?? c).join('')).replace(/\^([0-9])/g, (m, a) => SUP[a]);
  s = s.replace(/_\{([^}]*)\}/g, (m, a) => /^\d+$/.test(a) ? [...a].map((c) => SUB[c]).join('') : `_${a}`).replace(/_([0-9])/g, (m, a) => SUB[a]);
  return s.replace(/[{}]/g, '');
};
const texSpeech = (t) => {
  let s = t.replace(/_\\([A-Za-z]+)/g, ' \\$1').replace(/\\ln/g, 'エルエヌ ').replace(/\\rm\s+([A-Za-z]+)/g, '\\mathrm{$1}').replace(/\\nabla/g, 'ナブラ').replace(/\\(?:mathrm|text|mathit|rm)\{([^}]*)\}/g, '$1').replace(/\\left|\\right|\\,|\;|\\!/g, '').replace(/\\times/g, 'かける').replace(/\\cdot/g, 'かける').replace(/\\approx/g, 'ほぼ').replace(/\\sim/g, 'およそ').replace(/\\propto/g, '比例').replace(/\\leq?/g, '以下').replace(/\\pm/g, 'プラスマイナス').replace(/\\to|\\rightarrow/g, 'から').replace(/\\infty/g, '無限大').replace(/\\partial/g, 'ラウンド');
  s = s.replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$2分の$1').replace(/\\hbar/g, 'エイチバー').replace(/\\sqrt\{((?:[^{}]|\{[^{}]*\})*)\}/g, 'ルート$1 ').replace(/\\sum/g, 'シグマ').replace(/\\Delta/g, 'デルタ').replace(/\\ddot/g, 'ダブルドット').replace(/\\dot/g, 'ドット');
  s = s.replace(/\\([A-Za-z]+)/g, (m, n) => GREEK[n]?.[1] ?? m);
  s = s.replace(/\^\{-([0-9]+)\}/g, 'のマイナス$1乗').replace(/\^\{([^}]*)\}/g, 'の$1乗').replace(/\^([0-9])/g, 'の$1乗').replace(/_\{([^}]*)\}/g, ' $1').replace(/_([0-9A-Za-z])/g, ' $1');
  return s.replace(/[{}]/g, '');
};
// 画面・字幕用: インライン数式を記号に
const plain = (s) => s.replace(/^>\s*/, '').replace(/\$([^$]+)\$/g, (m, t) => texUni(t)).replace(/\*\*/g, '').replace(/`/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '');
const sayText = (s) => plain(s).replace(/[：]/g, '、').replace(/＋/g, 'と').replace(/。$/, '').replace(/→/g, '、').replace(/／/g, '、').replace(/[（(]/g, '、').replace(/[）)]/g, '、').replace(/※/g, '').replace(/、{2,}/g, '、').replace(/、([。！？])/g, '$1').replace(/^、|、$/g, '').replace(/\s+/g, '');

// ---- 読み（VOICEVOX 用） ----
const WORDS = [
  ['素粒子', 'そりゅうし'], ['陽子', 'ようし'], ['中性子星', 'ちゅうせいしせい'], ['中性子', 'ちゅうせいし'], ['原子核', 'げんしかく'], ['核子', 'かくし'], ['光子', 'こうし'], ['電子', 'でんし'], ['陽電子', 'ようでんし'], ['反粒子', 'はんりゅうし'], ['粒子', 'りゅうし'],
  ['素過程', 'そかてい'], ['閉じ込め', 'とじこめ'], ['漸近自由性', 'ぜんきんじゆうせい'], ['自発的対称性の破れ', 'じはつてきたいしょうせいのやぶれ'], ['対称性', 'たいしょうせい'], ['強い力', 'つよいちから'], ['弱い力', 'よわいちから'], ['電磁気力', 'でんじきりょく'],
  ['寿命', 'じゅみょう'], ['崩壊', 'ほうかい'], ['霧箱', 'きりばこ'], ['泡箱', 'あわばこ'], ['加速器', 'かそくき'], ['衝突', 'しょうとつ'], ['検出器', 'けんしゅつき'], ['飛跡', 'ひせき'], ['磁場', 'じば'], ['電磁場', 'でんじば'],
  ['超新星', 'ちょうしんせい'], ['赤色巨星', 'せきしょくきょせい'], ['白色矮星', 'はくしょくわいせい'], ['縮退', 'しゅくたい'], ['主系列星', 'しゅけいれつせい'], ['主系列', 'しゅけいれつ'], ['恒星', 'こうせい'], ['等級', 'とうきゅう'], ['視差', 'しさ'], ['年周視差', 'ねんしゅうしさ'], ['連星', 'れんせい'], ['星間', 'せいかん'], ['星雲', 'せいうん'],
  ['赤方偏移', 'せきほうへんい'], ['青方偏移', 'せいほうへんい'], ['宇宙背景放射', 'うちゅうはいけいほうしゃ'], ['膨張', 'ぼうちょう'], ['暗黒物質', 'あんこくぶっしつ'], ['銀河団', 'ぎんがだん'], ['銀河', 'ぎんが'], ['大規模構造', 'だいきぼこうぞう'],
  ['事象の地平線', 'じしょうのちへいせん'], ['地平線', 'ちへいせん'], ['時空', 'じくう'], ['重力波', 'じゅうりょくは'], ['重力', 'じゅうりょく'], ['曲率', 'きょくりつ'], ['計量', 'けいりょう'], ['測地線', 'そくちせん'], ['等価原理', 'とうかげんり'], ['特異点', 'とくいてん'],
  ['一般相対性理論', 'いっぱんそうたいせいりろん'], ['特殊相対性理論', 'とくしゅそうたいせいりろん'], ['相対性理論', 'そうたいせいりろん'], ['量子', 'りょうし'], ['量子論', 'りょうしろん'], ['不確定性', 'ふかくていせい'], ['波動関数', 'はどうかんすう'],
  ['大統一理論', 'だいとういつりろん'], ['超対称性', 'ちょうたいしょうせい'], ['超弦理論', 'ちょうげんりろん'], ['余剰次元', 'よじょうじげん'], ['統一', 'とういつ'], ['曲がった', 'まがった'],
  ['宇宙定数', 'うちゅうていすう'], ['宇宙論', 'うちゅうろん'], ['宇宙', 'うちゅう'], ['初期宇宙', 'しょきうちゅう'], ['光速', 'こうそく'], ['質量', 'しつりょう'], ['静止エネルギー', 'せいしエネルギー'], ['運動量', 'うんどうりょう'], ['角運動量', 'かくうんどうりょう'], ['微分', 'びぶん'], ['偏微分', 'へんびぶん'], ['積分', 'せきぶん'],
  ['光年', 'こうねん'], ['一様', 'いちよう'], ['等方', 'とうほう'], ['密度', 'みつど'], ['臨界密度', 'りんかいみつど'], ['曲率半径', 'きょくりつはんけい'], ['相転移', 'そうてんい'], ['元素合成', 'げんそごうせい'], ['再結合', 'さいけつごう'], ['晴れ上がり', 'はれあがり'],
  ['反応', 'はんのう'], ['核融合', 'かくゆうごう'], ['核分裂', 'かくぶんれつ'], ['生成', 'せいせい'], ['消滅', 'しょうめつ'], ['発見', 'はっけん'], ['観測', 'かんそく'], ['検証', 'けんしょう'], ['仮説', 'かせつ'], ['理論', 'りろん'], ['素', 'そ'],
  ['電子ボルト', 'でんしボルト'], ['国際宇宙', 'こくさいうちゅう'], ['何倍', 'なんばい'], ['一方', 'いっぽう'], ['他方', 'たほう'], ['光る', 'ひかる'], ['行う', 'おこなう'], ['傾き', 'かたむき'], ['弦', 'げん'], ['膜', 'まく'],
  ['〜', 'から'], ['～', 'から'], ['≈', 'ほぼ'], ['≒', 'ほぼ'], ['≦', '以下'], ['≧', '以上'], ['×', 'かける'], ['＝', 'イコール'], ['=', 'イコール'], ['→', 'から'], ['±', 'プラスマイナス'], ['∞', '無限大'], ['√', 'ルート'],
];
const LATIN_WORDS = [
  ['Weakly Interacting Massive Particle', 'ウィークリー・インタラクティング・マッシブ・パーティクル'], ['WIMP', 'ウィンプ'], ['fold', 'フォールド'],
  ['obs', '観測'], ['emit', '放射'], ['total', '全体'], ['ATLAS', 'アトラス'], ['MOND', 'モンド'], ['SDSS', 'エスディーエスエス'], ['COBE', 'コービー'], ['LiteBIRD', 'ライトバード'], ['DESI', 'デジ'], ['RHIC', 'リック'], ['ALICE', 'アリス'], ['PARC', 'ジェイパーク'], ['XENONnT', 'ゼノンエヌティー'], ['PandaX', 'パンダエックス'], ['XMASS', 'エックスマス'], ['LISA', 'リサ'], ['DUNE', 'デューン'], ['slow', 'スロー'], ['rapid', 'ラピッド'],
  ['GeV', 'ギガ電子ボルト'], ['TeV', 'テラ電子ボルト'], ['MeV', 'メガ電子ボルト'], ['keV', 'キロ電子ボルト'], ['eV', '電子ボルト'], ['km/s/Mpc', 'キロメートル毎秒毎メガパーセク'], ['km/s', 'キロメートル毎秒'], ['m/s', 'メートル毎秒'], ['km', 'キロメートル'], ['kg', 'キログラム'], ['Mpc', 'メガパーセク'], ['Gpc', 'ギガパーセク'], ['kpc', 'キロパーセク'], ['pc', 'パーセク'],
  ['LHC', 'エルエイチシー'], ['CERN', 'セルン'], ['CMB', 'シーエムビー'], ['LIGO', 'ライゴ'], ['KAGRA', 'カグラ'], ['Virgo', 'ヴァルゴ'], ['EHT', 'イーエイチティー'], ['JWST', 'ジェイダブリューエスティー'], ['QCD', 'キューシーディー'], ['QED', 'キューイーディー'], ['CP', 'シーピー'], ['CPT', 'シーピーティー'], ['WIMP', 'ウィンプ'], ['MACHO', 'マッチョ'], ['ΛCDM', 'ラムダシーディーエム'], ['CDM', 'シーディーエム'], ['AU', 'エーユー'],
  ['Higgs', 'ヒッグス'], ['Planck', 'プランク'], ['Hubble', 'ハッブル'], ['Einstein', 'アインシュタイン'], ['Schwarzschild', 'シュワルツシルト'], ['Friedmann', 'フリードマン'], ['pp', 'ピーピー'], ['CNO', 'シーエヌオー'], ['HR', 'エイチアール'], ['DNA', 'ディーエヌエー'], ['GPS', 'ジーピーエス'], ['NASA', 'ナサ'], ['ESA', 'イーエスエー'],
  ['Hz', 'ヘルツ'], ['kHz', 'キロヘルツ'], ['MHz', 'メガヘルツ'], ['nm', 'ナノメートル'], ['cm', 'センチメートル'], ['mm', 'ミリメートル'], ['fm', 'フェムトメートル'], ['ly', '光年'], ['yr', '年'], ['Gyr', '十億年'], ['Myr', '百万年'], ['W', 'ワット'],
];
const LETTER = { A: 'エー', B: 'ビー', C: 'シー', D: 'ディー', E: 'イー', F: 'エフ', G: 'ジー', H: 'エイチ', I: 'アイ', J: 'ジェー', K: 'ケー', L: 'エル', M: 'エム', N: 'エヌ', O: 'オー', P: 'ピー', Q: 'キュー', R: 'アール', S: 'エス', T: 'ティー', U: 'ユー', V: 'ブイ', W: 'ダブリュー', X: 'エックス', Y: 'ワイ', Z: 'ゼット' };
const GREEK_CH = Object.fromEntries(Object.values(GREEK).map(([g, k]) => [g, k]));
export const reading = (s) => {
  let r = s;
  r = r.replace(/(\d)\s*K\b/g, '$1ケルビン').replace(/\bK\b(?=[、。\s]|$)/g, 'ケルビン');
  for (const [w, k] of LATIN_WORDS) r = r.replace(new RegExp(`(?<![A-Za-z])${w.replace(/[/]/g, '\\/')}(?![A-Za-z])`, 'g'), k);
  for (const [w, k] of [...WORDS].sort((a, b) => b[0].length - a[0].length)) r = r.split(w).join(k);
  for (const [g, k] of Object.entries(GREEK_CH)) r = r.split(g).join(k);
  r = r.replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => 'の' + m.replace(/⁻/g, 'マイナス').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '0123456789'['⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)]) + '乗');
  r = r.replace(/[₀₁₂₃₄₅₆₇₈₉]+/g, (m) => ' ' + m.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (c) => '0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(c)]));
  r = r.replace(/[A-Za-z]+/g, (m) => {
    if (m.length <= 3 && /^[A-Za-z]+$/.test(m) && !/^(and|the)$/.test(m)) return [...m].map((c) => LETTER[c.toUpperCase()]).join('');
    warns.push(`英字が読めない可能性: ${m}`); return m;
  });
  return baseReading(r).replace(/①/g, '1番、').replace(/②/g, '2番、').replace(/③/g, '3番、').replace(/④/g, '4番、');
};
const step = (say, show, extra = {}) => { const s = { say, show }; const r = reading(say); if (r !== say) s.read = r; return { ...s, ...extra }; };
const speak = (s) => sayText(s.replace(/\$([^$]+)\$/g, (m, t) => texSpeech(t)));

// ---- source.md の解析 ----
function parseSections(md) {
  const secs = []; let cur = null;
  const lns = md.replace(/\r/g, '').split('\n');
  for (let i = 0; i < lns.length; i++) {
    const ln = lns[i];
    if (/^# /.test(ln)) continue;
    const h = ln.match(/^##+\s+(.*)/);
    if (h) { cur = { head: h[1].trim(), blocks: [] }; secs.push(cur); continue; }
    if (!cur) { cur = { head: '', blocks: [] }; secs.push(cur); }
    const last = cur.blocks[cur.blocks.length - 1];
    const im = ln.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (im) { cur.blocks.push({ type: 'img', alt: im[1], src: im[2] }); continue; }
    const mm = ln.trim().match(/^\$\$(.+)\$\$$/);
    if (mm) { cur.blocks.push({ type: 'math', tex: mm[1].trim(), say: '' }); continue; }
    const cm = ln.trim().match(/^<!--\s*読み:\s*(.*?)\s*-->$/);
    if (cm) { if (last?.type === 'math') last.say = cm[1]; else warns.push(`読みコメントの前に数式がない: ${cm[1]}`); continue; }
    if (/^>\s*/.test(ln)) { const t = ln.replace(/^>\s*/, '').trim(); if (last?.type === 'quote') last.text += ' ' + t; else cur.blocks.push({ type: 'quote', text: t }); continue; }
    if (/^\s*([-*]|\d+\.)\s+/.test(ln)) { const item = ln.replace(/^\s*([-*]|\d+\.)\s+/, '').trim(); if (last?.type === 'list') last.items.push(item); else cur.blocks.push({ type: 'list', items: [item] }); }
    else if (/^\|/.test(ln)) {
      const cells = ln.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
      if (last?.type === 'table') last.rows.push(cells); else cur.blocks.push({ type: 'table', head: cells, rows: [] });
    } else if (ln.trim() && !/^---/.test(ln.trim())) { if (last?.type === 'para') last.text += ln.trim(); else cur.blocks.push({ type: 'para', text: ln.trim() }); }
  }
  return secs;
}
const svgSize = (file) => { const t = fs.readFileSync(file, 'utf8'); return [+t.match(/width="(\d+)"/)?.[1] || 700, +t.match(/height="(\d+)"/)?.[1] || 400]; };
const shortTitle = (t) => { let s = plain(t).replace(/（[^）]*）/g, ''); if (s.length > 21) warns.push(`見出しが長い: ${s}`); return s; };
const sentences = (t) => t.match(/[^。！？]+[。！？]?/g) ?? [t];

function sectionScenes(sec, unitDir) {
  const scenes = []; let scene = null, load = 0, first = true, figScene = null;
  const title = shortTitle(sec.head);
  const newScene = () => { scene = { board: 'whiteboard', steps: [] }; scenes.push(scene); load = 0; figScene = null; };
  const add = (say, show, cost, extra = {}) => {
    if (!scene || load + cost > 6) { newScene(); show = [{ type: 'title', text: scenes.length > 1 ? `${title}（つづき）`.replace(/^(.{16}).+（つづき）$/, '$1…（つづき）') : title }, ...show]; }
    if (first && title) { say = `次は、${sayText(title)}です。` + say; first = false; }
    scene.steps.push(step(say, show, extra)); load += cost;
  };
  let figParas = 0;
  for (const b of sec.blocks) {
    if (b.type === 'img') {
      const [w, h] = svgSize(path.join(unitDir, b.src));
      const k = Math.min(1100 / w, 480 / h, 2.4), W = Math.round(w * k), H = Math.round(h * k);
      newScene(); load = 6;
      scene.steps.push(step(first && title ? `次は、${sayText(title)}です。図で確認しましょう。${sayText(b.alt || '')}です。` : `${sayText(b.alt || '図')}の図です。`, [{ type: 'title', text: title || '図' }, { type: 'image', src: b.src, at: [Math.round((1280 - W) / 2), 135 + Math.max(0, Math.round((560 - H) / 2))], w: W }]));
      first = false; figScene = scene; figParas = 0;
    } else if (b.type === 'math') {
      if (!b.say) warns.push(`数式に読みがない: ${b.tex}`);
      add(speak(b.say || '式を見てみましょう'), [{ type: 'formula', tex: b.tex, size: b.tex.length > 38 ? 'm' : 'l', color: 'yellow' }], 2.4);
    } else if (b.type === 'quote') {
      add(speak(b.text).replace(/。?$/, '。'), [{ type: 'box', color: 'yellow', w: 1100, text: plain(b.text) }], plain(b.text).length > 50 ? 2.2 : 1.6);
    } else if (b.type === 'list') {
      for (let i = 0; i < b.items.length; i += 3) {
        const items = b.items.slice(i, i + 3);
        add(items.map((x) => speak(x) + '。').join(''), [{ type: 'list', items: items.map(plain) }], items.reduce((c, x) => c + (plain(x).length > 34 ? 1.6 : 1), 0));
      }
    } else if (b.type === 'table') {
      const hd = b.head;
      b.rows.forEach((r, i) => {
        const rest = r.slice(1).map((c, j) => (hd.length > 2 && hd[j + 1] ? `${plain(hd[j + 1])}：${plain(c)}` : plain(c)));
        const txt = rest.join('　');
        let say;
        if (hd.length > 2) say = `${speak(r[0])}。` + r.slice(1).map((c, j) => `${plain(hd[j + 1])}は、${speak(c)}`).join('、') + '。';
        else say = `${speak(r[0])}。${speak(r[1] ?? '')}。`;
        add(say, [{ type: 'box', color: COLORS[i % 4], w: 1100, title: plain(r[0]), text: txt }], txt.length > 40 ? 2.2 : 1.6);
      });
    } else if (b.type === 'para') {
      const say = speak(b.text).replace(/。?$/, '。');
      if (figScene && scene === figScene && figParas < 3) { scene.steps.push(step(say, [])); figParas++; continue; }
      const kws = [...b.text.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => plain(m[1])).slice(0, 3);
      const short = plain(b.text).length <= 46;
      const show = short ? [{ type: 'text', text: plain(b.text), w: 1100 }] : kws.length ? [{ type: 'text', color: 'yellow', text: kws.join('　／　'), w: 1100 }] : [];
      add(say, show, short ? 1.2 : kws.length ? 1 : 0.5);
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
  const head = [step(`「${title}」です。${speak(summary)}`, [{ type: 'title', text: title }])];
  const kstep = (k, i) => step(speak(k) + '。', [{ type: 'box', color: COLORS[i % 4], w: 1100, text: `${NUM[i]} ${plain(k)}` }]);
  if (keys.length) head.push(step(`この単元で、まず覚えてほしいことは、${keys.length}つです。`, []), ...keys.slice(0, 4).map((k, i) => kstep(k, i)));
  scenes.push({ board: 'whiteboard', steps: head });
  for (let i = 4; i < keys.length; i += 4) scenes.push({ board: 'whiteboard', steps: keys.slice(i, i + 4).map((k, j) => { const s = kstep(k, i + j); if (j === 0) s.show.unshift({ type: 'title', text: '覚えること（つづき）' }); return s; }) });
  for (const s of secs) if (s !== keySec && s.head) scenes.push(...sectionScenes(s, unitDir));
  if (keys.length) scenes.push({ board: 'whiteboard', steps: [
    step('最後に、この単元で覚えることを、もう一度確認しましょう。', [{ type: 'title', text: 'まとめ' }, { type: 'list', items: keys.slice(0, 6).map((k, i) => `${NUM[i]} ${plain(k)}`) }]),
    step(keys.map((k) => speak(k) + '。').join('') + 'これで、この単元は終わりです。', []),
  ] });
  for (const sc of scenes) for (const st of sc.steps) if (!st.show?.length) delete st.show;
  return { title, scenes };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const only = process.argv.slice(2);
  const chapters = fs.readdirSync(ROOT).filter((d) => fs.existsSync(path.join(ROOT, d, 'chapter.yaml'))).sort();
  let n = 0;
  for (const ch of chapters) {
    if (ch === 'PC00') continue; // 第0章は scripts/intro/build.mjs が台本を作る
    const cy = YAML.parse(fs.readFileSync(path.join(ROOT, ch, 'chapter.yaml'), 'utf8'));
    const units = fs.readdirSync(path.join(ROOT, ch)).filter((d) => fs.existsSync(path.join(ROOT, ch, d, 'unit.yaml'))).sort();
    const metas = units.map((u) => YAML.parse(fs.readFileSync(path.join(ROOT, ch, u, 'unit.yaml'), 'utf8')));
    units.forEach((u, i) => {
      if (only.length && !only.includes(u)) return;
      const ud = path.join(ROOT, ch, u);
      warns.push(`--- ${u}`);
      const s = buildScript({ title: metas[i].title, summary: metas[i].summary, chapter: cy.title, chapterNo: cy.order, chapterUnits: metas.map((m) => m.title), isFirst: i === 0, md: fs.readFileSync(path.join(ud, 'source.md'), 'utf8'), unitDir: ud });
      fs.mkdirSync(path.join(ud, 'video'), { recursive: true });
      fs.writeFileSync(path.join(ud, 'video', 'script.yaml'), YAML.stringify(s, { lineWidth: 0 }));
      n++;
    });
  }
  const w = warns.filter((x, i) => !x.startsWith('---') || (warns[i + 1] && !warns[i + 1].startsWith('---')));
  if (w.length) console.log([...new Set(w)].join('\n'));
  console.log('particlevideo ok', n);
}
