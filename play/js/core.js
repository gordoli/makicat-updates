'use strict';
// Shared constants, save data, sound and UI helpers.
const W = 780, H = 1640;
const PTS = [0, 30, 60, 100, 150, 210, 280];           // points for making tier k
const NAMES = ['Roe', 'Cucumber roll', 'Tuna roll', 'Onigiri', 'Temari', 'Futomaki', 'Sushi boat'];
const BOX = { l: 48, r: 732, t: 430, b: 1492 }, DANGER = 500; let HOLDY = 318;
const LANE = i => W / 8 * (2 * i + 1), HITY = 1400, SPEED = 900;
const LANEKEY = ['note_left', 'note_down', 'note_up', 'note_right'], LANECOL = [0xff9fbd, 0x6cc4f5, 0xf7bd2e, 0x9bd36a];
const METER = 8;   // most paws the cat meter can show; each level sets its own length
const FAST = new URLSearchParams(location.search).has('fast');
const HOUR = FAST ? 60000 : 3600000, JAR_MS = 8 * HOUR, CARD_AWAY = 3 * HOUR;

// t:'make' {tier,n} or 'score' {n}. wasabi = chance a drop is a wasabi blocker. cat = cat that moves in on first clear.
const LEVELS = [
  { t: 'make', tier: 3, n: 3, drops: 24, meter: 6, txt: 'Make 3 onigiri' },
  { t: 'make', tier: 4, n: 1, drops: 23, meter: 6, txt: 'Make a temari' },
  { t: 'score', n: 2500, drops: 31, meter: 6, txt: 'Score 2,500' },
  { t: 'make', tier: 4, n: 2, drops: 29, meter: 7, txt: 'Make 2 temari' },
  { t: 'make', tier: 5, n: 1, drops: 36, meter: 7, txt: 'Make a futomaki', boss: 1, cat: 'pepper' },
  { t: 'make', tier: 3, n: 5, drops: 30, meter: 7, wasabi: .1, txt: 'Make 5 onigiri' },
  { t: 'score', n: 3500, drops: 40, meter: 8, wasabi: .1, txt: 'Score 3,500' },
  { t: 'make', tier: 5, n: 1, drops: 38, meter: 8, wasabi: .12, txt: 'Make a futomaki' },
  { t: 'make', tier: 4, n: 3, drops: 42, meter: 8, wasabi: .14, txt: 'Make 3 temari' },
  { t: 'make', tier: 6, n: 1, drops: 62, meter: 8, wasabi: .08, txt: 'Make a sushi boat', boss: 1, cat: 'nori' },
  { t: 'score', n: 6000, drops: 57, meter: 8, wasabi: .14, txt: 'Score 6,000' },
  { t: 'make', tier: 5, n: 2, drops: 58, meter: 8, wasabi: .16, txt: 'Make 2 futomaki', boss: 1, cat: 'tofu' },
];
// Stars come from the share of drops left over. A clear pays about what a couple of matchas do, a little more on later levels.
const starsFor = (left, drops) => left >= drops * .3 ? 3 : left >= drops * .15 ? 2 : 1, CLEAR_BONUS = 50;
const payFor = (lv, stars, score, first) => 25 + lv * 2 + stars * 10 + Math.floor(score / 200) + (first ? CLEAR_BONUS : 0);
const CATS = [
  { id: 'mochi', name: 'Mochi', rank: 'Common', desc: 'Ginger tabby, green eyes' }, { id: 'pepper', name: 'Pepper', rank: 'Common', desc: 'Grey with spots, gold eyes' },
  { id: 'nori', name: 'Nori', rank: 'Common', desc: 'Tuxedo, gold eyes' }, { id: 'tofu', name: 'Tofu', rank: 'Common', desc: 'Cream with brown points, blue eyes' },
  { id: 'udon', name: 'Udon', rank: 'Common', desc: 'Fluffy white, copper eyes' }, { id: 'miso', name: 'Miso', rank: 'Common', desc: 'Chocolate brown, green eyes' },
  { id: 'yuzu', name: 'Yuzu', rank: 'Rare', desc: 'Calico, gold eyes' }, { id: 'taro', name: 'Taro', rank: 'Rare', desc: 'Lilac with folded ears' },
  { id: 'sesame', name: 'Sesame', rank: 'Rare', desc: 'Silver tabby with tufted ears' }, { id: 'ume', name: 'Ume', rank: 'Very rare', desc: 'White with odd eyes' },
  { id: 'kiwi', name: 'Kiwi', rank: 'Very rare', desc: 'White with a cinnamon cap' }, { id: 'sakura', name: 'Sakura', rank: 'Legendary', desc: 'Pink with a petal mark' },
];
const CAT = id => CATS.find(c => c.id == id);
const RANKW = { Common: 60, Rare: 30, 'Very rare': 9, Legendary: 1 }, RANKCOL = { Common: '#4a2c2a', Rare: '#2c8580', 'Very rare': '#d9304a', Legendary: '#c98a1a' };
const BATTLECATS = ['mochi', 'pepper', 'nori', 'tofu'];
const ACCS = [['bow', 'Ribbon bow', 0], ['sakura', 'Sakura clip', 0], ['bell', 'Bell collar', 0], ['bandana', 'Bandana', 0], ['glasses', 'Round glasses', 1], ['kasa', 'Straw hat', 1], ['nigiri', 'Nigiri hat', 1], ['crown', 'Tiny crown', 1]];
const DECOS = [{ id: 'lantern', n: 'Paper lantern', x: 580, y: 330, s: .52 }, { id: 'scroll', n: 'Koi scroll', x: 486, y: 420, s: .52 }, { id: 'maneki', n: 'Lucky cat', x: 520, y: 540, s: .42 },
{ id: 'bonsai', n: 'Bonsai', x: 178, y: 1150, s: .4, floor: 1 }, { id: 'zabuton', n: 'Floor cushion', x: 590, y: 1330, s: .7 }, { id: 'daruma', n: 'Daruma', x: 598, y: 1186, s: .3, floor: 1 }, { id: 'furin', n: 'Wind chime', x: 64, y: 340, s: .46 }];

