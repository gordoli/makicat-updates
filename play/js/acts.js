'use strict';
// What the cats get up to while the cafe is open: waiting on guests, whisking matcha, sweeping, chasing yarn, climbing, reading, napping.
// Each act is a short script. It owns its props, tweens and timers, so it can be dropped cleanly at any moment (a burglar, say).
const FLOOR = { x0: 110, x1: 640, y0: 1290, y1: 1470 }, COUNTER = { x: -366, y: 932, top: 893 }, SHELF = { y: 548, xs: [560, 712] }, CUSHION = { x: 1236, y: 1046 }, PICKUP = { x: -40, y: 1250 };
const DECO_BED = ['zabuton', 'wicker_nest'], DECO_NAP = ['moon_nap', 'mandarin_kotatsu', 'cloud_castle', 'picnic_basket'], DECO_FOOD = ['fish_biscuit_bowl', 'sakura_buns', 'taiyaki_plate', 'hanami_dango', 'strawberry_milk', 'sakura_parfait', 'sushi_feast', 'ramen_cart', 'paw_matcha', 'milk_bread_cat'], DECO_MUSIC = ['petal_piano', 'seaside_radio', 'furin'];
const rnd = (a, b) => Phaser.Math.Between(a, b), INKC = 0x4a2c2a;
Object.assign(Cafe.prototype, {
  // anything made inside fn belongs to the room, not to the fixed buttons and pop-ups
  inRoom(fn) { const w = this.wAdd; this.wAdd = 1; try { return fn(); } finally { this.wAdd = w; } },
  base(c) { return c.fed ? 'yum' : 'cute'; },
  idle(c) {
    const sp = this.spr.get(c); if (!sp || !sp.active || sp.act) return; if (this.B) return this.later(c, 1500);
    const few = this.S.cats.length < 3 ? .35 : 1, wide = this.roomWidth > W, busy = k => this.acts.some(a => a.kind == k), mate = this.freeCat(c), decos = this.decoLayer.filter(d => d.active && d.pl.y > 1200);
    const menu = [['serve', 6, !busy('serve') && (this.strays().length || mate)], ['yarn', 3, !busy('yarn')], ['sweep', 3, !busy('sweep')], ['shelf', 2, wide && !busy('shelf') && this.shelfSpot() != null], ['chat', 3, mate], ['deco', 3, decos.length && !busy('deco')], ['brew', 4 * few, wide && !busy('brew')], ['cushion', 3 * few, wide && !busy('cushion')], ['nap', 1.5, 1], ['stroll', 2, 1]].filter(m => m[2] && m[0] != sp.lastAct);
    let v = Math.random() * menu.reduce((n, m) => n + m[1], 0), k = menu[menu.length - 1][0]; for (const m of menu) if ((v -= m[1]) < 0) { k = m[0]; break; }
    this.start(k, c);
  },
  // the roomiest of a few random places, so cats don't pile up in front of each other
  spot(sp, x0 = FLOOR.x0, x1 = FLOOR.x1, pad = 0) {
    let best = null, far = -1; const others = [...this.spr.values(), ...this.acts.map(a => a.guest).filter(Boolean)].filter(o => o.active && o != sp).map(o => o.goal || o);
    for (let i = 0; i < 14; i++) { const p = { x: rnd(x0, x1), y: rnd(FLOOR.y0, FLOOR.y1) }, d = Math.min(999, ...others.map(o => Math.hypot(Math.max(0, Math.abs(o.x - p.x) - pad), (o.y - p.y) * .8))); if (d > far) { far = d; best = p; } } return best;
  },
  // where to settle: in view while there is room for everyone, and further along the room once it fills up
  zone() { const n = this.S.cats.length; return this.roomWidth > W && n > 4 && Math.random() < 1 - 4.5 / n ? (Math.random() < .5 ? -740 : 790) : 0; },
  home(sp) { const o = this.zone(); return this.spot(sp, FLOOR.x0 + o, FLOOR.x1 + o); },
  later(c, ms = rnd(500, 2200)) { this.time.delayedCall(ms, () => this.idle(c)); },
  strays() { return CATS.filter(c => !this.S.cats.some(o => o.id == c.id)); },
  freeCat(not) { return this.S.cats.find(c => c != not && this.spr.get(c) && this.spr.get(c).active && !this.spr.get(c).act); },
  shelfSpot() { const free = SHELF.xs.filter(x => !this.S.room.some(r => Math.abs(r.x - x) < 120 && r.y > 400 && r.y < 720)); return free.length ? free[Math.random() * free.length | 0] : null; },
  start(kind, c) {
    const a = { kind, cats: [], props: [], tws: [], tms: [] }, sp = this.claim(a, c); sp.lastAct = kind; sp.goal = null; this.acts.push(a);
    this['act_' + kind](a, c, sp).then(() => this.stop(a)); return a;
  },
  claim(a, c) { const sp = this.spr.get(c); a.cats.push(c); sp.act = a; return sp; },
  // Ends an act, finished or not: props go, cats are put back on their feet on the floor and soon find something else to do.
  stop(a) {
    if (a.over) return; a.over = 1; this.acts = this.acts.filter(o => o != a); a.tws.forEach(t => t.remove()); a.tms.forEach(t => t.remove()); a.props.forEach(o => o.destroy());
    a.cats.forEach(c => { const sp = this.spr.get(c); if (!sp || !sp.active) return; sp.act = sp.goal = null; if (sp.y < 1280) sp.y = rnd(FLOOR.y0, FLOOR.y1); sp.setScale(Math.sign(sp.scaleX) * .34, .34).setDepth(this.dy(sp.y)); if (sp.mood != 'mad' || !this.B) sp.setMood(this.base(c)); this.later(c); });
  },
  stopActs() { [...this.acts].forEach(a => this.stop(a)); },
  // ---------- building blocks ----------
  prop(a, fn) { const o = this.inRoom(fn); a.props.push(o); return o; },
  tw(a, cfg) { return new Promise(r => a.tws.push(this.tweens.add({ ...cfg, onComplete: () => r() }))); },
  ms(a, t) { return new Promise(r => a.tms.push(this.time.delayedCall(t, r))); },
  turn(sp, x) { sp.scaleX = Math.abs(sp.scaleX) * (x < sp.x ? -1 : 1); },
  go(a, sp, x, y, pace = 5) { sp.goal = { x, y }; const d = Math.max(350, Math.hypot(x - sp.x, y - sp.y) * pace); this.turn(sp, x); sp.walk(d); return this.tw(a, { targets: sp, x, y, duration: d, ease: 'Sine.inOut', onUpdate: () => sp.setDepth(this.dy(sp.y)) }); },
  // a jump from one level to another; depth changes at the top of the arc, so the cat can land behind things
  leap(a, sp, x, y, depth, scale = .34, high = 120) {
    const x0 = sp.x, y0 = sp.y, s0 = Math.abs(sp.scaleX), d = 420 + Math.abs(y - y0) * .35, o = { t: 0 }; this.turn(sp, x); const dir = Math.sign(sp.scaleX); sp.squash(.14, 90);
    return this.tw(a, { targets: o, t: 1, duration: d, delay: 150, ease: 'Sine.inOut', onUpdate: () => { const t = o.t, s = s0 + (scale - s0) * t; sp.setPosition(x0 + (x - x0) * t, y0 + (y - y0) * t - Math.sin(t * Math.PI) * high).setScale(dir * s, s); if (t > .5) sp.setDepth(depth); } }).then(() => sp.squash(.12, 100));
  },
  puff(x, y, key = 'fx_heart', scale = .6, rise = 70) { this.inRoom(() => { const h = this.add.image(x, y, key).setDepth(30).setScale(scale); this.tweens.add({ targets: h, y: y - rise, x: x + rnd(-14, 14), alpha: 0, duration: 1000, ease: 'Sine.out', onComplete: () => h.destroy() }); }); },
  note(x, y) { this.inRoom(() => { const t = this.T(x, y, 40, '#8f1f35', { stroke: '#fff3ea', strokeThickness: 7 }).setText(Math.random() < .5 ? '♪' : '♫').setDepth(30); this.tweens.add({ targets: t, y: y - 90, x: x + rnd(-40, 40), angle: rnd(-20, 20), alpha: 0, duration: 1300, onComplete: () => t.destroy() }); }); },
  async sleepFor(a, sp, n) { sp.setMood('sleep'); for (let i = 0; i < n && sp.mood == 'sleep'; i++) { this.puff(sp.x + 46, sp.y - 130, 'fx_zzz', .55, 60); await this.ms(a, 1500); } },
  // a little lacquer tray with an order on it; order 0 to 4 is sushi, 5 is matcha
  dish(order, tray = true) {
    const g = this.add.graphics(), kids = [g]; if (tray) { g.fillStyle(0x8f1f35).fillEllipse(0, 20, 96, 26); g.lineStyle(5, INKC).strokeEllipse(0, 20, 96, 26); }
    if (order == 5) this.bowl(g, 0, 10); else { const im = this.add.image(0, -6, 'sushi_' + order); im.setScale(62 / Math.max(im.width, im.height)); kids.push(im); } return this.add.container(0, 0, kids);
  },
  bowl(g, x, y) { g.fillStyle(0x3c5a4a).lineStyle(5, INKC); g.beginPath(); g.arc(x, y - 22, 29, 0, Math.PI); g.closePath(); g.fillPath(); g.strokePath(); g.fillStyle(0xa6cf6a).fillEllipse(x, y - 22, 58, 18); g.strokeEllipse(x, y - 22, 58, 18); },
  // ---------- the acts ----------
  async act_stroll(a, c, sp) { const p = this.home(sp); await this.go(a, sp, p.x, p.y, 6); await this.ms(a, rnd(300, 900)); },
  async act_nap(a, c, sp) { if (Math.random() < .5) { const p = this.home(sp); await this.go(a, sp, p.x, p.y, 6); } await this.sleepFor(a, sp, rnd(2, 4)); sp.setMood(this.base(c)).stretch(); await this.ms(a, 1300); },
  // A guest comes in, sits down and orders; your cat fetches it from the counter; the guest eats up and leaves a tip.
  async act_serve(a, c, sp) {
    const st = this.strays(), seat = this.spot(sp, 140, 450, 120), order = rnd(0, 5), pal = st.length ? null : this.freeCat(c), far = this.roomWidth > W;
    const mat = this.prop(a, () => this.add.image(seat.x, seat.y + 16, 'deco_zabuton').setDepth(9.9).setAlpha(0)); mat.setScale(190 / mat.width); this.tw(a, { targets: mat, alpha: 1, duration: 300 });
    let g; if (pal) g = this.claim(a, pal); else {
      const id = st[Math.random() * st.length | 0].id; g = this.prop(a, () => catSprite(this, { id, acc: 'none' }, 'cute', far ? 1640 : W + 120, seat.y, .32, { shadow: true })); g.act = a; a.guest = g;
      g.setInteractive(new Phaser.Geom.Rectangle(-10, -200, 320, 440), Phaser.Geom.Rectangle.Contains); g.on('pointerdown', (p, x, y, ev) => { stop(ev); audio(); if (this.panel.length || this.busy || this.decoMode) return; g.wiggle(); sfx.meow(); this.puff(g.x, g.y - 160); });
    }
    const away = seat.x < 300 ? 1 : -1; await Promise.all([this.go(a, g, seat.x, seat.y, 3), this.go(a, sp, seat.x + away * 150, seat.y + 20, 5)]); this.turn(sp, g.x); this.turn(g, sp.x); sp.hop(40); await this.ms(a, 350);
    const say = this.prop(a, () => { const b = this.add.graphics(); b.fillStyle(0xfffaf0).lineStyle(5, INKC); b.fillTriangle(-12, 44, 12, 44, 0, 68); b.lineBetween(-12, 44, 0, 68); b.lineBetween(12, 44, 0, 68); b.fillCircle(0, 0, 48); b.strokeCircle(0, 0, 48); b.fillRect(-10, 40, 20, 8); return this.add.container(g.x, g.y - 232, [b, this.dish(order, false)]).setDepth(29).setScale(0); });
    await this.tw(a, { targets: say, scale: 1, duration: 260, ease: 'Back.out' }); await this.ms(a, 700); sp.squash(.1, 90);
    await this.go(a, sp, far ? PICKUP.x : 60, PICKUP.y + 50, 3.4); await this.ms(a, 450);
    const tray = this.prop(a, () => this.dish(order).setScale(2.7)); sp.rig.add(tray); tray.setPosition(0, -70); sp.hop(26); await this.ms(a, 350);
    await this.go(a, sp, seat.x + away * 130, seat.y + 20, 3.8); this.turn(sp, g.x); await this.ms(a, 200); tray.destroy();
    const food = this.prop(a, () => this.dish(order).setPosition(sp.x, sp.y - 40).setDepth(this.dy(g.y) + .4)); this.tw(a, { targets: say, scale: 0, duration: 160 }); await this.tw(a, { targets: food, x: g.x, y: g.y - 12, duration: 320, ease: 'Quad.out' });
    g.setMood('yum').munch(6); sp.wiggle(); for (let i = 0; i < 3; i++) { await this.ms(a, 430); if (food.list[1]) food.list[1].setScale(food.list[1].scale * .72); } food.setVisible(false); for (let i = 0; i < 3; i++) this.puff(g.x + (i - 1) * 45, g.y - 150 - i * 10); g.hop(50); await this.ms(a, 500);
    const coin = this.prop(a, () => this.add.image(g.x, g.y - 90, 'icon_token').setScale(.36).setDepth(28)), from = { x: g.x, y: g.y - 90 }, o = { t: 0 };
    await this.tw(a, { targets: o, t: 1, duration: 620, ease: 'Sine.in', onUpdate: () => coin.setPosition(from.x + (712 - from.x) * o.t, from.y + (1080 - from.y) * o.t - Math.sin(o.t * Math.PI) * 190).setAngle(o.t * 360) });
    coin.setVisible(false); this.inRoom(() => burst(this, 712, 1070, 'fx_sparkle', 6, 60, 28)); sp.hop(60);
    if (!pal) { await this.ms(a, 300); await this.go(a, g, far ? 1640 : W + 120, seat.y, 2.6); } await this.tw(a, { targets: mat, alpha: 0, duration: 250 });
  },
  // Behind the counter, whisking. The counter front is the room picture again, cropped, laid over the cat.
  async act_brew(a, c, sp) {
    await this.go(a, sp, -30, 1290, 4); await this.leap(a, sp, COUNTER.x, COUNTER.y, 1.1, .33, 170);
    const g = this.prop(a, () => this.add.graphics().setPosition(COUNTER.x, 912).setDepth(1.4)); this.bowl(g, 0, 0);
    const w = this.prop(a, () => { const q = this.add.graphics(); q.fillStyle(0xe9c98a).lineStyle(4, INKC); q.fillRoundedRect(-6, -62, 12, 34, 4); q.strokeRoundedRect(-6, -62, 12, 34, 4); q.fillTriangle(-13, 0, 13, 0, 0, -36); q.strokeTriangle(-13, 0, 13, 0, 0, -36); return q.setPosition(COUNTER.x - 12, 890).setDepth(1.35); });
    for (let i = 0; i < 4; i++) {
      this.tw(a, { targets: w, x: COUNTER.x + 13, angle: { from: -14, to: 14 }, duration: 110, yoyo: true, repeat: 5, ease: 'Sine.inOut' }); this.tw(a, { targets: sp, angle: { from: -2, to: 2 }, duration: 110, yoyo: true, repeat: 5 }); await this.ms(a, 1350); sp.setAngle(0);
      this.puff(COUNTER.x + rnd(-10, 10), 862, 'fx_puff', .3, 80); await this.ms(a, 350);
    }
    w.setVisible(false); this.inRoom(() => burst(this, COUNTER.x, 870, 'fx_sparkle', 8, 70, 28)); sp.hop(36); sp.setMood('yum'); await this.ms(a, 1200); g.setVisible(false); await this.leap(a, sp, -30, 1300, this.dy(1300), .34, 170);
  },
  async act_sweep(a, c, sp) {
    const o = this.zone(), p = this.spot(sp, 110 + o, 260 + o); await this.go(a, sp, p.x, p.y, 5); sp.scaleX = Math.abs(sp.scaleX);
    const br = this.prop(a, () => { const g = this.add.graphics(); g.lineStyle(26, INKC).lineBetween(0, -330, 0, -90); g.lineStyle(14, 0xc98f4e).lineBetween(0, -326, 0, -90); g.fillStyle(0xe9c069).lineStyle(9, INKC); const p = [{ x: -22, y: -110 }, { x: 22, y: -110 }, { x: 62, y: 0 }, { x: -62, y: 0 }]; g.fillPoints(p, true); g.strokePoints(p, true, true); g.lineStyle(5, 0xb98a3c); [-28, 0, 28].forEach(x => g.lineBetween(x * .4, -78, x, -12)); g.lineStyle(12, 0x8f1f35).lineBetween(-24, -92, 24, -92); return g; }); sp.rig.add(br); br.setPosition(150, 4);
    this.tw(a, { targets: br, angle: { from: -16, to: 16 }, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    for (let i = 0; i < 5; i++) { this.tw(a, { targets: sp, x: '+=62', duration: 700, ease: 'Sine.inOut' }); sp.groove(i % 2); await this.ms(a, 520); this.puff(sp.x + 84, sp.y - 8, 'fx_puff', .34, 34); await this.ms(a, 380); }
    br.setVisible(false); this.inRoom(() => burst(this, sp.x + 40, sp.y - 30, 'fx_sparkle', 7, 100, 28)); sp.hop(40); await this.ms(a, 700);
  },
  async act_yarn(a, c, sp) {
    const o = this.zone(), y = rnd(1330, 1450), b = this.prop(a, () => this.add.image(o + (sp.x < o + 380 ? FLOOR.x1 + 60 : FLOOR.x0 - 60), y, 'icon_yarn').setScale(.62).setDepth(this.dy(y) + .2)), roll = (x, d) => { this.tw(a, { targets: b, y: y - 46, duration: d / 4, yoyo: true, ease: 'Quad.out' }); return this.tw(a, { targets: b, x, angle: `+=${(x - b.x) * 1.6}`, duration: d, ease: 'Quad.out' }); };
    await roll(o + 390, 700);
    for (let i = 0; i < 4; i++) { const s = b.x < sp.x ? 1 : -1; await this.go(a, sp, b.x + s * 78, y - 4, 3); this.turn(sp, b.x); sp.squash(.16, 110); await this.ms(a, 260); if (i == 3) break; sp.hop(54, 130); await this.ms(a, 110); const to = o + (b.x < o + 375 ? rnd(470, 620) : rnd(130, 280)); await roll(to, 640); }
    sp.spin(120, 280); await this.ms(a, 500); this.puff(sp.x, sp.y - 160); await this.ms(a, 700); await this.tw(a, { targets: b, alpha: 0, duration: 200 });
  },
  async act_shelf(a, c, sp) {
    const x = this.shelfSpot(); await this.go(a, sp, 380, 1290, 4); sp.squash(.2, 240); await this.ms(a, 420); await this.leap(a, sp, x, SHELF.y, 5.6, .28, 150); sp.look(); await this.ms(a, 1100); sp.lick(); await this.ms(a, 1300);
    if (Math.random() < .6) await this.sleepFor(a, sp, 4); sp.setMood(this.base(c)).stretch(); await this.ms(a, 1300); await this.leap(a, sp, rnd(200, 420), 1330, this.dy(1330), .34, 90); await this.ms(a, 300);
  },
  // Two cats catch up, or fall out over nothing and make up.
  async act_chat(a, c, sp) {
    const m = this.freeCat(c); if (!m) return; const s2 = this.claim(a, m), o = this.zone(), { x, y } = this.spot(sp, 200 + o, 540 + o, 85); await Promise.all([this.go(a, sp, x - 85, y, 5), this.go(a, s2, x + 85, y, 5)]); sp.scaleX = Math.abs(sp.scaleX); s2.scaleX = -Math.abs(s2.scaleX);
    for (let i = 0; i < 4; i++) { (i % 2 ? s2 : sp).hop(26, 120); await this.ms(a, 520); }
    if (Math.random() < .4) {
      sp.setMood('mad'); s2.setMood('mad'); this.puff(x, y - 170, 'fx_anger', .6); await this.ms(a, 600);
      for (let i = 0; i < 7; i++) { sp.groove(i % 2); s2.groove(i % 2 == 0); this.puff(x + rnd(-70, 70), y - rnd(10, 110), 'fx_puff', .75, 30); await this.ms(a, 170); } await this.ms(a, 350); sp.setMood(this.base(c)); s2.setMood(this.base(m));
    }
    sp.wiggle(); s2.wiggle(); this.puff(x, y - 150, 'fx_heart', .9); await this.ms(a, 1100);
  },
  async act_cushion(a, c, sp) {
    await this.go(a, sp, 1120, 1290, 4); await this.leap(a, sp, CUSHION.x, CUSHION.y, 5.6, .34, 110);
    if (Math.random() < .5) return this.sleepFor(a, sp, 6).then(() => { sp.setMood(this.base(c)).stretch(); return this.ms(a, 1200); }).then(() => this.leap(a, sp, 1060, 1320, this.dy(1320)));
    const bk = this.prop(a, () => { const g = this.add.graphics(); g.lineStyle(9, INKC); [[-1, 0x2c8580], [1, 0x2c8580]].forEach(([s, col]) => { const p = [{ x: 0, y: -84 }, { x: s * 118, y: -104 }, { x: s * 118, y: 14 }, { x: 0, y: 34 }]; g.fillStyle(col).fillPoints(p, true); g.strokePoints(p, true, true); }); g.lineStyle(8, 0xffd45c).strokeCircle(58, -38, 16); return g; }); sp.rig.add(bk); bk.setPosition(0, -50);
    for (let i = 0; i < 5; i++) { await this.ms(a, 1200); this.tw(a, { targets: bk, scaleX: .9, duration: 110, yoyo: true }); if (i == 3) { sp.hop(20, 110); this.puff(sp.x + 50, sp.y - 150); } } bk.setVisible(false); await this.leap(a, sp, 1060, 1320, this.dy(1320));
  },
  // Whatever you put on the floor gets used: beds slept on, snacks nibbled, music danced to, everything else admired.
  async act_deco(a, c, sp) {
    const pool = this.decoLayer.filter(d => d.active && d.pl.y > 1200); if (!pool.length) return; const d = pool[Math.random() * pool.length | 0], id = d.pl.id, dx = d.x, y = Phaser.Math.Clamp(d.y, 1230, 1480), half = d.displayWidth / 2;
    if (DECO_BED.includes(id)) { await this.go(a, sp, dx, y + 2, 4); sp.y = y - 12; sp.setDepth(Math.max(d.depth + .05, this.dy(sp.y))); await this.sleepFor(a, sp, 5); sp.setMood(this.base(c)).stretch(); return this.ms(a, 1200); }
    const s = sp.x < dx ? -1 : 1, room = (this.roomWidth + W) / 2 - 70; await this.go(a, sp, Phaser.Math.Clamp(dx + s * (half + 46), W - room, room), y + 8, 4); this.turn(sp, dx);
    if (DECO_NAP.includes(id)) { await this.sleepFor(a, sp, 5); sp.setMood(this.base(c)).stretch(); await this.ms(a, 1200); }
    else if (DECO_FOOD.includes(id)) { sp.setMood('yum').munch(7); for (let i = 0; i < 3; i++) { await this.ms(a, 500); this.puff(sp.x + rnd(-30, 30), sp.y - 150); } await this.ms(a, 500); }
    else if (DECO_MUSIC.includes(id)) { for (let i = 0; i < 10; i++) { sp.groove(i % 2); if (i % 2) this.note(dx + rnd(-40, 40), y - d.displayHeight * .8); await this.ms(a, 330); } sp.spin(); await this.ms(a, 800); }
    else { sp.hop(40); await this.ms(a, 700); sp.wiggle(); this.inRoom(() => burst(this, dx, y - d.displayHeight / 2, 'fx_sparkle', 7, half, 28)); await this.ms(a, 700); this.puff(sp.x, sp.y - 160); await this.ms(a, 900); }
  },
});
