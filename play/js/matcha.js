'use strict';
// The matcha bar: a 30-second side shift. Scoop on the beat of a sliding marker, pour to the line, then whisk in circles.
// Everything in the bowl is drawn in code (seen from above), so the tea can fill, swirl and froth as you work.
class Matcha extends Phaser.Scene {
  constructor() { super('matcha'); }
  create() {
    const T = this.T = mkTx(this), sy = safeTop(); this.panel = []; this.cx = W / 2; this.cy = 860;
    this.add.image(W / 2, H / 2, 'bg_play'); petals(this, .5, 1800); setBars('bg_play');
    this.add.image(W / 2, 112 + sy, 'plaque_wide').setScale(1.5, 1).setDepth(2); T(W / 2, 96 + sy, 34, '#8f1f35').setText('抹茶  Matcha bar').setDepth(3);
    this.stepTx = T(W / 2, 140 + sy, 20, '#8a5a3a').setDepth(3);
    this.say = T(W / 2, 300 + sy * .5, 36, '#8f1f35', { stroke: '#fff3ea', strokeThickness: 8, wordWrap: { width: 680 } }).setDepth(8);
    this.sub = T(W / 2, 362 + sy * .5, 24, '#4a2c2a', { stroke: '#fff3ea', strokeThickness: 6 }).setDepth(8);
    this.g = this.add.graphics().setDepth(4); this.top = this.add.graphics().setDepth(6);
    this.bar = []; mkBtn(this, this.bar, 104, 1576, 176, 'Cafe', 'cream', () => this.quit(), { h: 84, size: 30, depth: 45 });
    this.input.on('pointerdown', p => { audio(); if (p.y < 1500) this.down(p); }); this.input.on('pointermove', p => this.move(p)); this.input.on('pointerup', p => this.up(p));
    this.begin(); window.MATCHA = this;
  }
  begin() {
    this.clearPanel(); this.phase = 'scoop'; this.scoops = []; this.powder = 0; this.level = 0; this.pourQ = 0; this.turns = 0; this.froth = 0; this.hold = false; this.lastA = null; this.wT = 0; this.bub = []; this.spin = 0; this.mk = 0; this.wp = null; this.poured = false;
    this.stepTx.setText('Step 1 of 3'); this.say.setText('Scoop the matcha'); this.sub.setText('Tap when the marker is in the green');
  }
  // ---------- input ----------
  down(p) {
    if (this.phase == 'scoop') return this.scoop();
    if (this.phase == 'pour' && !this.poured) { this.hold = true; return; }
    if (this.phase == 'whisk') { this.hold = true; this.lastA = null; this.move(p); }
  }
  up() {
    if (this.phase == 'pour' && this.hold) { this.hold = false; if (this.level > .12) this.endPour(); }
    if (this.phase == 'whisk') { this.hold = false; this.lastA = null; }
  }
  move(p) {
    if (this.phase != 'whisk' || !p.isDown) return; this.hold = true; const dx = p.x - this.cx, dy = p.y - this.cy, r = Math.hypot(dx, dy); this.wp = { x: p.x, y: p.y };
    if (r < 36 || r > 300) { this.lastA = null; return; }
    const a = Math.atan2(dy, dx); if (this.lastA != null) { let d = a - this.lastA; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; d = Phaser.Math.Clamp(d, -.7, .7); if (!this.wT) this.wT = this.time.now; const before = Math.floor(this.turns / Math.PI); this.turns += Math.abs(d); this.spin += d; if (Math.floor(this.turns / Math.PI) != before) { buzz(12); noise(now(), .09, .05, 1800); } }
    this.lastA = a;
  }
  // ---------- the three steps ----------
  scoop() {
    const pos = this.markerPos(), off = Math.abs(pos), q = off <= .16 ? 1 : Math.max(0, 1 - (off - .16) / .7); this.scoops.push(q); this.powder++; sfx.drop(); buzz(q == 1 ? 24 : 12);
    floatTx(this, W / 2 + pos * 250, 1230, q == 1 ? 'Perfect scoop!' : q > .5 ? 'Good' : pos > 0 ? 'Too much' : 'Too little', q == 1 ? '#ffd45c' : '#fff3ea', 32, 20);
    const puff = this.add.circle(W / 2 + pos * 250, 1180, 26, 0x5e8f2e).setDepth(7); this.tweens.add({ targets: puff, x: this.cx, y: this.cy, scale: .4, duration: 380, ease: 'Quad.in', onComplete: () => { puff.destroy(); burst(this, this.cx, this.cy, 'fx_puff', 4, 60, 7, 0x8fbf4a); } });
    if (this.scoops.length >= 2) { this.phase = 'wait'; this.time.delayedCall(650, () => { this.phase = 'pour'; this.stepTx.setText('Step 2 of 3'); this.say.setText('Pour the water'); this.sub.setText('Hold to pour. Let go at the dashed line'); }); }
  }
  markerPos() { return Math.sin(this.mk * 2 * Math.PI / 1150); }   // -1..1, the green zone is the middle
  endPour(spill) {
    this.poured = true; this.hold = false; const off = Math.abs(this.level - .8); this.pourQ = spill ? 0 : off <= .04 ? 1 : Math.max(0, 1 - (off - .04) / .3);
    floatTx(this, this.cx, this.cy - 300, spill ? 'Spilled!' : this.pourQ == 1 ? 'Right on the line!' : this.level < .8 ? 'A little short' : 'A little over', this.pourQ == 1 ? '#ffd45c' : '#fff3ea', 34, 20); if (this.pourQ == 1) sfx.coin(); else sfx.tap();
    this.phase = 'wait'; this.time.delayedCall(700, () => { this.phase = 'whisk'; this.stepTx.setText('Step 3 of 3'); this.say.setText('Whisk it!'); this.sub.setText('Swipe in circles around the bowl'); });
  }
  finish() {
    this.phase = 'done'; this.hold = false; const S = saved.cafe, T = this.T, sq = this.scoops.reduce((a, b) => a + b, 0) / this.scoops.length, q = sq * .25 + this.pourQ * .25 + this.froth * .5, stars = q >= .85 ? 3 : q >= .6 ? 2 : 1;
    const pay = Math.round((14 + 30 * q) * (1 + .25 * upLv('whisk'))); ordersNow(S); if (S.orders >= ORDER_MAX) S.ordT = Date.now(); S.orders = Math.max(0, S.orders - 1); S.coins += pay; store(); if (window.planNotifs) planNotifs();
    sfx.win(); burst(this, this.cx, this.cy, 'fx_sparkle', 14, 300, 20); const guest = S.cats.length ? S.cats[Math.random() * S.cats.length | 0] : { id: 'mochi', acc: 'none' };
    this.time.delayedCall(700, () => {
      mkPanel(this, this.panel, W / 2, 860, 640, 860); const add = o => { this.panel.push(o); return o.setDepth(61); };
      add(T(W / 2, 500, 50, '#8f1f35').setText('Matcha served!')); add(T(W / 2, 560, 24, '#c98a1a').setText('どうぞ！'));
      [0, 1, 2].forEach(i => { const s = add(this.add.image(W / 2 - 110 + i * 110, 650, i < stars ? 'icon_star_full' : 'icon_star_empty').setScale(0)); this.tweens.add({ targets: s, scale: i == 1 ? .95 : .8, duration: 300, delay: 150 + i * 160, ease: 'Back.out' }); });
      const cat = add(catSprite(this, guest, stars == 1 ? 'cute' : 'yum', W / 2 - 150, 900, .36)); this.time.delayedCall(500, () => cat.active && (stars == 1 ? cat.wiggle() : cat.hop(50)));
      add(T(W / 2 + 90, 790, 24, '#4a2c2a', { wordWrap: { width: 330 } }).setText(`${CAT(guest.id).name} says: ` + (stars == 3 ? 'silky and frothy. Purrfect.' : stars == 2 ? 'nice! A touch more whisking next time.' : 'it is… warm. Thank you.')));
      const ci = add(this.add.image(W / 2 + 10, 880, 'icon_token')); ci.setScale(.42); add(T(W / 2 + 50, 880, 34, '#2c8580').setOrigin(0, .5).setText('+' + pay));
      add(T(W / 2, 980, 20, '#8a5a3a').setText(`Scoops ${Math.round(sq * 100)}%  ·  Pour ${Math.round(this.pourQ * 100)}%  ·  Froth ${Math.round(this.froth * 100)}%`));
      const more = S.orders > 0; if (more) mkBtn(this, this.panel, W / 2, 1090, 460, `Next guest · ${S.orders} waiting`, 'berry', () => this.begin(), { h: 96, size: 28 });
      mkBtn(this, this.panel, W / 2, more ? 1200 : 1120, 460, 'Back to the cafe', more ? 'gold' : 'berry', () => this.quit(), { h: 96, size: 28 });
    });
  }
  clearPanel() { this.panel.forEach(o => o.destroy()); this.panel = []; }
  quit() { this.scene.stop(); if (this.scene.isPaused('cafe')) this.scene.resume('cafe'); else this.scene.start('cafe'); }
  // ---------- every frame ----------
  update(t, dt) {
    bgmTick(); this.mk += dt;
    if (this.phase == 'pour' && this.hold) { this.level += dt / 1000 * .46; if (Math.random() < .3) noise(now(), .05, .02, 2600); if (this.level >= 1.04) this.endPour(true); }
    if (this.phase == 'whisk') {
      this.froth = Math.min(1, this.turns / (2 * Math.PI * 15)); const left = this.wT ? Math.max(0, 8000 - (t - this.wT)) : 8000; this.sub.setText(this.wT ? `${(left / 1000).toFixed(1)} s left` : 'Swipe in circles around the bowl');
      while (this.bub.length < this.froth * 46) this.bub.push({ a: Math.random() * 6.28, r: Math.sqrt(Math.random()) * 150, s: 4 + Math.random() * 9 });
      if (this.froth >= 1 || (this.wT && left <= 0)) this.finish();
    }
    this.draw(t);
  }
  draw(t) {
    const g = this.g, cx = this.cx, cy = this.cy; g.clear();
    g.fillStyle(0x4a2c2a, .2).fillEllipse(cx + 8, cy + 28, 640, 620);                                   // shadow
    g.fillStyle(0x8a5a3a, 1).fillCircle(cx, cy, 308); g.lineStyle(6, 0x6b4433, 1).strokeCircle(cx, cy, 306); g.lineStyle(3, 0xa9774e, .6).strokeCircle(cx, cy, 286);   // wooden tray
    g.fillStyle(0x2f2a2a, 1).fillCircle(cx, cy, 252); g.fillStyle(0x4b403c, 1).fillCircle(cx, cy - 4, 244); g.fillStyle(0xefe4cf, 1).fillCircle(cx, cy, 224); g.fillStyle(0xe2d4b8, 1).fillCircle(cx, cy + 6, 206);   // bowl
    const lvl = Math.min(1, this.level), r = 205 * Math.sqrt(lvl), f = this.froth;
    if (lvl > 0) {
      const mix = Phaser.Display.Color.Interpolate.ColorWithColor(new Phaser.Display.Color(0x4f, 0x86, 0x2a), new Phaser.Display.Color(0xa9, 0xd2, 0x6a), 100, Math.round(f * 100)), col = Phaser.Display.Color.GetColor(mix.r, mix.g, mix.b);
      g.fillStyle(col, 1).fillCircle(cx, cy, r); g.lineStyle(5, 0xffffff, .18).strokeCircle(cx, cy, Math.max(4, r - 8));
      if (this.phase == 'whisk' || this.phase == 'done') { g.lineStyle(6, 0xd6ecb0, .25 + f * .35); for (let k = 0; k < 3; k++) { const a = this.spin + k * 2.09; g.beginPath(); g.arc(cx, cy, r * (.35 + k * .2), a, a + 2.2); g.strokePath(); } }
      g.fillStyle(0xe6f4c8, .85); this.bub.forEach(b => { const a = b.a + this.spin * .6; g.fillCircle(cx + Math.cos(a) * b.r * r / 205, cy + Math.sin(a) * b.r * r / 205, b.s); });
    }
    if (this.powder && f < .3) { g.fillStyle(0x5e8f2e, 1 - f * 3); g.fillCircle(cx - 8, cy + 4, 30 + this.powder * 10); if (this.powder > 1) g.fillCircle(cx + 22, cy - 10, 28); }
    if (this.phase == 'pour' || (this.phase == 'wait' && this.poured)) { g.lineStyle(5, 0x8f1f35, .9); const rr = 205 * Math.sqrt(.8); for (let k = 0; k < 28; k += 2) { g.beginPath(); g.arc(cx, cy, rr, k * Math.PI / 14, (k + 1) * Math.PI / 14); g.strokePath(); } }
    const top = this.top; top.clear();
    if (this.phase == 'pour' && this.hold) { top.lineStyle(16, 0xdff1f7, .9).lineBetween(cx + 250, cy - 420, cx + 20, cy - 20); top.lineStyle(6, 0xffffff, .9).lineBetween(cx + 246, cy - 420, cx + 16, cy - 20); top.fillStyle(0xffffff, .5).fillCircle(cx + 14, cy - 10, 26 + Math.sin(t / 60) * 6); }
    if (this.phase == 'scoop' || (this.phase == 'wait' && !this.poured && this.scoops.length < 3 && this.level == 0)) {   // the timing bar
      const y = 1290, w = 520; top.fillStyle(0x4a2c2a, 1).fillRoundedRect(W / 2 - w / 2 - 8, y - 30, w + 16, 60, 30); top.fillStyle(0xfff3e0, 1).fillRoundedRect(W / 2 - w / 2, y - 22, w, 44, 22);
      top.fillStyle(0x86c04e, 1).fillRoundedRect(W / 2 - 42, y - 22, 84, 44, 12); const x = W / 2 + this.markerPos() * (w / 2 - 14); top.fillStyle(0x8f1f35, 1).fillRoundedRect(x - 8, y - 38, 16, 76, 8);
      [0, 1].forEach(i => top.fillStyle(i < this.scoops.length ? 0x5e8f2e : 0xd9c9a8, 1).fillCircle(W / 2 - 22 + i * 44, y + 70, 14));
    }
    if (this.phase == 'whisk') {   // froth ring around the rim, and the whisk under your finger
      top.lineStyle(14, 0x4a2c2a, .35); top.beginPath(); top.arc(cx, cy, 276, -Math.PI / 2, 1.5 * Math.PI); top.strokePath(); top.lineStyle(14, 0xffd45c, 1); top.beginPath(); top.arc(cx, cy, 276, -Math.PI / 2, -Math.PI / 2 + f * 2 * Math.PI); top.strokePath();
      if (this.wp && this.hold) { const { x, y } = this.wp; top.fillStyle(0x4a2c2a, .25).fillCircle(x + 6, y + 10, 50); top.fillStyle(0xe9d59a, 1).fillCircle(x, y, 48); top.lineStyle(3, 0xb89b52, 1); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 + this.spin; top.lineBetween(x + Math.cos(a) * 14, y + Math.sin(a) * 14, x + Math.cos(a) * 46, y + Math.sin(a) * 46); } top.fillStyle(0x6b4433, 1).fillCircle(x, y, 14); top.lineStyle(3, 0x8a7436, 1).strokeCircle(x, y, 48); }
    }
  }
}