// ---------- save ----------
const SAVE = 'makicat-v1';
let saved = {}; try { saved = JSON.parse(localStorage.getItem(SAVE) || '{}') || {}; } catch (e) { }
saved = Object.assign({ level: 0, best: {}, seen: 0, lastSeen: 0, muted: 0, cleared: {} }, saved);
saved.cafe = Object.assign({ tokens: 0, cats: [], inv: [], deco: [], fridge: [], pity: 0, yarn: 0, welcomed: 0, jarFill: 0, jarT: Date.now(), jarTokDay: '', card: 0, coins: 0, up: {}, orders: 3, ordT: Date.now(), burgT: 0, econ: 0 }, saved.cafe || {});
// Items: accessories are worn in one of four slots, decorations are placed in the room.
const ITEM = id => ITEMS.find(i => i.id == id), SLOTS = ['neck', 'face', 'clip', 'head'], SLOTNAME = { head: 'Hats', face: 'Face', neck: 'Neck', clip: 'Clips' };
const itemIcon = it => it.t == 'deco' ? 'deco_' + it.id : 'ico_' + it.id;
const RAR = { common: { n: 'Common', w: 60, col: '#51C484', back: 10 }, rare: { n: 'Rare', w: 28, col: '#368AEE', back: 25 }, epic: { n: 'Epic', w: 10, col: '#AA57DB', back: 60 }, legendary: { n: 'Legendary', w: 2, col: '#FFBB32', back: 150 } };
const CATCOST = { Common: 400, Rare: 900, 'Very rare': 1800, Legendary: 4000 }, TICKET_COST = 100;
// What a cat is wearing: one item per slot. Older saves had a single accessory.
const lookOf = c => c.look || (c.acc && c.acc != 'none' ? { [(ITEM(c.acc) || {}).slot || 'head']: c.acc } : {});
const owns = id => saved.cafe.inv.includes(id) || saved.cafe.deco.includes(id);
if (saved.cafe.tix == null) saved.cafe.tix = 0;
if (!saved.cafe.room) saved.cafe.room = saved.cafe.deco.map(id => { const d = DECOS.find(x => x.id == id); return d ? { id, x: d.x, y: d.floor ? d.y : d.y + 60 } : null; }).filter(Boolean);
// Coins are the one currency. Older saves had capsule tokens and yarn: turn those into coins once.
if (!saved.cafe.econ) { const S = saved.cafe; S.coins += (S.tokens || 0) * 100 + (S.yarn || 0) * 5; S.tokens = 0; S.yarn = 0; S.econ = 1; }
const GACHA_COST = 100, ORDER_MS = HOUR / 3, ORDER_MAX = 3, BURG_GAP = 3 * HOUR, BURG_AWAY = 6 * HOUR;
// Upgrades bought in the shop. Each has three levels; cost is per level.
const UPG = [
  { id: 'tea', n: 'Tea set', d: 'Guests tip more', cost: [150, 350, 700], icon: 'jar_coins' },
  { id: 'whisk', n: 'Bamboo whisk', d: 'Matcha pays more', cost: [120, 300, 600], icon: 'icon_star_full' },
  { id: 'lock', n: 'Door lock', d: 'Burglars take less', cost: [200, 400, 800], icon: 'speech_alert' },
];
const upLv = id => (saved.cafe.up || {})[id] || 0;
const addCoins = n => { saved.cafe.coins = Math.max(0, Math.round(saved.cafe.coins + n)); store(); return saved.cafe.coins; };
// Matcha orders: guests queue up while you are busy, up to three.
const ordersNow = S => { const t = Date.now(); if (S.orders >= ORDER_MAX) { S.ordT = t; return S.orders; } const n = Math.floor((t - (S.ordT || t)) / ORDER_MS); if (n > 0) { S.orders = Math.min(ORDER_MAX, S.orders + n); S.ordT = S.orders >= ORDER_MAX ? t : S.ordT + n * ORDER_MS; } return S.orders; };
// What a burglar could take right now: a share of your coins, smaller with a better lock.
const burgStake = () => Math.min(180, Math.round(saved.cafe.coins * (.18 - .04 * upLv('lock')) / 3) * 3);
const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(saved)); } catch (e) { } };
const jarRate = S => 1 + .15 * Math.max(0, S.cats.length - 1) + Math.min(.6, .04 * (S.room || []).length);
const jarCoins = (S, f) => Math.round(f * 60 * (1 + .25 * ((S.up || {}).tea || 0)) * (1 + .1 * Math.max(0, S.cats.length - 1)));
const jarNow = S => { const t = Date.now(); S.jarFill = Math.min(1, (S.jarFill || 0) + Math.max(0, t - (S.jarT || t)) * jarRate(S) / JAR_MS); S.jarT = t; return S.jarFill; };
const today = () => new Date().toDateString();
const checkAway = () => { const t = Date.now(), away = t - (saved.lastSeen || t); if (away >= CARD_AWAY && saved.cafe.welcomed && saved.cafe.cats.length) saved.cafe.card = Math.max(saved.cafe.card || 0, Math.round(away / HOUR)); saved.lastSeen = t; store(); };
checkAway(); setInterval(() => { if (!document.hidden) { saved.lastSeen = Date.now(); store(); } }, 5000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { saved.lastSeen = Date.now(); store(); } else checkAway(); });
const cafeAlert = () => saved.cafe.welcomed && (jarNow(saved.cafe) >= 1 || saved.cafe.card > 0);
const addCat = id => { const S = saved.cafe; if (S.cats.some(c => c.id == id)) return false; S.cats.push({ id, acc: 'none', fed: 0 }); return true; };

