'use strict';
// Placeholder art drawn in code, plus the loader that swaps in PNGs from assets/manifest.json.
// Every key here matches a filename in ASSETS_FOR_CODEX.md (key = filename without .png).
const INK = '#4a2c2a';
const C = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
const E = (x, y, rx, ry, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${o}/>`;
const R = (x, y, w, h, r, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${o}/>`;
const P = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
const L = (d, s, w, o = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const G = (x, y, s, inner, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${inner}</g>`;
const FLIP = inner => `<g transform="scale(-1 1)">${inner}</g>`;
const BOTH = inner => inner + FLIP(inner);
const O = (w = 6) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const flower = (x, y, s, f = '#f7b7c5', c = '#f0b429', rot = 0) => G(x, y, s, [0, 72, 144, 216, 288].map(a => `<path transform="rotate(${a})" d="M0 0C-15 -10 -15 -30 -5 -38L0 -31L5 -38C15 -30 15 -10 0 0Z" fill="${f}"/>`).join('') + C(0, 0, 6, c), rot);
const face = (y, s = 1, mood = 'smile') => G(0, y, s,
  (mood == 'grump' ? L('M-27 -2h14M13 -2h14', INK, 5) + L('M-7 12Q0 6 7 12', INK, 4)
    : mood == 'sleepy' ? L('M-27 0q7 6 14 0M13 0q7 6 14 0', INK, 4.5) + L('M-6 8Q0 13 6 8', INK, 4)
      : E(-20, 0, 6.5, 8.5, INK) + C(-18, -3.5, 2.6, '#fff') + E(20, 0, 6.5, 8.5, INK) + C(22, -3.5, 2.6, '#fff') + L('M-7 7Q0 14 7 7', INK, 4))
  + E(-36, 9, 9, 5.5, '#ff9aa8', 'opacity=".8"') + E(36, 9, 9, 5.5, '#ff9aa8', 'opacity=".8"'));
const grains = (pts, col = '#e6d9c4') => pts.map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M-7 0q7 -5 14 0" fill="none" stroke="${col}" stroke-width="3.4" stroke-linecap="round"/>`).join('');
const NORI = '#2f4a3c', RICE = '#fffaf0';
const maki = (ow, fill) => C(0, 0, 96, NORI, O(ow)) + L('M-80 -30q6 -30 30 -48M60 62q14 -12 20 -30M-70 50q10 18 26 26', '#476b57', 5) + C(0, 0, 76, '#efe5d2') + C(-3, -4, 72, RICE)
  + grains([[-52, -22, -40], [50, -30, 40], [-44, 44, 30], [48, 46, -30], [0, 62, 0], [-60, 10, 80], [60, 12, -80]]) + fill;

// ---------- sushi (viewBox -100..100, round silhouettes) ----------
const SUSHI = [
  ow => C(0, 0, 95, '#e8601a', O(ow)) + C(-5, -7, 84, '#ff8a2b') + E(-34, -44, 30, 17, '#ffc98a', 'transform="rotate(-32 -34 -44)"') + C(-60, -8, 8, '#fff', 'opacity=".85"') + face(18, 2.3),
  ow => maki(ow, C(0, -20, 32, '#6fb552', O(ow * .6)) + C(0, -20, 17, '#c9ecaa') + [0, 60, 120, 180, 240, 300].map(a => E(Math.cos(a / 57.3) * 9, -20 + Math.sin(a / 57.3) * 9, 2.6, 4, '#8fbf5a')).join('') + face(40, 1.55)),
  ow => maki(ow, R(-31, -52, 62, 58, 16, '#e0364b', O(ow * .6)) + L('M-16 -40q10 14 2 34M6 -42q12 16 6 36', '#ff8fa0', 5) + face(40, 1.55)),
  ow => P('M0 -95C22 -95 35 -79 47 -57L91 25C105 54 87 86 56 86L-56 86C-87 86 -105 54 -91 25L-47 -57C-35 -79 -22 -95 0 -95Z', RICE, O(ow)) + P('M91 25C105 54 87 86 56 86L10 86C60 70 76 30 60 -32Z', '#efe5d2')
    + grains([[-30, -44, -50], [26, -50, 50], [-62, 24, 60], [0, -72, 0]]) + P('M-38 86L-38 36Q0 26 38 36L38 86Z', NORI, O(ow * .7)) + C(0, -62, 9, '#e8394a') + face(4, 1.5, 'sleepy'),
  ow => C(0, 0, 95, RICE, O(ow)) + P('M70 20A95 95 0 0 1 -30 90A95 95 0 0 0 70 20Z', '#efe5d2') + grains([[-56, 40, 50], [54, 44, -50], [0, 74, 0]])
    + P('M-93 -16A95 95 0 0 1 93 -16Q48 12 0 6Q-48 12 -93 -16Z', '#ff8f66', O(ow * .7)) + L('M-56 -66Q-44 -30 -58 -8M-18 -84Q-12 -40 -22 2M22 -84Q16 -40 26 2M58 -64Q46 -30 60 -8', '#ffd9c4', 6)
    + P('M-26 -92Q0 -112 26 -92Q14 -74 0 -78Q-14 -74 -26 -92Z', '#6fb552', O(ow * .5)) + C(-10, -92, 8, '#ff8a2b', O(ow * .4)) + C(8, -94, 8, '#ff8a2b', O(ow * .4)) + face(42, 1.5),
  ow => maki(ow, R(-44, -56, 40, 34, 9, '#ffd45c', O(ow * .5)) + C(22, -40, 20, '#6fb552', O(ow * .5)) + C(22, -40, 9, '#c9ecaa') + C(-24, -6, 17, '#f7b7c5', O(ow * .5)) + R(2, -16, 40, 24, 9, '#fff', O(ow * .5)) + R(2, -16, 40, 10, 5, '#e8394a') + C(-2, -30, 9, '#a8693a', O(ow * .4)) + face(46, 1.45)),
  ow => P('M-70 -6L-52 -44Q-30 -62 -6 -44L4 -6Z', RICE, O(ow)) + P('M-72 -30Q-40 -74 0 -40L-6 -22Q-38 -46 -62 -16Z', '#ff8f66', O(ow * .7))
    + P('M0 -6L10 -58Q34 -84 58 -58L72 -6Z', RICE, O(ow)) + P('M4 -44Q34 -96 68 -40L60 -22Q34 -62 10 -24Z', '#e0364b', O(ow * .7))
    + P('M-34 -50Q-10 -98 22 -62Q0 -50 -8 -30Z', '#6fb552', O(ow * .6)) + L('M0 -60V-96', INK, ow) + P('M0 -98H30V-76H0Z', '#fff', O(ow * .6)) + C(15, -87, 6, '#e8394a')
    + G(-40, -8, .26, maki(ow * 2.4, C(0, 0, 34, '#6fb552')))
    + P('M-97 6L97 6C92 58 60 95 0 95C-60 95 -92 58 -97 6Z', '#d79a5b', O(ow)) + P('M97 6C92 58 60 95 0 95C50 80 70 44 72 6Z', '#b9743a')
    + L('M-84 36Q0 52 84 36M-62 66Q0 78 62 66', '#b9743a', 4) + R(-100, -4, 200, 20, 9, '#b9743a', O(ow)) + face(44, 1.5),
];
const WASABI = ow => P('M0 -94C50 -94 94 -52 94 0C94 54 52 94 0 94C-52 94 -94 54 -94 0C-94 -52 -50 -94 0 -94Z', '#8fbf5a', O(ow)) + L('M-64 30Q-70 -50 0 -66Q64 -60 60 0Q54 46 0 44Q-34 40 -34 6Q-30 -26 2 -28', '#b9dc86', 11) + P('M80 30A94 94 0 0 1 -20 92A94 94 0 0 0 80 30Z', '#6fa043', 'opacity=".7"') + face(18, 1.7, 'grump');

// ---------- cats (own coords: ear tips y=-135, chin y=66, paws y=172) ----------
const CAT_ART = {
  mochi: { c: '#f6a44c', d: '#dd8431', p: '#c96a1e', pat: 'tabby', eye: '#6fbf5a', paw: '#fff8ee' },
  pepper: { c: '#b3b9c4', d: '#949ca9', p: '#6b7382', pat: 'spots', eye: '#f0b429' },
  nori: { c: '#453d4a', d: '#342d38', p: '#fffaf4', pat: 'tuxedo', eye: '#f0b429', paw: '#fffaf4', ink: 1 },
  tofu: { c: '#fff1dc', d: '#ecd9bd', p: '#7d5235', pat: 'point', eye: '#5aa9e6', paw: '#7d5235' },
  udon: { c: '#fffaf4', d: '#ebe0d4', p: '#ebe0d4', pat: 'fluffy', eye: '#d9772b' },
  miso: { c: '#a26b45', d: '#84532f', p: '#e0b58a', pat: 'muzzle', eye: '#6fbf5a' },
  yuzu: { c: '#fffaf4', d: '#ebe0d4', p: '#f6a44c', pat: 'calico', eye: '#f0b429' },
  taro: { c: '#cdbdd2', d: '#b09fb6', p: '#b09fb6', pat: 'solid', eye: '#d9772b', ear: 'fold' },
  sesame: { c: '#dfe3e8', d: '#c4cad3', p: '#6d7685', pat: 'tabby', eye: '#6fbf5a', ear: 'tuft' },
  ume: { c: '#fffaf4', d: '#ebe0d4', p: '#ebe0d4', pat: 'solid', eye: '#5aa9e6', eye2: '#f0b429' },
  kiwi: { c: '#fffaf4', d: '#ebe0d4', p: '#cf8550', pat: 'cap', eye: '#5aa9e6' },
  sakura: { c: '#ffd3dc', d: '#f5b3c2', p: '#f08aa6', pat: 'sakura', eye: '#e58a8a' },
};
let _uid = 0;
const catSvg = (id, mood) => {
  const a = CAT_ART[id], u = 'k' + ++_uid, ink = INK, c = a.c, paw = a.paw || c, pc = a.p;
  const HEAD = 'M0 -98C52 -98 92 -72 94 -24C96 -6 104 2 112 10C99 14 93 22 86 31C70 56 38 66 0 66C-38 66 -70 56 -86 31C-93 22 -99 14 -112 10C-104 2 -96 -6 -94 -24C-92 -72 -52 -98 0 -98Z';
  const BODY = 'M-50 52C-74 90 -80 150 -52 168L52 168C80 150 74 90 50 52Z';
  const earC = a.pat == 'point' ? pc : a.pat == 'calico' ? '#f6a44c' : a.pat == 'cap' ? pc : c;
  const ears = a.ear == 'fold'
    ? BOTH(P('M-90 -44Q-108 -104 -58 -100L-30 -84Z', c, O()) + L('M-92 -70Q-70 -84 -50 -78', INK, 4))
    : BOTH(P('M-88 -46L-100 -126Q-98 -138 -87 -132L-28 -90Z', earC, O()) + P('M-83 -66L-90 -114L-50 -88Z', '#ff9fa5') + (a.ear == 'tuft' ? L('M-98 -130l-10 -16M-96 -132l0 -20', pc, 5) : ''));
  const hp = {
    tabby: P('M-11 -100Q0 -52 11 -100ZM-38 -94Q-30 -58 -20 -98ZM38 -94Q30 -58 20 -98Z', a.d == a.p ? a.d : pc) + L('M-112 6h24M-104 24h18M112 6h-24M104 24h-18', pc, 7),
    spots: C(-56, -50, 13, pc) + C(40, -66, 11, pc) + C(70, -22, 9, pc) + C(-74, -8, 8, pc) + C(0, -80, 8, pc),
    tuxedo: P('M0 -40C30 -10 62 20 70 70L-70 70C-62 20 -30 -10 0 -40Z', pc) + P('M-8 -100Q0 -30 8 -100Z', pc),
    point: E(0, 22, 58, 48, pc, 'opacity=".9"'),
    muzzle: E(0, 34, 44, 30, pc),
    calico: P('M-120 -110H-10Q-20 -40 -70 -20L-120 -10Z', '#f6a44c') + P('M120 -110H30Q30 -50 80 -30L120 -20Z', '#453d4a'),
    cap: P('M-120 -120H120V-40Q60 -62 0 -40Q-60 -62 -120 -40Z', pc),
    sakura: flower(0, -62, .62, pc, '#fff') + C(-70, 34, 5, pc) + C(70, 34, 5, pc) + C(-60, 44, 4, pc) + C(60, 44, 4, pc),
    fluffy: '', solid: '',
  }[a.pat] || '';
  const bp = {
    tabby: L('M-80 100Q-56 110 -46 96M-82 132Q-58 142 -48 128M80 100Q56 110 46 96M82 132Q58 142 48 128', pc, 9),
    spots: C(-40, 110, 12, pc) + C(36, 140, 10, pc) + C(48, 96, 8, pc),
    tuxedo: E(0, 128, 34, 56, pc), calico: C(-56, 150, 34, '#453d4a') + C(52, 96, 28, '#f6a44c'), cap: '', muzzle: E(0, 126, 28, 40, pc, 'opacity=".6"'),
  }[a.pat] || '';
  const tailC = a.pat == 'point' || a.pat == 'cap' ? pc : a.pat == 'calico' ? '#453d4a' : c;
  const tail = L('M50 150C112 152 128 112 108 82', INK, 36) + L('M50 150C112 152 128 112 108 82', tailC, 24) + (a.pat == 'tabby' ? L('M92 146l8 -22M116 122l-20 -8', pc, 7) : '');
  const fluff = a.pat == 'fluffy' ? BOTH(P('M-86 30L-124 34L-96 46L-116 62L-78 52Z', c, O())) + P('M-22 66L-10 84L0 70L10 84L22 66Z', c, O(5)) : '';
  const eyeAt = (x, col) => E(x, -4, 19, 23, ink) + E(x, -2, 15, 19, col) + E(x, 4, 15, 12, '#00000022') + E(x, -2, 8, 12, '#2a1620') + C(x - 6, -11, 6.5, '#fff') + C(x + 6, 6, 3, '#fff') + L(`M${x - 21} -14Q${x} -34 ${x + 21} -14`, ink, 6);
  let eyes, mouth, extra = '';
  const lineInk = a.ink ? '#ffe9ee' : ink;
  if (mood == 'yum') { eyes = L('M-60 -2Q-41 -26 -22 -2M22 -2Q41 -26 60 -2', lineInk, 7); mouth = P('M-15 26Q0 58 15 26Z', '#8f1f35', O(4)) + E(0, 42, 8, 6, '#ff8a9a'); }
  else if (mood == 'sleep') { eyes = L('M-60 -4Q-41 12 -22 -4M22 -4Q41 12 60 -4', lineInk, 6); mouth = L('M-8 30Q0 36 8 30', lineInk, 4); }
  else if (mood == 'mad') {
    eyes = `<clipPath id="${u}m"><path d="M-80 -22L-14 2V40H-80ZM80 -22L14 2V40H80Z"/></clipPath><g clip-path="url(#${u}m)">${eyeAt(-41, a.eye)}${eyeAt(41, a.eye2 || a.eye)}</g>` + L('M-70 -30L-16 -8M70 -30L16 -8', lineInk, 9);
    mouth = P('M-18 28Q0 20 18 28Q16 52 0 52Q-16 52 -18 28Z', '#8f1f35', O(4)) + P('M-12 27l4 11l5 -12ZM12 27l-4 11l-5 -12Z', '#fff');
    extra = G(84, -84, 1, L('M-12 -4Q-4 -4 -4 -12M4 -12Q4 -4 12 -4M12 4Q4 4 4 12M-4 12Q-4 4 -12 4', '#e8394a', 6));
  } else { eyes = eyeAt(-41, a.eye) + eyeAt(41, a.eye2 || a.eye); mouth = L('M-15 26Q-7 37 0 27Q7 37 15 26', lineInk, 4.5); }
  const muzzleInk = (a.pat == 'tuxedo' || a.pat == 'muzzle') ? ink : lineInk;
  if (mood == 'cute' || mood == 'sleep') mouth = mouth.replaceAll(lineInk, muzzleInk);
  return `<defs><clipPath id="${u}h"><path d="${HEAD}"/></clipPath><clipPath id="${u}b"><path d="${BODY}"/></clipPath></defs>`
    + tail + P(BODY, c, O()) + `<g clip-path="url(#${u}b)">${bp}${P('M80 60C90 120 70 170 0 172L60 172Q96 130 80 60Z', a.d, 'opacity=".7"')}</g>` + L(BODY, INK, 6)
    + BOTH(E(-25, 160, 19, 14, paw, O(5)) + L('M-31 160v8M-20 160v8', INK, 3))
    + ears + P(HEAD, c, O()) + `<g clip-path="url(#${u}h)">${hp}${P('M96 -40C100 30 60 70 -30 66L80 80Q130 20 96 -40Z', a.d, 'opacity=".5"')}${E(-40, -72, 34, 14, '#fff', 'opacity=".22" transform="rotate(-20 -40 -72)"')}</g>` + L(HEAD, INK, 6) + fluff
    + eyes + P('M-7 14h14l-7 9Z', '#e0566a', O(2.5)) + mouth
    + BOTH(L('M-70 20L-124 12M-70 30L-120 38', lineInk == ink ? ink : '#fff', 3, 'opacity=".75"') + E(-68, 26, 13, 8, '#ff9aa8', 'opacity=".8"')) + extra;
};
const CATWRAP = inner => G(256, 226, 1.373, inner);
const ACC_ART = {
  bow: G(62, -96, 1, P('M0 0L-30 -20V20ZM0 0L30 -20V20Z', '#e8394a', O(5)) + C(0, 0, 10, '#c22a3b', O(5))),
  sakura: flower(-64, -94, .9, '#f7b7c5', '#f0b429', 12) + G(-64, -94, .9, C(0, 0, 40, 'none', '')),
  bell: L('M-56 54Q0 82 56 54', INK, 20) + L('M-56 54Q0 82 56 54', '#5aa9e6', 12) + C(0, 80, 14, '#f0b429', O(5)) + L('M-6 84h12', INK, 3.5),
  bandana: P('M-60 50Q0 82 60 50L56 68Q0 96 -56 68Z', '#e8394a', O(5)) + P('M-30 74L30 74L0 122Z', '#e8394a', O(5)) + L('M-14 84q7 -6 14 0q7 6 14 0M-8 98q8 -6 16 0', '#fff', 3.5),
  glasses: C(-41, -2, 28, '#ffffff33', 'stroke="#33131a" stroke-width="6"') + C(41, -2, 28, '#ffffff33', 'stroke="#33131a" stroke-width="6"') + L('M-13 -4Q0 -12 13 -4M-69 -6L-96 -16M69 -6L96 -16', '#33131a', 6),
  kasa: P('M0 -160L124 -74Q0 -52 -124 -74Z', '#e9c98a', O()) + L('M0 -156L-60 -70M0 -156L60 -70M0 -156V-62', '#c9a45e', 4) + L('M-84 -68Q-96 0 -40 62M84 -68Q96 0 40 62', '#e8394a', 4),
  nigiri: P('M-56 -86Q-60 -122 0 -124Q60 -122 56 -86Z', RICE, O(5)) + P('M-66 -100Q-40 -150 0 -146Q46 -150 66 -100Q30 -118 0 -116Q-30 -118 -66 -100Z', '#ff8f66', O(5)) + L('M-30 -140l-8 26M0 -144v26M30 -140l8 26', '#ffd9c4', 5) + R(-14, -150, 28, 68, 5, NORI, O(4)),
  crown: G(18, -100, 1, P('M-44 0L-50 -46L-24 -24L0 -56L24 -24L50 -46L44 0Z', '#f0b429', O(5)) + C(0, -20, 8, '#e8394a', O(3)), 10),
  hachimaki: P('M-92 -62Q0 -40 92 -62L94 -38Q0 -16 -94 -38Z', '#fff', O(5)) + C(0, -40, 10, '#e8394a') + P('M92 -56L140 -80L132 -52L150 -30L96 -40Z', '#fff', O(5)),
};

// ---------- scenes ----------
const sakuraField = (n, w, h, seed = 7) => { let s = '', r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < n; i++)s += flower(rnd() * w, rnd() * h, .5 + rnd() * .7, '#f9d3d6', '#f9d3d6', rnd() * 72); return s; };
const branch = (x, y, s, flip = 1) => G(x, y, s, `<g transform="scale(${flip} 1)">` + L('M0 0Q-120 30 -230 10Q-300 0 -350 30M-150 22Q-180 70 -240 90M-90 20Q-110 -30 -170 -44', '#6b4433', 14) + L('M-230 10Q-270 -20 -300 -24', '#6b4433', 9)
  + [[-350, 30, 1.1], [-240, 90, 1], [-170, -44, 1], [-300, -24, .9], [-120, 26, .9], [-200, 12, 1.1], [-60, 10, .8], [-270, 60, .8], [-140, -30, .8], [-320, 8, .7]].map(([a, b, k], i) => flower(a, b, k, i % 3 ? '#f7b7c5' : '#ffd9e0', '#f0b429', i * 23)).join('') + '</g>');
const woodPlanks = (y, h, w = 780) => R(0, y, w, h, 0, '#d9a26a') + R(0, y, w, 12, 0, '#eabf8c') + [1, 2, 3, 4, 5, 6].map(i => L(`M0 ${y + i * h / 6}H${w}`, '#c38a52', 4)).join('') + [90, 310, 520, 700].map((x, i) => L(`M${x} ${y + 14 + (i % 3) * h / 6}v${h / 6 - 6}`, '#c38a52', 4)).join('');
const BG_PLAY = () => R(0, 0, 780, 1640, 0, '#fdeee4') + sakuraField(34, 780, 1380) + R(0, 0, 780, 250, 0, '#fbe3da', 'opacity=".7"') + branch(800, 262, 1) + branch(-20, 360, .7, -1) + woodPlanks(1380, 260);
const BENTO = () => E(390, 1118, 380, 20, '#00000030')
  + P('M18 26Q18 6 38 6Q48 6 48 26V1070H732V26Q732 6 742 6Q762 6 762 26V1086Q762 1112 736 1112H44Q18 1112 18 1086Z', '#2a1b22', O(6))
  + R(48, 30, 684, 1040, 0, '#f7e8c9') + [150, 330, 520, 700, 880].map(y => L(`M60 ${y}q160 -14 330 0t330 0`, '#eedcb6', 5)).join('')
  + P('M48 1070L48 1010L78 1048L108 1004L138 1048L168 1010L198 1048L228 1004L258 1048L288 1010L318 1048L348 1004L378 1048L408 1010L438 1048L468 1004L498 1048L528 1010L558 1048L588 1004L618 1048L648 1010L678 1048L708 1004L732 1040L732 1070Z', '#7fc65a') + L('M48 1070H732', '#5ea64a', 6)
  + R(40, 30, 8, 1040, 0, '#b3262e') + R(732, 30, 8, 1040, 0, '#b3262e') + L('M30 30V1084Q30 1098 46 1098H734Q750 1098 750 1084V30', '#f0b429', 3) + L('M48 1070H732', '#b3262e', 5)
  + [140, 390, 640].map(x => flower(x, 1091, .42, '#f0b429', '#2a1b22')).join('') + R(70, 1108, 60, 16, 6, '#2a1b22', O(5)) + R(650, 1108, 60, 16, 6, '#2a1b22', O(5));
const lanternStr = () => L('M-20 150Q390 250 800 150', '#1c2140', 6) + [60, 200, 390, 580, 720].map((x, i) => G(x, 190 + (i == 2 ? 28 : i == 1 || i == 3 ? 20 : 0), .62, C(0, 30, 90, '#ffb347', 'opacity=".18"') + R(-24, -44, 48, 12, 4, '#33131a') + E(0, 30, 52, 62, '#e8394a', O(5)) + E(-18, 22, 14, 44, '#ff6b7a', 'opacity=".7"') + L('M-50 12Q0 24 50 12M-50 44Q0 56 50 44', '#b8222f', 4) + R(-24, 90, 48, 12, 4, '#33131a'))).join('');
const BG_BATTLE = () => R(0, 0, 780, 1640, 0, '#232a52') + R(0, 0, 780, 500, 0, '#1b2044', 'opacity=".7"') + [[90, 60], [300, 40], [520, 90], [700, 50], [160, 420], [640, 470], [420, 360]].map(([x, y], i) => C(x, y, i % 2 ? 4 : 6, '#ffe9a8', 'opacity=".8"')).join('')
  + [[120, 700, 80], [640, 620, 110], [80, 1100, 60], [700, 1000, 70]].map(([x, y, r]) => C(x, y, r, '#f7b7c5', 'opacity=".06"')).join('') + lanternStr() + R(0, 1500, 780, 140, 0, '#3a2430') + R(0, 1500, 780, 10, 0, '#5a3a44');
const BG_TITLE = () => `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb9c9"/><stop offset=".6" stop-color="#ffd9dc"/><stop offset="1" stop-color="#ffeedd"/></linearGradient></defs>` + R(0, 0, 780, 1640, 0, 'url(#sky)') + C(610, 560, 110, '#fff8ee', 'opacity=".85"')
  + P('M-40 1380L170 1040L380 1380Z', '#9fb2d8') + P('M118 1124L170 1040L222 1124Q200 1106 188 1126Q170 1104 152 1126Q138 1106 118 1124Z', '#fff') + P('M420 1380L600 1180L800 1380Z', '#b7c6e3') + sakuraField(18, 780, 1000, 3) + branch(830, 130, 1.3) + branch(-40, 60, 1.1, -1) + woodPlanks(1380, 260);
const BG_CAFE = () => R(0, 0, 780, 1010, 0, '#f6e3c5') + sakuraField(10, 780, 900, 11).replaceAll('#f9d3d6', '#f1d6b4')
  + R(0, 0, 26, 1010, 0, '#6b4433') + R(754, 0, 26, 1010, 0, '#6b4433') + R(0, 176, 780, 26, 0, '#6b4433')
  + [0, 1, 2, 3].map(i => P(`M${i * 195 + 3} 0H${i * 195 + 192}V${150 + (i % 2) * 10}Q${i * 195 + 97} ${170 + (i % 2) * 10} ${i * 195 + 3} ${150 + (i % 2) * 10}Z`, '#3b4a7a', O(4)) + (i % 3 == 0 ? flower(i * 195 + 97, 92, .9, '#fff', '#3b4a7a') : '')).join('')
  + `<clipPath id="win"><circle cx="220" cy="500" r="168"/></clipPath><g clip-path="url(#win)">${R(40, 320, 360, 360, 0, '#ffd3c4')}${R(40, 320, 360, 150, 0, '#ffb9c6', 'opacity=".7"')}${P('M150 640L240 500L330 640Z', '#8fa6cf')}${P('M216 536L240 500L264 536Q252 528 246 538Q240 528 234 538Q226 528 216 536Z', '#fff')}${R(40, 620, 360, 80, 0, '#9fd08a')}${branch(420, 380, .62)}</g>`
  + C(220, 500, 168, 'none', `stroke="#6b4433" stroke-width="22"`) + L('M220 332V668M52 500H388', '#6b4433', 8) + L('M140 352V648M300 352V648', '#6b4433', 4)
  + R(456, 620, 290, 22, 8, '#a8693a', O(5)) + L('M480 642v40M722 642v40', '#6b4433', 8)
  + G(700, 590, 1, P('M-30 28Q-36 -18 0 -20Q36 -18 30 28Z', '#3fa7a0', O(5)) + L('M30 -2Q52 -4 44 16', INK, 5) + R(-10, -30, 20, 12, 5, '#2c8580', O(4))) + G(630, 604, 1, R(-13, -6, 26, 22, 6, '#fff', O(4))) + G(590, 604, 1, R(-13, -6, 26, 22, 6, '#fff', O(4)))
  + R(0, 990, 780, 26, 0, '#6b4433') + R(0, 1014, 780, 630, 0, '#d9d49c') + [0, 1, 2].map(i => R(i * 260, 1014, 260, 510, 0, 'none', 'stroke="#55733f" stroke-width="10"')).join('') + [...Array(24)].map((_, i) => L(`M0 ${1040 + i * 20}H780`, '#cfc98c', 2)).join('')
  + G(140, 1120, 1, E(0, 30, 104, 22, '#00000022') + L('M-60 6v30M60 6v30', '#6b4433', 14) + E(0, 0, 104, 36, '#a8693a', O(5)) + E(0, -6, 96, 30, '#c98d5b') + R(-16, -30, 32, 22, 6, '#fff', O(4)) + E(0, -30, 12, 4, '#8fbf5a'))
  + R(0, 1516, 780, 124, 0, '#4a2c2a') + R(0, 1516, 780, 8, 0, '#6b4433');
const TITLE_HERO = () => G(320, 470, 1.5, maki(4, C(0, 0, 36, '#6fb552', O(3)) + C(0, 0, 18, '#c9ecaa'))) + G(320, 236, 1.25, catSvg('mochi', 'yum')) + flower(90, 150, 1, '#f7b7c5') + flower(560, 110, .8, '#ffd9e0') + flower(580, 420, .7, '#f7b7c5');

// ---------- props ----------
const CAPCOL = ['#ff8fa5', '#6cb8ee', '#ffd45c', '#8fbf5a', '#c9b4e0', '#ff9a4d', '#3fa7a0'];
const CAP = f => C(0, 0, 112, '#fffaf4', O(7)) + P('M-112 0A112 112 0 0 1 112 0Z', f, O(7)) + L('M-112 0H112', INK, 7) + E(-42, -58, 28, 16, '#fff', 'opacity=".7" transform="rotate(-30 -42 -58)"');
const MACHINE = () => { let s = E(240, 700, 200, 16, '#00000030') + C(240, 220, 190, '#d9f1fb', O(8)); for (let i = 0; i < 15; i++) { const r = Math.sqrt(i + .5) / Math.sqrt(15) * 138, a = i * 2.4; s += G((240 + Math.cos(a) * r).toFixed(1), (228 + Math.sin(a) * r).toFixed(1), .33, CAP(CAPCOL[i % 7]), i * 47 % 360); }
  return s + L('M100 140A170 170 0 0 1 200 56', '#fff', 16, 'opacity=".8"') + R(70, 386, 340, 40, 16, '#c22a3b', O(8)) + R(56, 416, 368, 260, 34, '#e8394a', O(8)) + P('M424 450V640Q424 676 388 676H300Q392 640 392 450Z', '#c22a3b')
    + R(104, 444, 272, 64, 16, '#fff3ea', O(6)) + C(168, 592, 54, '#fff3ea', O(6)) + C(168, 592, 38, '#ffd45c', O(5)) + G(168, 592, .5, pawPath('#c98a1a')) + R(290, 548, 104, 100, 22, '#5f1022', O(6)) + R(92, 668, 44, 34, 8, '#8f1f35', O(6)) + R(344, 668, 44, 34, 8, '#8f1f35', O(6)); };
const pawPath = f => E(0, 14, 26, 22, f) + E(-28, -12, 11, 14, f) + E(-10, -28, 11, 14, f) + E(10, -28, 11, 14, f) + E(28, -12, 11, 14, f);
const coin = (x, y, s = 1) => G(x, y, s, E(0, 6, 44, 16, '#c98a1a', O(4)) + E(0, 0, 44, 16, '#ffd45c', O(4)) + E(0, 0, 30, 9, '#f0b429'));
const DECO = {
  lantern: C(200, 210, 150, '#ffd45c', 'opacity=".16"') + L('M200 20V70', INK, 6) + R(150, 66, 100, 24, 8, '#33131a', O(5)) + E(200, 200, 104, 120, '#e8394a', O(6)) + E(164, 186, 28, 86, '#ff6b7a', 'opacity=".7"') + L('M100 164Q200 190 300 164M98 216Q200 242 302 216M110 268Q200 290 290 268', '#b8222f', 6) + R(150, 310, 100, 24, 8, '#33131a', O(5)) + L('M200 334V380', '#f0b429', 8),
  scroll: R(96, 20, 208, 22, 8, '#6b4433', O(5)) + R(110, 36, 180, 320, 0, '#b3262e', O(5)) + R(126, 60, 148, 272, 0, '#fff8ee') + G(190, 150, 1.2, E(0, 0, 36, 15, '#ff7a2b', O(4)) + P('M32 0L56 -15V15Z', '#ff7a2b', O(4)) + C(-20, -3, 3.5, INK), -22) + G(214, 250, 1.1, E(0, 0, 32, 13, '#fff', O(4)) + E(4, -3, 12, 6, '#e8394a') + P('M28 0L50 -13V13Z', '#fff', O(4)) + C(-18, -3, 3.5, INK), 165) + R(96, 352, 208, 22, 8, '#6b4433', O(5)),
  maneki: () => G(200, 180, 1.05, catSvg('yuzu', 'yum')) + G(200, 180, 1.05, ACC_ART.bell + P('M70 -40Q60 -90 92 -96Q122 -92 116 -40Z', '#fffaf4', O()) + L('M84 -78v14M96 -82v14M106 -76v14', INK, 3) + G(0, 130, 1, E(0, 0, 30, 36, '#f0b429', O(5)))),
  bonsai: R(110, 290, 180, 70, 14, '#5aa9e6', O(6)) + R(98, 280, 204, 24, 10, '#3f8bc8', O(6)) + L('M200 280Q176 220 228 180T188 100', INK, 30) + L('M200 280Q176 220 228 180T188 100', '#7a4b2a', 18) + C(140, 110, 54, '#5ea64a', O(6)) + C(240, 86, 60, '#6fbf5a', O(6)) + C(280, 160, 42, '#5ea64a', O(6)) + C(186, 50, 40, '#7fc65a', O(6)),
  zabuton: E(200, 270, 170, 30, '#00000022') + P('M40 220Q200 150 360 220Q380 250 360 262Q200 320 40 262Q20 250 40 220Z', '#3fa7a0', O(6)) + P('M40 250Q200 310 360 250', 'none', O(5)) + C(200, 222, 12, '#ffd45c', O(4)) + L('M40 222l-18 -8M360 222l18 -8', '#ffd45c', 8),
  daruma: E(200, 350, 110, 16, '#00000022') + P('M200 70C290 70 330 150 330 230C330 310 280 350 200 350C120 350 70 310 70 230C70 150 110 70 200 70Z', '#e8394a', O(7)) + E(200, 190, 92, 78, '#fff3ea', O(6)) + C(162, 180, 22, '#fff', O(5)) + C(162, 180, 10, INK) + C(238, 180, 22, '#fff', O(5)) + L('M130 140Q160 120 186 146M270 140Q240 120 214 146', INK, 9) + L('M176 226Q200 240 224 226', INK, 6) + L('M150 290Q200 320 250 290M170 312Q200 328 230 312', '#f0b429', 7),
  furin: L('M200 10V60', INK, 5) + P('M120 150Q120 60 200 60Q280 60 280 150Q280 170 260 170H140Q120 170 120 150Z', '#d9f1fb', O(6)) + G(200, 120, .8, E(0, 0, 34, 15, '#ff7a2b', O(4)) + P('M30 0L54 -15V15Z', '#ff7a2b', O(4))) + L('M200 170V230', INK, 4) + R(176, 230, 48, 130, 6, '#fff3ea', O(5)) + flower(200, 300, .5, '#f7b7c5'),
};
const JAR_EMPTY = () => E(150, 356, 110, 16, '#00000025') + R(40, 70, 220, 290, 44, '#ffffff66', O(7)) + R(64, 110, 24, 150, 12, '#fff', 'opacity=".8"') + R(26, 30, 248, 54, 16, '#a8693a', O(7)) + R(110, 46, 80, 14, 7, INK) + L('M40 100Q150 124 260 100', '#e8394a', 5) + G(236, 150, 1, R(-26, -18, 52, 36, 6, '#fff3ea', O(4)), 12);
const JAR_COINS = () => { let s = ''; for (let i = 0; i < 9; i++) { const y = 334 - i * 28; s += coin(110 + (i * 37) % 50, y, 1.05) + coin(190 - (i * 23) % 40, y - 8, 1.05); } return s; };
const FRIDGE = () => P('M70 70L60 20L112 50ZM230 70L240 20L188 50Z', '#ffc4cf', O(6)) + R(50, 50, 200, 230, 30, '#ffc4cf', O(7)) + L('M50 130H250', INK, 6) + R(210, 150, 12, 60, 6, '#fff', O(4)) + R(210, 84, 12, 30, 6, '#fff', O(4)) + G(130, 210, .3, SUSHI[3](14)) + R(80, 278, 30, 14, 5, INK) + R(190, 278, 30, 14, 5, INK);
const tatami = (y = 330) => R(0, 0, 520, y, 0, '#f6e3c5') + R(0, y, 520, 520 - y, 0, '#d9d49c') + R(0, y - 8, 520, 16, 0, '#6b4433') + [...Array(8)].map((_, i) => L(`M0 ${y + 24 + i * 22}H520`, '#cfc98c', 2)).join('');
const CARDS = {
  nap: () => tatami() + R(360, 60, 120, 200, 6, '#fff8ee', O(5)) + L('M420 60V260M360 160H480', '#6b4433', 4) + G(60, 80, 1.3, DECO.zabuton).replace('#00000022', '#00000018'),
  steal: () => tatami(300) + R(250, 330, 290, 26, 8, '#a8693a', O(5)) + E(400, 322, 70, 14, '#fff', O(5)) + G(410, 200, .5, SUSHI[4](10)) + L('M330 170h50M320 200h44M334 230h40', INK, 5),
  box: () => tatami() + P('M120 260L120 460H400V260Z', '#d9a066', O(6)) + P('M120 260L70 210H170L210 260ZM400 260L450 210H350L310 260Z', '#e8b97f', O(6)) + L('M246 340v60M232 420h28M230 340h32l-16 30Z', '#8a5029', 5),
  sun: () => tatami() + R(330, 30, 170, 250, 6, '#fff8ee', O(5)) + L('M386 30V280M444 30V280M330 114H500M330 198H500', '#6b4433', 4) + P('M330 280L500 280L380 520L60 520Z', '#fff6c2', 'opacity=".75"'),
  fight: () => tatami(300) + R(70, 380, 380, 30, 10, '#a8693a', O(5)) + L('M120 410v70M400 410v70', '#6b4433', 16) + E(260, 372, 60, 12, '#fff', O(5)) + G(260, 336, .36, SUSHI[4](12)) + G(260, 250, 1.4, L('M-12 -4Q-4 -4 -4 -12M4 -12Q4 -4 12 -4M12 4Q4 4 4 12M-4 12Q-4 4 -12 4', '#e8394a', 6)),
};

// ---------- UI ----------
const plaque = (w, h) => L(`M${w / 2} 0V26`, '#e8394a', 8) + C(w / 2, 26, 9, '#e8394a', O(4)) + P(`M14 ${h - 8}V70L${w / 2} 26L${w - 14} 70V${h - 8}Q${w - 14} ${h - 4} ${w - 22} ${h - 4}H22Q14 ${h - 4} 14 ${h - 8}Z`, '#f4d6a0', O(6)) + L(`M30 ${h - 40}q${w / 4} -8 ${w / 2 - 30} 0t${w / 2 - 30} 0`, '#e9c487', 4) + C(w / 2, 50, 7, INK);
const PANEL = () => R(8, 16, 664, 880, 40, '#00000030') + R(6, 6, 668, 880, 40, '#fff8ee', O(8)) + R(22, 22, 636, 848, 28, 'none', 'stroke="#f3d9c4" stroke-width="5"');
const BTN = (f, d) => R(5, 14, 430, 92, 34, d, O(7)) + R(5, 5, 430, 88, 34, f, O(7)) + R(26, 16, 388, 20, 10, '#fff', 'opacity=".28"');
const star = (f, o) => P('M0 -56L16 -20L54 -16L26 10L34 48L0 28L-34 48L-26 10L-54 -16L-16 -20Z', f, o);
const noteArt = (col, rot) => C(0, 0, 72, col, O(7)) + C(-4, -6, 60, '#ffffff33') + G(0, 0, 1, P('M-40 0L4 -42V-18H40V18H4V42Z', '#fff', O(6)), rot);
const speaker = on => P('M-30 -12H-12L12 -32V32L-12 12H-30Z', '#fff3ea', O(6)) + (on ? L('M24 -16Q36 0 24 16M36 -28Q54 0 36 28', '#fff3ea', 6) : L('M24 -14L44 14M44 -14L24 14', '#ff8a8f', 7));

// key -> [width, height, viewBox, svg]. Sizes are the in-game pixel sizes; overrides are scaled to fit.
const RAD = [30, 42, 56, 72, 90, 110, 134], WAS_R = 40;
const ART = {};
const def = (key, w, h, vb, svg) => ART[key] = { w, h, vb, svg };
SUSHI.forEach((f, i) => def('sushi_' + i, RAD[i] * 2, RAD[i] * 2, '-100 -100 200 200', () => f(Math.min(16, 480 / RAD[i]))));
def('sushi_wasabi', WAS_R * 2, WAS_R * 2, '-100 -100 200 200', () => WASABI(11));
Object.keys(CAT_ART).forEach(id => ['cute', 'yum', 'mad', 'sleep'].forEach(m => def(`cat_${id}_${m}`, 512, 512, '0 0 512 512', () => CATWRAP(catSvg(id, m)))));
Object.entries(ACC_ART).forEach(([k, v]) => def('acc_' + k, 512, 512, '0 0 512 512', () => CATWRAP(v)));
def('bg_play', 780, 1640, '0 0 780 1640', BG_PLAY); def('bento', 780, 1140, '0 0 780 1140', BENTO); def('bg_battle', 780, 1640, '0 0 780 1640', BG_BATTLE);
def('bg_cafe', 780, 1640, '0 0 780 1640', BG_CAFE); def('bg_title', 780, 1640, '0 0 780 1640', BG_TITLE); def('title_hero', 640, 640, '0 0 640 640', TITLE_HERO);
Object.entries(DECO).forEach(([k, v]) => def('deco_' + k, 400, 400, '0 0 400 400', typeof v == 'function' ? v : () => v));
def('gacha_machine', 480, 720, '0 0 480 720', MACHINE); CAPCOL.forEach((f, i) => def('capsule_' + i, 256, 256, '-128 -128 256 256', () => CAP(f)));
def('capsule_open', 256, 256, '-128 -128 256 256', () => G(-34, 20, .8, P('M-112 0A112 112 0 0 0 112 0Z', '#fffaf4', O(8)), -20) + G(34, -30, .8, P('M-112 0A112 112 0 0 1 112 0Z', '#ff8fa5', O(8)), 24) + G(0, -10, 1, star('#ffd45c', O(5))));
def('jar_empty', 300, 380, '0 0 300 380', JAR_EMPTY); def('jar_coins', 300, 380, '0 0 300 380', JAR_COINS); def('fridge', 300, 300, '0 0 300 300', FRIDGE);
Object.entries(CARDS).forEach(([k, v]) => def('card_' + k, 520, 520, '0 0 520 520', v));
def('logo', 700, 300, '0 0 700 300', () => P('M150 60L170 10L220 50Z', '#fff8ee', O(8)) + R(20, 50, 660, 220, 60, '#00000030') + R(16, 40, 660, 220, 60, '#fff8ee', O(9)) + R(34, 58, 624, 184, 44, 'none', 'stroke="#f7b7c5" stroke-width="6"') + flower(630, 70, 1.3, '#f7b7c5') + flower(70, 240, .9, '#ffd9e0'));
def('plaque_small', 200, 170, '0 0 200 170', () => plaque(200, 170)); def('plaque_wide', 360, 170, '0 0 360 170', () => plaque(360, 170));
def('panel', 680, 900, '0 0 680 900', PANEL);
def('btn_gold', 440, 110, '0 0 440 110', () => BTN('#ffd45c', '#c98a1a')); def('btn_berry', 440, 110, '0 0 440 110', () => BTN('#b3263f', '#6e1228')); def('btn_cream', 440, 110, '0 0 440 110', () => BTN('#fff3ea', '#d9b9a4'));
def('chopsticks', 300, 300, '0 0 300 300', () => L('M290 10L40 250', INK, 20) + L('M290 10L40 250', '#e8394a', 11) + L('M70 222L40 250', '#f0b429', 11) + L('M250 6L86 262', INK, 20) + L('M250 6L86 262', '#e8394a', 11) + L('M102 236L86 262', '#f0b429', 11));
def('icon_token', 128, 128, '-64 -64 128 128', () => C(0, 4, 54, '#c98a1a', O(6)) + C(0, -2, 54, '#ffd45c', O(6)) + C(0, -2, 40, '#f0b429') + G(0, -2, .72, pawPath('#fff3ea')));
def('icon_yarn', 128, 128, '-64 -64 128 128', () => C(0, 0, 50, '#f7b7c5', O(6)) + L('M-36 -30Q10 -10 40 -30M-46 4Q0 24 46 0M-30 36Q6 10 34 34M-10 -48Q-26 0 -6 48M20 -44Q34 0 16 46', '#e58aa3', 5) + L('M36 36Q60 50 50 62', INK, 12) + L('M36 36Q60 50 50 62', '#f7b7c5', 6));
def('icon_paw_empty', 96, 96, '-48 -48 96 96', () => G(0, 4, 1, pawPath('#00000055'))); def('icon_paw_full', 96, 96, '-48 -48 96 96', () => G(0, 4, 1, E(0, 14, 26, 22, '#ffd45c', O(5)) + [[-28, -12], [-10, -28], [10, -28], [28, -12]].map(([x, y]) => E(x, y, 11, 14, '#ffd45c', O(5))).join('')));
def('icon_sound_on', 96, 96, '-48 -48 96 96', () => speaker(1)); def('icon_sound_off', 96, 96, '-48 -48 96 96', () => speaker(0));
def('icon_star_full', 128, 128, '-64 -64 128 128', () => star('#ffd45c', O(7)) + L('M-20 -14L-10 -30', '#fff', 7)); def('icon_star_empty', 128, 128, '-64 -64 128 128', () => star('#f3d9c4', O(7)));
[['left', '#ff7fa0', 0], ['down', '#5aa9e6', -90], ['up', '#7fc65a', 90], ['right', '#f0b429', 180]].forEach(([n, c, r]) => def('note_' + n, 160, 160, '-80 -80 160 160', () => noteArt(c, r)));
def('ring', 180, 180, '-90 -90 180 180', () => C(0, 0, 76, '#ffffff14', 'stroke="#fff" stroke-width="8" stroke-dasharray="22 14" stroke-linecap="round" opacity=".9"'));
def('fx_petal', 48, 48, '-24 -24 48 48', () => P('M0 20C-18 6 -16 -14 -5 -20L0 -13L5 -20C16 -14 18 6 0 20Z', '#f7b7c5'));
def('fx_sparkle', 64, 64, '-32 -32 64 64', () => P('M0 -30Q4 -4 30 0Q4 4 0 30Q-4 4 -30 0Q-4 -4 0 -30Z', '#ffe48a', O(3)));
def('fx_heart', 64, 64, '-32 -32 64 64', () => P('M0 24C-34 2 -26 -26 -8 -22Q0 -20 0 -10Q0 -20 8 -22C26 -26 34 2 0 24Z', '#e8394a', O(4)) + C(-12, -10, 4, '#fff'));
def('fx_puff', 128, 128, '-64 -64 128 128', () => C(-22, 8, 30, '#fff', O(5)) + C(20, 12, 32, '#fff', O(5)) + C(0, -18, 34, '#fff', O(5)) + C(0, 4, 30, '#fff'));
def('fx_anger', 64, 64, '-32 -32 64 64', () => G(0, 0, 1.8, L('M-12 -4Q-4 -4 -4 -12M4 -12Q4 -4 12 -4M12 4Q4 4 4 12M-4 12Q-4 4 -12 4', '#e8394a', 5)));
def('fx_zzz', 96, 96, '0 0 96 96', () => L('M10 60H34L10 88H34', '#8f1f35', 7) + L('M42 32H60L42 52H60', '#8f1f35', 6) + L('M66 10H80L66 26H80', '#8f1f35', 5));
def('fx_gift', 128, 128, '-64 -64 128 128', () => R(-44, -20, 88, 70, 10, '#ffd45c', O(6)) + R(-52, -36, 104, 30, 10, '#ffe48a', O(6)) + R(-10, -36, 20, 86, 0, '#ff7fa0', O(4)) + P('M0 -36Q-34 -70 -40 -44Q-30 -30 0 -36Q34 -70 40 -44Q30 -30 0 -36Z', '#ff7fa0', O(5)));
def('fx_bite', 160, 160, '-80 -80 160 160', () => P('M-70 -30L-48 -6L-26 -34L-4 -6L18 -34L40 -6L66 -30Q60 50 0 56Q-60 50 -70 -30Z', '#fff', O(7)));
def('speech_alert', 128, 128, '-64 -64 128 128', () => P('M-50 -50H50Q58 -50 58 -42V20Q58 28 50 28H4L-16 54V28H-50Q-58 28 -58 20V-42Q-58 -50 -50 -50Z', '#fff', O(6)) + R(-7, -38, 14, 38, 7, '#e8394a') + C(0, 14, 8, '#e8394a'));

// ---------- loader ----------
const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
const svgSrc = (a) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${a.w * 2}" height="${a.h * 2}" viewBox="${a.vb}">${a.svg()}</svg>`);
const CANV = {}, OVERRIDDEN = {};
const texScale = k => 1;
async function loadArt() {
  let man = { overrides: {} };
  let base = 'assets/';
  // assets/game/ holds the shrunk copies made by tools/optimize.py; ?raw loads the full-size source art instead
  try { const r = !/[?&]raw\b/.test(location.search) && await fetch('assets/game/index.json', { cache: 'no-store' }); if (r && r.ok) { man = await r.json(); base = 'assets/game/'; } } catch (e) { }
  if (base == 'assets/') try { const r = await fetch('assets/manifest.json', { cache: 'no-store' }); if (r.ok) man = await r.json(); } catch (e) { }
  await Promise.all(Object.keys(ART).map(async k => {
    const a = ART[k]; let im = null;
    if (man.overrides && man.overrides[k]) { im = await loadImg(base + man.overrides[k]); if (im) OVERRIDDEN[k] = 1; }
    if (!im) im = await loadImg(svgSrc(a));
    const s = texScale(k), cv = document.createElement('canvas'); cv.width = a.w * s; cv.height = a.h * s;
    if (im) {
      let src = im, sw = im.naturalWidth || cv.width, sh = im.naturalHeight || cv.height;
      while (sw > cv.width * 2 && sh > cv.height * 2) {          // halve in steps so big PNGs shrink cleanly
        const t = document.createElement('canvas'); t.width = sw = Math.ceil(sw / 2); t.height = sh = Math.ceil(sh / 2);
        const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(src, 0, 0, sw, sh); src = t;
      }
      const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, cv.width, cv.height);
    }
    CANV[k] = cv;
  }));
}