// ---------- sound (all synthesised) ----------
let AC = null, master = null;
window.__clock = null;   // test hook: bots can supply a virtual clock
const pc = () => window.__clock ? window.__clock() : performance.now() / 1000;
const audio = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = saved.muted ? 0 : .9; master.connect(AC.destination); } catch (e) { } } if (AC && AC.state == 'suspended') AC.resume(); };
// Safari only allows sound, sharing and pasting once a finger has lifted, so buttons that need those wait for it.
let fingerDown = false; ['touchstart', 'mousedown'].forEach(e => addEventListener(e, () => { fingerDown = true; }, { capture: true, passive: true })); ['touchend', 'touchcancel', 'mouseup'].forEach(e => addEventListener(e, () => { fingerDown = false; if (AC && AC.state != 'running') audio(); }, { capture: true, passive: true }));
const lifted = () => !fingerDown ? Promise.resolve() : new Promise(r => ['touchend', 'touchcancel', 'mouseup'].forEach(e => addEventListener(e, () => r(), { once: true, capture: true })));
const setMuted = m => { saved.muted = m ? 1 : 0; store(); if (master) master.gain.value = m ? 0 : .9; };
const now = () => AC ? AC.currentTime : 0;
function tone(f, t, d, type = 'sine', v = .2, f2) { if (!AC) return; t = Math.max(AC.currentTime, t); const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .03); }
function noise(t, d, v = .15, hp = 3000) { if (!AC) return; t = Math.max(AC.currentTime, t); const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++)a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; s.buffer = b; g.gain.value = v; s.connect(f).connect(g).connect(master); s.start(t); }
const YO = [262, 294, 349, 392, 440, 523, 587, 698, 784];   // Japanese "yo" pentatonic
const pluck = (f, t, v = .1) => { tone(f, t, .5, 'triangle', v); tone(f * 2, t, .12, 'sine', v * .4); };
// The game fills the screen edge to edge. safeTop() is how far (in game units) the top HUD must move down to clear a notch or Dynamic Island.
const safeTop = () => { try { const r = GAME.canvas.getBoundingClientRect(), inset = document.getElementById('sat').offsetHeight; return Phaser.Math.Clamp((inset - r.top) / (r.height / H) - 8, 0, 96); } catch (e) { return 0; } };
// Any strip the art doesn't reach (taller or shorter phones) takes the colour of the scene's backdrop instead of a flat border.
const setBars = key => { try { const cv = CANV[key], x = cv.getContext('2d'), px = y => { const d = x.getImageData(cv.width >> 1, y, 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; }; document.body.style.background = `linear-gradient(${px(2)} 0 50%, ${px(cv.height - 3)} 50% 100%)`; } catch (e) { } };
// Native plugins, present only inside the iPhone app (Capacitor).
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()), PLUG = NATIVE ? window.Capacitor.Plugins : {};
const buzz = ms => { try { if (saved.muted) return; if (PLUG.Haptics) PLUG.Haptics.impact({ style: ms >= 28 ? 'MEDIUM' : 'LIGHT' }); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } };
const sfx = {
  drop: () => { tone(520, now(), .09, 'triangle', .16, 300); noise(now(), .03, .04); },
  merge: t => { const f = YO[Math.min(8, t + 1)]; pluck(f, now(), .2); pluck(f * 1.5, now() + .07, .14); },
  combo: n => pluck(YO[Math.min(8, 3 + n)] * 2, now() + .1, .12),
  meow: () => { tone(700, now(), .16, 'sawtooth', .1, 1100); tone(1100, now() + .15, .3, 'sawtooth', .1, 520); },
  hit: (l, p) => pluck([523, 587, 698, 784][l] * (p ? 2 : 1), now(), p ? .16 : .12),
  miss: () => tone(140, now(), .16, 'square', .1, 70),
  win: () => [0, 2, 4, 5, 7].forEach((n, i) => pluck(YO[n] * 2, now() + i * .09, .16)),
  lose: () => [5, 3, 1, 0].forEach((n, i) => tone(YO[n], now() + i * .16, .3, 'triangle', .15)),
  chomp: () => { noise(now(), .14, .3, 600); tone(200, now(), .16, 'square', .14, 60); },
  tap: () => tone(660, now(), .05, 'triangle', .1),
  crank: () => [0, 1, 2].forEach(i => { noise(now() + i * .11, .03, .14, 2000); tone(900 - i * 120, now() + i * .11, .04, 'square', .05); }),
  puff: () => noise(now(), .2, .12, 900),
  coin: () => { tone(1320, now(), .08, 'square', .06); tone(1760, now() + .07, .2, 'square', .06); },
  charge: i => { pluck(YO[Math.min(8, i + 1)] * 2, now(), .1 + i * .015); noise(now(), .12, .05, 5000); },   // light gathering, one step higher each time
  reveal: l => { tone(150, now(), .4, 'sine', .4, 45); noise(now(), .3, .16, 1800); [[0, 2, 4], [0, 2, 4, 5], [0, 2, 4, 5, 7], [0, 2, 4, 5, 7, 5, 7, 8]][l].forEach((n, i) => pluck(YO[n] * 2, now() + .06 + i * .085, .15)); if (l == 3) for (let i = 0; i < 9; i++) tone(2000 + Math.random() * 1600, now() + .8 + i * .09, .25, 'sine', .035); },
  taiko: t => { tone(150, t, .18, 'sine', .5, 45); },
};
// Petal Hop shares the effects mixer and only plays on the title and cafe screens.
const homeMusic = { buffer: null, loading: false, failed: false, source: null };
window.addEventListener('pointerdown', audio, { capture: true, once: true });
function stopHomeMusic() {
  if (!homeMusic.source) return;
  const { source, gain } = homeMusic.source;
  gain.gain.cancelScheduledValues(now());
  gain.gain.setTargetAtTime(0, now(), .025);
  source.stop(now() + .15);
  homeMusic.source = null;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stopHomeMusic(); });
function bgmTick(mode = 'play') {
  if (mode !== 'home' || document.hidden || saved.muted) stopHomeMusic();
  if (!AC || saved.muted || document.hidden || mode === 'battle') return;
  if (mode !== 'home' || homeMusic.failed) return calmTick();
  if (homeMusic.source || homeMusic.loading) return;
  if (!homeMusic.buffer) {
    homeMusic.loading = true;
    fetch('assets/game/Petal-Hop.wav')
      .then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })
      .then(bytes => AC.decodeAudioData(bytes))
      .then(buffer => { homeMusic.buffer = buffer; })
      .catch(() => { homeMusic.failed = true; })
      .finally(() => { homeMusic.loading = false; });
    return;
  }
  const source = AC.createBufferSource(), gain = AC.createGain();
  source.buffer = homeMusic.buffer;
  source.loop = true;
  source.connect(gain).connect(master);
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(.24, now() + .18);
  source.start();
  homeMusic.source = { source, gain };
}

const BGM = { next: 0, i: 0, pat: [0, 2, 4, -1, 5, 4, 2, -1, 0, 2, 4, 7, 5, -1, 4, -1, 2, 4, 5, -1, 7, 5, 4, -1, 2, 0, 2, 4, 2, -1, 0, -1] };
const calmTick = () => { if (!AC || saved.muted) return; const t = pc(); if (t < BGM.next) return; BGM.next = Math.max(t, BGM.next) + .34; if (BGM.next < t) BGM.next = t + .34; const n = BGM.pat[BGM.i++ % BGM.pat.length]; if (n >= 0) pluck(YO[n], now() + .02, .035); if (BGM.i % 8 == 1) tone(YO[0] / 2, now() + .02, 1.2, 'sine', .04); };

// ---------- UI helpers ----------
const FONT = '"Mochiy Pop One","Hiragino Maru Gothic ProN","Arial Rounded MT Bold",system-ui,sans-serif';
const mkTx = sc => (x, y, s, c, o = {}) => sc.add.text(x, y, '', { fontFamily: FONT, fontSize: s + 'px', color: c, align: 'center', ...o }).setOrigin(.5);
const stop = ev => ev && ev.stopPropagation && ev.stopPropagation();
function mkBtn(sc, arr, x, y, w, label, kind, cb, o = {}) {
  const depth = o.depth ?? 62, size = o.size ?? 34, h = o.h ?? 104;
  const r = sc.add.nineslice(x, y, 'btn_' + kind, null, w / (h / 110), 110, 46, 46, 0, 0).setScale(h / 110).setDepth(depth).setInteractive({ useHandCursor: true });
  const t = mkTx(sc)(x, y - 5, size, kind == 'berry' ? '#fff3ea' : '#4a2c2a').setText(label).setDepth(depth + 1);
  r.on('pointerdown', (p, lx, ly, ev) => { stop(ev); audio(); sfx.tap(); sc.tweens.add({ targets: [r, t], scaleX: '*=.95', scaleY: '*=.95', duration: 60, yoyo: true }); cb(); });
  arr && arr.push(r, t); return { r, t, press: cb };
}
function mkPanel(sc, arr, x, y, w, h, depth = 60, dim = .55) {
  const d = sc.add.rectangle(W / 2, H / 2, W, H, 0x33131a, dim).setDepth(depth).setInteractive();
  const p = sc.add.nineslice(x, y, 'panel', null, w, h, 70, 70, 70, 70).setDepth(depth);
  sc.tweens.add({ targets: p, scaleX: { from: .9, to: 1 }, scaleY: { from: .9, to: 1 }, duration: 180, ease: 'Back.out' });
  arr.push(d, p); return p;
}
// A cat is a container: body image + accessory image, both 512x512 with paws at the container origin.
function catSprite(sc, cat, mood, x, y, scale = .5, opt = {}) {
  const body = sc.add.image(0, 0, `cat_${cat.id}_${mood}`).setOrigin(.5, .93), accs = SLOTS.map(() => sc.add.image(0, 0, 'acc_bow').setOrigin(.5, .93).setVisible(false));
  // The rig is what moves: it squashes and hops around the paws, so position, size and flipping on the outer container stay free for the scene.
  const rig = sc.add.container(0, 0, [body, ...accs]), kids = [rig]; let shadow = null;
  if (opt.shadow) { shadow = sc.add.ellipse(0, 4, 300, 64, 0x4a2c2a, .22); kids.unshift(shadow); }
  const c = sc.add.container(x, y, kids).setScale(scale); c.cat = cat; c.mood = mood; c.body_ = body; c.rig = rig;
  const tw = o => sc.tweens.add(o), alive = () => c.active && rig.active, R = Phaser.Math.Between, mine = [];
  // one tween at a time per property, always starting from rest, so overlapping moves can't leave the cat stuck mid-hop or tilted
  let yT = null, aT = null; const ty = o => { if (yT) yT.stop(); rig.y = 0; return yT = tw({ targets: rig, ...o }); }, ta = o => { if (aT) aT.stop(); rig.angle = 0; return aT = tw({ targets: rig, ...o }); };
  const tex = m => body.setTexture(`cat_${c.cat.id}_${m}`);
  c.setMood = m => { c.mood = m; tex(m); breathe(); return c; };
  c.setAcc = a => {   // a look ({slot: id}) or a single accessory id
    const look = a && typeof a == 'object' ? a : lookOf({ acc: a });
    SLOTS.forEach((sl, i) => { const id = look[sl], im = accs[i], it = id && ITEM(id); if (!id || !sc.textures.exists('acc_' + id)) return im.setVisible(false); im.setTexture('acc_' + id).setVisible(true);
      if (im.postFX) { im.postFX.clear(); if (it && it.glow) { const g = im.postFX.addGlow(parseInt(it.glow.slice(1), 16), 3, 0, false, .1, 12); mine.push(tw({ targets: g, outerStrength: 6, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.inOut' })); } } });
    return c; };
  // breathing: slow and deep asleep, quick and light awake
  let br = null; const breathe = () => {
    if (br) br.stop(); rig.setScale(1); const nap = c.mood == 'sleep';
    br = tw({ targets: rig, scaleY: nap ? 1.05 : 1.028, scaleX: nap ? .975 : .988, duration: nap ? 1500 : R(820, 1000), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  };
  // blinking: borrow the closed-eye face for a moment
  const blink = () => { if (!alive()) return; if (c.mood == 'cute' && !c.busy) { tex('sleep'); sc.time.delayedCall(110, () => { if (alive() && c.mood == 'cute') tex('cute'); }); if (Math.random() < .25) sc.time.delayedCall(260, () => { if (alive() && c.mood == 'cute') { tex('sleep'); sc.time.delayedCall(100, () => alive() && c.mood == 'cute' && tex('cute')); } }); } mine.push(sc.time.delayedCall(R(1800, 4600), blink)); };
  mine.push(sc.time.delayedCall(R(600, 3000), blink));
  // now and then: a head tilt or a happy wiggle
  const fidget = () => {
    if (!alive()) return;
    if (!c.busy && !c.act && c.mood != 'sleep' && !opt.still) {
      const r = Math.random();
      if (r < .2) ta({ angle: R(0, 1) ? 7 : -7, duration: 260, yoyo: true, hold: R(300, 800), ease: 'Sine.inOut' });
      else if (r < .34) c.wiggle(); else if (r < .5) c.look(); else if (r < .64) c.lick(); else if (r < .78) c.stretch();
      else if (r < .9) c.pounce(); else if (r < .96) c.yawn(); else c.spin();
    }
    mine.push(sc.time.delayedCall(R(2200, 5200), fidget));
  };
  mine.push(sc.time.delayedCall(R(1500, 6000), fidget));
  const sh = (s, d) => shadow && tw({ targets: shadow, scaleX: s, scaleY: s, alpha: .22 * s, duration: d, yoyo: true, ease: 'Quad.out' });
  c.hop = (h = 60, d = 170) => { if (!alive()) return c; ty({ y: -h, duration: d, yoyo: true, ease: 'Quad.out' }); sh(.7, d); sc.time.delayedCall(d * 2, () => alive() && c.squash(.1, 90)); return c; };
  c.squash = (amt = .12, d = 110) => { if (!alive()) return c; if (br) br.stop(); rig.setScale(1); tw({ targets: rig, scaleY: 1 - amt, scaleX: 1 + amt * .8, duration: d, yoyo: true, ease: 'Quad.out', onComplete: () => alive() && breathe() }); return c; };
  c.wiggle = () => { if (!alive()) return c; ta({ angle: { from: -6, to: 6 }, duration: 110, yoyo: true, repeat: 2, ease: 'Sine.inOut', onComplete: () => alive() && rig.setAngle(0) }); return c; };
  c.munch = (n = 4) => { for (let i = 0; i < n; i++) sc.time.delayedCall(i * 190, () => c.squash(.08, 80)); return c; };
  // More things a cat does on its own. Each one borrows a face or bends the rig, then settles back.
  const face = (m, ms) => { if (c.mood != 'cute') return; tex(m); sc.time.delayedCall(ms, () => { if (alive() && c.mood == 'cute') tex('cute'); }); };
  const bend = o => { if (br) br.stop(); rig.setScale(1); tw({ targets: rig, ease: 'Sine.inOut', onComplete: () => alive() && breathe(), ...o }); };
  c.look = () => { if (!alive()) return c; tw({ targets: rig, scaleX: .2, duration: 90, yoyo: true, onYoyo: () => { body.toggleFlipX(); accs.forEach(a => a.toggleFlipX()); } }); return c; };   // turns to face the other way
  c.lick = () => { if (!alive()) return c; face('yum', 760); c.munch(3); return c; };
  c.stretch = () => { if (!alive()) return c; bend({ scaleX: 1.16, scaleY: .88, duration: 420, hold: 420, yoyo: true }); return c; };
  c.yawn = () => { if (!alive()) return c; face('sleep', 1250); bend({ scaleX: .94, scaleY: 1.12, duration: 520, hold: 200, yoyo: true }); return c; };
  c.pounce = () => { if (!alive()) return c; bend({ scaleX: 1.14, scaleY: .84, duration: 200, hold: 420, yoyo: true }); ta({ angle: { from: -3, to: 3 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => alive() && rig.setAngle(0) }); sc.time.delayedCall(830, () => alive() && !c.busy && c.hop(90, 190)); return c; };
  c.spin = (h = 110, d = 280) => { if (!alive()) return c; ty({ y: -h, duration: d, yoyo: true, ease: 'Quad.out' }); ta({ angle: { from: 0, to: 360 }, duration: d * 2, ease: 'Sine.inOut', onComplete: () => alive() && rig.setAngle(0) }); sh(.6, d); sc.time.delayedCall(d * 2, () => alive() && c.squash(.14, 100)); return c; };
  c.groove = left => { if (!alive()) return c; ta({ angle: left ? -6 : 6, duration: 130, yoyo: true, ease: 'Sine.out' }); return c; };   // one sway, for dancing to a beat
  // a bouncy walk: little hops for as long as the move lasts
  c.walk = ms => { if (!alive()) return c; c.busy = 1; const n = Math.max(1, Math.round(ms / 300)), d = ms / n / 2; ty({ y: -26, duration: d, yoyo: true, repeat: n - 1, ease: 'Quad.out' }); ta({ angle: { from: -4, to: 4 }, duration: d * 2, yoyo: true, repeat: Math.max(0, Math.floor(n / 2) - 1), ease: 'Sine.inOut', onComplete: () => { if (alive()) { rig.setAngle(0); c.busy = 0; c.squash(.07, 90); } } }); if (shadow) tw({ targets: shadow, scaleX: .82, scaleY: .82, duration: d, yoyo: true, repeat: n - 1 }); return c; };
  c.once('destroy', () => { if (br) br.stop(); mine.forEach(t => t && t.remove && t.remove()); sc.tweens.killTweensOf(rig); if (shadow) sc.tweens.killTweensOf(shadow); });
  c.setAcc(lookOf(cat)); c.setSize(300, 420); breathe(); return c;
}
// Soft light for reveals, painted once: a round glow and a fan of fading rays. White, so each use tints it.
function revealTex(sc) {
  if (sc.textures.exists('fx_glow')) return; const N = 512, c = N / 2;
  const mk = (key, paint) => { const t = sc.textures.createCanvas(key, N, N), x = t.getContext(), g = x.createRadialGradient(c, c, 0, c, c, c); [[0, 1], [.25, .62], [.55, .2], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; paint(x); t.refresh(); };
  mk('fx_glow', x => x.fillRect(0, 0, N, N));
  mk('fx_rays', x => { for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, w = k % 2 ? .07 : .14; x.beginPath(); x.moveTo(c, c); x.arc(c, c, c, a - w, a + w); x.closePath(); x.fill(); } });
}
function petals(sc, depth = .5, freq = 900) {
  return sc.add.particles(0, 0, 'fx_petal', { x: { min: -40, max: W }, y: -30, lifespan: 11000, speedY: { min: 90, max: 170 }, speedX: { min: 10, max: 60 }, rotate: { start: 0, end: 540 }, scale: { min: .5, max: 1 }, alpha: { start: .9, end: .5 }, frequency: freq }).setDepth(depth);
}
function burst(sc, x, y, key, n = 8, spread = 60, depth = 20, tint) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = spread * (.5 + Math.random()), s = sc.add.image(x, y, key).setDepth(depth).setScale(.3 + Math.random() * .5); if (tint != null) s.setTint(tint); sc.tweens.add({ targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 20, alpha: 0, angle: Math.random() * 180, duration: 420 + Math.random() * 260, ease: 'Quad.out', onComplete: () => s.destroy() }); }
}
function floatTx(sc, x, y, s, col = '#fff3ea', size = 34, depth = 25) { const t = mkTx(sc)(x, y, size, col, { stroke: '#4a2c2a', strokeThickness: 8 }).setText(s).setDepth(depth); sc.tweens.add({ targets: t, y: y - 80, alpha: 0, duration: 900, ease: 'Quad.out', onComplete: () => t.destroy() }); }
// Dev helper: save a PNG of the canvas to docs/shots (only works with serve.py).
window.shot = (name, dir = 'shots') => new Promise(res => { GAME.renderer.snapshot(im => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); c.toBlob(b => fetch(`/shot?name=${name}&dir=${dir}`, { method: 'POST', body: b }).then(() => res(name), () => res('failed'))); }); if (document.hidden || !GAME.loop.running) st(1); });
// Dev helper: advance the game by hand (hidden tabs throttle timers).
let stT = 0; window.st = (n = 60) => { stT = Math.max(stT, performance.now()); for (let i = 0; i < n; i++) { stT += 16.6; GAME.step(stT, 16.6); } };
