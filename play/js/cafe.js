'use strict';
// The cat cafe: cats, feeding, dressing, gachapon, tip jar and postcards.
const SCENES = [
  { k: 'nap', cats: [[320, 420, .5, 'sleep']], cap: a => `${a} napped on the cushion all afternoon.` },
  { k: 'steal', cats: [[160, 380, .56, 'yum']], cap: a => `${a} stole a temari from a guest.` },
  { k: 'box', cats: [[260, 306, .5, 'cute']], cap: a => `${a} found a box. ${a} lives in the box now.` },
  { k: 'sun', cats: [[240, 480, .5, 'sleep']], cap: a => `${a} followed the sunbeam across the floor.` },
  { k: 'fight', cats: [[110, 410, .42, 'mad'], [410, 410, .42, 'mad', 1]], cap: (a, b) => `${a} and ${b} argued over the last temari.` },
];
class Cafe extends Phaser.Scene {
  constructor(key = 'cafe') { super(key); }
  get S() { return saved.cafe; }   // whose cafe this is; a visit swaps in a friend's
  preload() {
    if (!this.textures.exists('cafeWide')) this.load.image('cafeWide', 'assets/game/bg_cafe_wide.jpg');
  }
  init(d) { this.from = (d && d.from) || 'title'; }
  create() {
    const S = saved.cafe, T = this.T = mkTx(this); this.panel = []; this.spr = new Map(); this.acts = []; this.busy = 0;
    this.drawRoom();
    T(390, 62 + safeTop(), 40, '#fff3ea', { stroke: '#232a52', strokeThickness: 8 }).setText('ねこカフェ').setDepth(3); 
    // status: a little bamboo board in the top right with an icon and a number per row
    this.ui = []; const bx = 606, by = 104 + safeTop(), bw = 162, rowH = 58, bh = rowH * 3 + 20, g = this.add.graphics().setDepth(3);
    g.fillStyle(0x4a2c2a, .25).fillRoundedRect(bx + 4, by + 6, bw, bh, 18); g.fillStyle(0xf6e9c0, 1).fillRoundedRect(bx, by, bw, bh, 18);
    g.lineStyle(9, 0x86a95b, 1).strokeRoundedRect(bx, by, bw, bh, 18); g.lineStyle(3, 0xb7d089, 1).strokeRoundedRect(bx - 2, by - 2, bw + 4, bh + 4, 20);
    g.lineStyle(4, 0x57793c, 1); for (let y = by + 34; y < by + bh - 20; y += 52) { g.lineBetween(bx - 5, y, bx + 5, y); g.lineBetween(bx + bw - 5, y, bx + bw + 5, y); } for (let x = bx + 40; x < bx + bw - 20; x += 46) { g.lineBetween(x, by - 5, x, by + 5); g.lineBetween(x, by + bh - 5, x, by + bh + 5); }
    this.chips = ['icon_token', 'capsule_2', 'cat_mochi_cute'].map((key, i) => {
      const y = by + 10 + rowH * i + rowH / 2, ic = this.add.image(bx + 36, y, key).setDepth(3.1); ic.setScale(44 / Math.max(ic.width, ic.height)); this.ui.push(ic);
      if (i) g.lineStyle(2, 0xd9c48f, 1).lineBetween(bx + 14, y - rowH / 2, bx + bw - 14, y - rowH / 2);
      return T(bx + bw - 16, y, 27, '#4a2c2a').setOrigin(1, .5).setDepth(3.1);
    });
    this.decoLayer = []; this.renderDecos();
    const tapObj = (o, fn) => { o.setInteractive({ useHandCursor: true }); o.on('pointerdown', (p, x, y, ev) => { stop(ev); audio(); if (!this.panel.length && !this.busy && !this.decoMode) fn(); }); return o; };
    this.machine = tapObj(this.add.image(556, 1196, 'gacha_machine').setOrigin(.5, .94).setScale(.33).setDepth(6), () => this.openGacha());
    this.gbtn = []; mkBtn(this, this.gbtn, 556, 950, 196, 'Gachapon', 'gold', () => { if (!this.panel.length && !this.busy && !this.B && !this.decoMode) this.openGacha(); }, { h: 60, size: 20, depth: 9 });
    this.jar = tapObj(this.add.image(712, 1204, 'jar_empty').setOrigin(.5, .934).setScale(.46).setDepth(8), () => this.emptyJar());
    this.jarCoins = this.add.image(712, 1204, 'jar_coins').setOrigin(.5, .934).setScale(.46).setDepth(7);
    this.jarTx = T(700, 1232, 20, '#4a2c2a', { stroke: '#fff3ea', strokeThickness: 6 }).setDepth(8); this.jarBadge = this.add.image(752, 1040, 'speech_alert').setScale(.5).setDepth(9).setVisible(false);
    // the three things to do: work the sushi counter, serve matcha, spend at the shop
    const free = () => !this.panel.length && !this.busy && !this.B; this.bar = [];
    mkBtn(this, this.bar, 136, 1580, 244, this.from == 'play' ? 'Back to sushi' : 'Sell sushi', 'berry', () => { if (free()) this.goSushi(); }, { h: 92, size: this.from == 'play' ? 22 : 26, depth: 40 });
    this.matchaBtn = mkBtn(this, this.bar, 390, 1580, 244, 'Make matcha', 'gold', () => { if (free()) this.goMatcha(); }, { h: 92, size: 24, depth: 40 });
    mkBtn(this, this.bar, 644, 1580, 244, 'Shop', 'cream', () => { if (free()) this.openShop(); }, { h: 92, size: 30, depth: 40 });
    this.ordBadge = T(478, 1540, 22, '#fff3ea', { stroke: '#4a2c2a', strokeThickness: 6 }).setDepth(42);
    S.cats.forEach(c => this.addCat(c)); this.drawJar(); this.time.addEvent({ delay: 2000, loop: true, callback: () => { const S = saved.cafe; if (!document.hidden) S.jarFill = Math.min(1, jarNow(S) + 2000 * 3 * jarRate(S) / JAR_MS);   /* tips come in four times faster while you keep the cafe open */ this.drawJar(); this.refresh(); this.burgCheck(); } }); this.refresh();
    this.burgAt = this.time.now + Phaser.Math.Between(8000, 22000); this.events.on('resume', () => { this.refresh(); saved.cafe.cats.forEach(c => this.face(c, c.fed ? 'yum' : 'cute')); this.burgAt = this.time.now + Phaser.Math.Between(8000, 22000); });
    this.decoBtn = mkBtn(this, null, 112, 136 + safeTop(), 190, 'Decorate', 'cream', () => { if (!this.panel.length && !this.busy && !this.B) this.decorate(!this.decoMode); }, { h: 64, size: 22, depth: 40 }); this.ui.push(this.decoBtn.r, this.decoBtn.t); this.waiting = 0; this.giftBox = this.frDot = null;
    if (SOC.api && this.from != 'play') { const b = mkBtn(this, null, 112, 212 + safeTop(), 190, 'Friends', 'gold', () => { if (!this.panel.length && !this.busy && !this.B && !this.decoMode) this.openFriends(); }, { h: 64, size: 22, depth: 40 }); this.frDot = this.add.image(196, 186 + safeTop(), 'speech_alert').setScale(.4).setDepth(42); this.ui.push(b.r, b.t, this.frDot); }
    this.lookAround(g);
    if (this.frDot) { this.friendDot(); if (S.welcomed) SOC.quiet().then(() => this.scene.isActive() && this.frDot.active && this.friendDot()); }
    if (!S.welcomed) { this.welcome(); this.drawJar(); } else if (S.card) this.postcard(); else if (this.from != 'play' && window.wantNotifAsk && wantNotifAsk()) this.notifCard();
    window.CAFE = this;
  }
  drawRoom() {
    const wide = this.textures.exists('cafeWide');
    this.roomWidth = wide ? W * 3 : W;
    this.add.image(W / 2, H / 2, wide ? 'cafeWide' : 'bg_cafe').setDisplaySize(this.roomWidth, H); if (wide) { const k = this.textures.get('cafeWide').getSourceImage().width / this.roomWidth, f = this.add.image(W / 2, H / 2, 'cafeWide').setDisplaySize(this.roomWidth, H).setDepth(1.2); f.setCrop(0, COUNTER.top * k, 710 * k, 235 * k); }   /* the counter again, in front, so a cat can stand behind it */ petals(this, .4, 2600); setBars('bg_cafe');
    [[556, 1192, 160], [712, 1200, 140]].forEach(([x, y, w]) => this.add.ellipse(x, y, w, 30, 0x4a2c2a, .22).setDepth(4));   // contact shadows so nothing floats
  }
  update() { bgmTick(this.B ? 'battle' : 'home'); if (this.B) this.battleTick(); }
  refresh() { const S = saved.cafe, n = ordersNow(S); [S.coins.toLocaleString(), String(S.tix), `${S.cats.length}/${CATS.length}`].forEach((t, i) => this.chips[i].setText(t)); this.ordBadge.setText(n ? '×' + n : ''); }
  goSushi() { if (this.from == 'play') return this.leave(); this.scene.start('play', { level: Math.min(saved.level, LEVELS.length - 1) }); }
  goMatcha() {
    const S = saved.cafe, T = this.T;
    if (ordersNow(S) < 1) { const m = Math.max(1, Math.ceil((ORDER_MS - (Date.now() - S.ordT)) / 60000)); this.clear(); mkPanel(this, this.panel, W / 2, 820, 620, 420); this.add_(T(W / 2, 720, 38, '#8f1f35').setText('No one is waiting')); this.add_(T(W / 2, 800, 24, '#4a2c2a', { wordWrap: { width: 520 } }).setText(`The next guest wants matcha in about ${m} minute${m == 1 ? '' : 's'}.`)); mkBtn(this, this.panel, W / 2, 930, 340, 'OK', 'berry', () => this.clear()); return; }
    this.scene.pause(); this.scene.launch('matcha');
  }
  renderDecos() {
    this.wAdd = 1; (this.decoLayer || []).forEach(o => o.destroy());
    this.decoLayer = this.S.room.map(pl => {
      const it = ITEM(pl.id); if (!it || !this.textures.exists('deco_' + pl.id)) return null; const im = this.add.image(pl.x, pl.y, 'deco_' + pl.id).setOrigin(.5, .9); im.setScale((it.old ? 190 : it.r == 'legendary' ? 330 : it.r == 'epic' ? 280 : 230) / Math.max(im.width, im.height)).setDepth(pl.y > 1090 ? pl.id == 'zabuton' ? 9.9 : this.dy(pl.y) : 5); im.pl = pl;   /* the cushion lies flat, so cats are always on top of it */
      if (it.glow && im.postFX) { const g = im.postFX.addGlow(parseInt(it.glow.slice(1), 16), 3, 0, false, .1, 12); this.tweens.add({ targets: g, outerStrength: 7, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); }
      if (this.decoMode) { im.setInteractive({ useHandCursor: true }); im.on('pointerdown', (p, x, y, ev) => { stop(ev); this.dragDeco = im; im.setAlpha(.8); }); }
      return im;
    }).filter(Boolean); this.wAdd = 0;
  }
  // Decorate mode: a tray of what you own along the bottom. Tap one to put it in the room, drag it where you like, drag it back onto the tray to put it away.
  decorate(on) {
    this.decoMode = on; (this.tray || []).forEach(o => o.destroy()); this.tray = []; this.bar.forEach(o => o.setVisible(!on)); this.ordBadge.setVisible(!on); this.decoBtn.t.setText(on ? 'Done' : 'Decorate'); this.renderDecos(); if (!on) { store(); return; }
    const S = saved.cafe, T = this.T, P = o => { this.tray.push(o); return o; }, free = S.deco.filter(id => !S.room.some(r => r.id == id) && ITEM(id)), per = 4; this.trayPage = Math.min(this.trayPage || 0, Math.max(0, Math.ceil(free.length / per) - 1));
    const g = P(this.add.graphics().setDepth(38)); g.fillStyle(0x4a2c2a, .92).fillRoundedRect(10, 1396, W - 20, 236, 28); g.lineStyle(4, 0xffd45c, 1).strokeRoundedRect(10, 1396, W - 20, 236, 28);
    P(T(W / 2, 1424, 20, '#fff3ea').setDepth(39).setText(free.length ? 'Tap to place · drag to move · drag back here to put away' : S.room.length ? 'Everything is out. Drag one back here to put it away.' : 'No decorations yet. Win some from the gachapon!'));
    free.slice(this.trayPage * per, this.trayPage * per + per).forEach((id, i) => {
      const it = ITEM(id), x = 150 + i * 160, y = 1532, bg = P(this.add.rectangle(x, y, 144, 144, 0xfff3e0).setStrokeStyle(5, parseInt(RAR[it.r].col.slice(1), 16)).setDepth(39).setInteractive({ useHandCursor: true })), im = P(this.add.image(x, y, 'deco_' + id).setDepth(39.5)); im.setScale(124 / Math.max(im.width, im.height));
      bg.on('pointerdown', (p, lx, ly, ev) => { stop(ev); sfx.drop(); const cam = this.cameras.main; S.room.push({ id, x: Math.round(cam.midPoint.x), y: 1260 }); store(); this.decorate(true); });
    });
    if (free.length > per) { const n = Math.ceil(free.length / per); mkBtn(this, this.tray, 50, 1532, 70, '‹', 'cream', () => { this.trayPage = (this.trayPage + n - 1) % n; this.decorate(true); }, { h: 90, size: 34, depth: 39 }); mkBtn(this, this.tray, W - 50, 1532, 70, '›', 'cream', () => { this.trayPage = (this.trayPage + 1) % n; this.decorate(true); }, { h: 90, size: 34, depth: 39 }); }
  }
  dy(y) { return 10 + (y - 1100) / 40; }
  addCat(c, pop) { this.wAdd = 1; try { return this.addCat_(c, pop); } finally { this.wAdd = 0; } }
  addCat_(c, pop) {
    const { x, y } = pop ? this.spot(null) : this.home(null), sp = catSprite(this, c, c.fed ? 'yum' : 'cute', x, y, pop ? .05 : .34, { shadow: true }).setDepth(this.dy(y));
    sp.setInteractive(new Phaser.Geom.Rectangle(-10, -200, 320, 440)   /* container hit areas are measured from the top-left of its 300x420 size box, whose centre is the paws */, Phaser.Geom.Rectangle.Contains); sp.on('pointerdown', (p, lx, ly, ev) => { stop(ev); audio(); if (!this.panel.length && !this.busy && !this.decoMode) { if (sp.mood == 'sleep') sp.setMood(this.base(c)); sp.hop(70); sfx.meow(); this.puff(sp.x, sp.y - 170, 'fx_heart', .8); this.time.delayedCall(260, () => { if (!this.panel.length && !this.busy) this.openCat(c); }); } });
    this.spr.set(c, sp); if (pop) { this.tweens.add({ targets: sp, scale: .34, duration: 500, ease: 'Back.out' }); burst(this, x, y - 80, 'fx_sparkle', 10, 120, 30); }
    this.later(c, Phaser.Math.Between(300, 1800));
  }
  face(c, m) { const sp = this.spr.get(c); if (sp && sp.active) { if (sp.mood != 'sleep' || m == 'mad') sp.setMood(m); sp.setAcc(lookOf(c)); } }
  hearts(x, y) { for (let i = 0; i < 6; i++) { const h = this.add.image(x + Phaser.Math.Between(-90, 90), y, 'fx_heart').setDepth(95); this.tweens.add({ targets: h, y: y - 170 - i * 20, alpha: 0, duration: 1100 + i * 120, delay: i * 90, onComplete: () => h.destroy() }); } }
  clear() { this.panel.forEach(o => o.destroy()); this.panel = []; }
  add_(o) { this.panel.push(o); return o.setDepth(61); }
  welcome() {
    const S = saved.cafe; addCat('mochi'); S.coins += 150; S.tix += 1; S.welcomed = 1; S.jarFill = 0; S.jarT = Date.now(); store(); this.addCat(S.cats[0], true); this.refresh(); const T = this.T;
    mkPanel(this, this.panel, W / 2, 800, 660, 820); this.add_(T(W / 2, 470, 44, '#8f1f35').setText('Welcome to\nyour cat cafe!')); this.add_(catSprite(this, { id: 'mochi', acc: 'none' }, 'yum', W / 2, 760, .4));
    this.add_(T(W / 2, 900, 24, '#4a2c2a', { wordWrap: { width: 560 }, lineSpacing: 6 }).setText('Mochi is your first cat. Work the sushi counter and serve matcha to earn coins, then spend them in the shop. Here are 150 coins and a gachapon ticket to start.'));
    mkBtn(this, this.panel, W / 2, 1110, 380, 'Open up!', 'berry', () => this.clear());
  }
  openCat(c) {
    const S = saved.cafe, T = this.T, info = CAT(c.id); this.clear(); mkPanel(this, this.panel, W / 2, 800, 660, 940);
    const big = this.add_(catSprite(this, c, c.fed ? 'yum' : 'cute', W / 2, 720, .66)); const redraw = () => { big.setMood(c.fed ? 'yum' : 'cute').setAcc(lookOf(c)); this.face(c, c.fed ? 'yum' : 'cute'); };
    this.add_(T(W / 2, 770, 46, '#4a2c2a').setText(info.name)); this.add_(T(W / 2, 824, 22, '#6b4433').setText(info.desc)); const accName = () => { const n = Object.keys(lookOf(c)).length; return n ? ` · wearing ${n} item${n > 1 ? 's' : ''}` : ''; };
    const rk = this.add_(T(W / 2, 862, 22, RANKCOL[info.rank]).setText(info.rank + accName()));
    const st = this.add_(T(W / 2, 934, 22, '#8f1f35', { wordWrap: { width: 560 } })); st.setText(c.fed ? 'Full and happy. Will help you fend off the next cat burglar.' : 'A little hungry.');
    mkBtn(this, this.panel, W / 2 - 152, 1060, 290, 'Feed', 'gold', () => {
      if (c.fed) return st.setText(`${info.name} is already full.`); if (!S.fridge.length) return st.setText('No sushi for your cats. Buy some in the shop.');
      const t = S.fridge.shift(); c.fed = 1; store(); this.refresh(); sfx.merge(t); st.setText(`${info.name} ate your ${NAMES[t].toLowerCase()}! A free miss against the next burglar.`); redraw(); big.munch(5); this.hearts(W / 2, 560); const sp = this.spr.get(c); if (sp && sp.active) sp.munch(5);
      const s = this.add.image(W / 2, 760, 'sushi_' + t).setDepth(63).setScale(Math.min(1, 60 / RAD[t])); this.tweens.add({ targets: s, y: 600, scale: 0, duration: 420, onComplete: () => s.destroy() });
    });
    mkBtn(this, this.panel, W / 2 + 152, 1060, 290, 'Dress', 'cream', () => { this.clear(); this.scene.pause(); this.scene.launch('wardrobe', { cat: S.cats.indexOf(c) }); });
    mkBtn(this, this.panel, W / 2, 1178, 594, 'Done', 'berry', () => this.clear());
  }
  openFridge() {
    const S = saved.cafe, T = this.T; this.clear(); mkPanel(this, this.panel, W / 2, 800, 660, 620); this.add_(T(W / 2, 560, 40, '#8f1f35').setText('The fridge'));
    this.add_(T(W / 2, 630, 22, '#4a2c2a', { wordWrap: { width: 540 } }).setText(S.fridge.length ? 'Tap a cat, then Feed. A fed cat gives you a free miss when a burglar comes.' : 'Empty! The 3 biggest pieces left in your bento after each clear go in here.'));
    S.fridge.forEach((t, i) => { const im = this.add_(this.add.image(170 + (i % 5) * 110, 740 + Math.floor(i / 5) * 110, 'sushi_' + t)); im.setScale(Math.min(1, 44 / RAD[t])); });
    mkBtn(this, this.panel, W / 2, 1010, 380, 'Close', 'berry', () => this.clear());
  }
  // ---------- gachapon ----------
  openGacha(note) {
    const S = saved.cafe, T = this.T; this.clear(); mkPanel(this, this.panel, W / 2, 820, 660, 1300); const have = ITEMS.filter(i => owns(i.id)).length;
    this.add_(T(W / 2, 250, 38, '#8f1f35').setText('ガチャ  Gachapon')); this.add_(T(W / 2, 300, 20, '#6b4433').setText(`Spring collection · ${have} of ${ITEMS.length} found`));
    this.gm = this.add_(this.add.image(W / 2, 600, 'gacha_machine').setScale(.72));
    this.gst = this.add_(T(W / 2, 908, 26, '#4a2c2a', { wordWrap: { width: 580 } })); this.gst.setText(note || (S.tix ? `You have ${S.tix} ticket${S.tix == 1 ? '' : 's'}.` : `No tickets. One costs ${TICKET_COST} coins.`));
    Object.keys(RAR).forEach((k, i) => {
      const R = RAR[k], y = 982 + i * 42, col = parseInt(R.col.slice(1), 16); const b = this.add_(this.add.image(116, y, 'rarity_' + k)); b.setScale(.34); this.add_(T(142, y, 19, '#4a2c2a').setOrigin(0, .5).setText(R.n)); this.add_(this.add.rectangle(330, y, 260, 16, 0xf3d9c4).setOrigin(0, .5)); this.add_(this.add.rectangle(330, y, Math.max(8, 2.6 * R.w), 16, col).setOrigin(0, .5)); this.add_(T(664, y, 19, '#4a2c2a').setOrigin(1, .5).setText(R.w + '%'));
    });
    if (S.tix) mkBtn(this, this.panel, W / 2, 1226, 580, 'Turn the crank · 1 ticket', 'gold', () => this.pull(), { size: 30 });
    else mkBtn(this, this.panel, W / 2, 1226, 580, `Buy a ticket · ${TICKET_COST} coins`, 'gold', () => { if (S.coins < TICKET_COST) return this.gst.setText(`You need ${TICKET_COST - S.coins} more coins for a ticket.`); S.coins -= TICKET_COST; S.tix++; store(); sfx.coin(); this.refresh(); this.openGacha(); }, { size: 30 });
    mkBtn(this, this.panel, W / 2, 1344, 580, 'Close', 'berry', () => this.clear(), { size: 30 });
  }
  async pull() {
    const S = saved.cafe, T = this.T; if (this.busy || S.tix < 1) return; this.busy = 1;
    S.tix--; S.pity++; let k = 'common', v = Math.random() * 100; for (const r of Object.keys(RAR)) { if ((v -= RAR[r].w) < 0) { k = r; break; } } if (S.pity >= 50) k = 'legendary'; if (k == 'legendary') S.pity = 0;
    const pool = ITEMS.filter(i => i.r == k), it = pool[Math.random() * pool.length | 0], dup = owns(it.id), R = RAR[k]; if (dup) S.coins += R.back; else (it.t == 'deco' ? S.deco : S.inv).push(it.id);
    store(); this.refresh(); const m = this.gm, ci = Math.random() * 7 | 0;
    sfx.crank(); this.tweens.add({ targets: m, angle: { from: -3, to: 3 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => m.setAngle(0) });
    const clear = await this.reveal({
      lvl: Object.keys(RAR).indexOf(k), word: R.n, name: it.n, sub: dup ? `You already have this one · ${R.back} coins back` : it.t == 'deco' ? 'Tap Decorate to put it in your cafe' : 'Tap a cat, then Dress, to try it on',
      intro: async (put, tw, cx, cy) => { const cap = put(this.add.image(m.x + 74, m.y + 150, 'capsule_' + ci).setScale(.2), 72); await tw({ targets: cap, x: cx, y: cy, scale: 1.3, angle: 360, duration: 560, delay: 380, ease: 'Back.out' }); cap.setAngle(0); return cap; },
      // the shell splits along its seam and the two halves fly off
      open: (put, cap, cx, cy) => {
        cap.setVisible(false); [-1, 1].forEach(d => { const h = put(this.add.image(cx, cy, 'capsule_' + ci).setScale(1.3), 74); h.setCrop(0, d < 0 ? 0 : h.height / 2, h.width, h.height / 2); this.tweens.add({ targets: h, x: cx + d * 190, y: cy + d * 520, angle: d * 150, alpha: 0, duration: 620, ease: 'Quad.out' }); });
        const ic = put(this.add.image(cx, cy, itemIcon(it)), 73), sc = 380 / Math.max(ic.width, ic.height); ic.setScale(.01).setTintFill(0xffffff); this.time.delayedCall(170, () => ic.active && ic.clearTint());
        this.tweens.add({ targets: ic, scale: sc, duration: 520, ease: 'Back.out' }); this.tweens.add({ targets: ic, y: cy - 14, duration: 1300, delay: 560, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        if (it.glow && ic.postFX) ic.postFX.addGlow(parseInt(it.glow.slice(1), 16), 6, 0, false, .1, 14);
        const badge = put(this.add.image(cx - 170, cy - 180, 'rarity_' + k).setScale(0), 75); this.tweens.add({ targets: badge, scale: 1, duration: 300, delay: 420, ease: 'Back.out' });
      },
    });
    const btns = [], done = again => { clear(); btns.forEach(o => o.destroy()); this.busy = 0; this.openGacha(); if (again) this.pull(); };
    if (S.tix > 0) mkBtn(this, btns, W / 2, 1230, 520, `Again · ${S.tix} ticket${S.tix == 1 ? '' : 's'} left`, 'gold', () => done(1), { depth: 77 }); mkBtn(this, btns, W / 2, S.tix > 0 ? 1350 : 1230, 520, 'Nice!', 'cream', () => done(0), { depth: 77 });
  }
  // The big reveal, shared by gachapon prizes and new cats. Light gathers while the thing shakes, climbing through the rarity colours
  // and stopping at the real one; then it bursts open. lvl is 0 common to 3 legendary. Tap to hurry it along. Resolves to a clean-up function.
  async reveal({ lvl, word, name, sub, intro, open }) {
    revealTex(this); const T = this.T, cx = W / 2, cy = 700, D = 69, objs = [], put = (o, d) => { o.setDepth(d); objs.push(o); return o; }, hex = Object.values(RAR).map(r => parseInt(r.col.slice(1), 16)), col = hex[lvl], A = Phaser.BlendModes.ADD;
    const wait = ms => new Promise(r => this.time.delayedCall(ms, r)), tw = cfg => new Promise(r => this.tweens.add({ ...cfg, onComplete: r })), pace = v => { this.tweens.timeScale = v; this.time.timeScale = v; };
    const dim = put(this.add.rectangle(cx, H / 2, W + 120, H + 120, 0x2a1027, 0).setInteractive(), D); this.tweens.add({ targets: dim, fillAlpha: 1, duration: 420, delay: 260 });
    let opened = false; dim.on('pointerdown', () => { if (!opened) pace(3); });
    const glow = put(this.add.image(cx, cy, 'fx_glow').setBlendMode(A).setTint(0xffe9cf).setScale(.3).setAlpha(0), D + 1), thing = await intro(put, tw, cx, cy);
    const hues = [0xffe9cf, 0xffd9e2, ...hex.slice(0, lvl + 1)];
    for (let i = 0; i < hues.length; i++) {
      sfx.charge(i); buzz(i > 2 ? 28 : 14); glow.setTint(hues[i]); this.tweens.add({ targets: glow, scale: 1 + i * .28, alpha: Math.min(1, .5 + i * .12), duration: 190, ease: 'Back.out' });
      for (let j = 0; j < 7 + i * 2; j++) { const a = Math.random() * 6.28, r = 300 + Math.random() * 160, s = put(this.add.image(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 'fx_sparkle').setScale(.2 + Math.random() * .35).setAlpha(0).setTintFill(hues[i]), D + 2); this.tweens.add({ targets: s, x: cx, y: cy, alpha: { from: 1, to: .3 }, scale: .08, angle: 180, duration: 240 + Math.random() * 120, ease: 'Quad.in', onComplete: () => s.setVisible(false) }); }
      const amt = 7 + i * 2.5; await tw({ targets: thing, angle: { from: -amt, to: amt }, duration: 62, yoyo: true, repeat: 1 }); thing.setAngle(0); await wait(i < 2 ? 120 : 70);
    }
    await Promise.all([tw({ targets: thing, scaleX: '*=.8', scaleY: '*=.8', duration: 170, ease: 'Quad.in' }), tw({ targets: glow, scale: .5, duration: 170, ease: 'Quad.in' })]);   // a breath in before the burst
    opened = true; pace(1); sfx.reveal(lvl); buzz(lvl > 1 ? 60 : 30); if (lvl) this.uiCam.shake(140 + lvl * 80, .003 + lvl * .002);
    const fl = put(this.add.rectangle(cx, H / 2, W + 120, H + 120, lvl == 3 ? 0xfff3cf : 0xffffff, .55 + lvl * .12), D + 9); this.tweens.add({ targets: fl, alpha: 0, duration: 420, ease: 'Quad.out' });
    const rays = [0, 1].slice(0, lvl ? 2 : 1).map(i => { const r = put(this.add.image(cx, cy, 'fx_rays').setBlendMode(A).setTint(i ? 0xfff3d6 : col).setScale(.2).setAlpha(0), D + 1); this.tweens.add({ targets: r, scale: (i ? .85 : 1.15) + lvl * .16, alpha: (i ? .3 : .45) + lvl * .1, duration: 520, ease: 'Back.out' }); this.tweens.add({ targets: r, angle: i ? -360 : 360, duration: 22000 - lvl * 3000, repeat: -1 }); return r; });
    this.tweens.add({ targets: glow, scale: 1.7 + lvl * .25, alpha: .75, duration: 380, ease: 'Back.out', onComplete: () => glow.active && this.tweens.add({ targets: glow, scale: '*=1.1', alpha: .55, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' }) });
    for (let i = 0; i <= lvl; i++) { const ring = put(this.add.circle(cx, cy, 90).setStrokeStyle(12 - i * 2, i % 2 ? 0xffffff : col), D + 2); ring.setAlpha(0); this.tweens.add({ targets: ring, scale: { from: .6, to: 6 }, alpha: { from: 1, to: 0 }, duration: 620, delay: i * 130, ease: 'Quad.out' }); }
    open(put, thing, cx, cy); burst(this, cx, cy, 'fx_sparkle', 14 + lvl * 8, 320 + lvl * 50, D + 5); if (lvl) burst(this, cx, cy, 'fx_petal', 10 + lvl * 6, 380, D + 5);
    if (lvl > 1) put(this.add.particles(0, 0, lvl == 3 ? 'fx_sparkle' : 'fx_petal', { x: { min: 0, max: W }, y: -30, lifespan: 4200, speedY: { min: 260, max: 460 }, speedX: { min: -40, max: 40 }, rotate: { start: 0, end: 360 }, scale: { min: .25, max: .7 }, alpha: { start: 1, end: 0 }, frequency: lvl == 3 ? 55 : 120 }), D + 2);
    // the rarity word slams in; anything above common glows in its own colour
    const css = Object.values(RAR)[lvl].col, size = [30, 46, 54, 68][lvl], glowTx = (y, sz, str, fill, blur, n) => {
      const pad = { x: 60, y: 50 }, main = put(T(cx, y, sz, fill, { stroke: '#2a1226', strokeThickness: 8, padding: pad }).setText(str), D + 7), fit = Math.min(1, 700 / Math.max(1, main.width - 120));
      const halo = Array.from({ length: n }, (_, i) => { const h = put(T(cx, y, sz, css, { stroke: css, strokeThickness: 10, padding: pad }).setShadow(0, 0, css, blur * (i + 1), true, true).setText(str).setBlendMode(A), D + 6); this.tweens.add({ targets: h, alpha: { from: .95, to: .35 }, duration: 700 + i * 250, delay: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); return h; });
      return [main, ...halo].map(o => o.setScale(fit));
    };
    const W1 = glowTx(966, size, word.toUpperCase() + (lvl == 3 ? '!' : ''), ['#9be8bd', '#e2f1ff', '#f7e6ff', '#fff2b8'][lvl], 16 + lvl * 4, lvl ? 2 : 0); W1.forEach(o => { const z = o.scale; o.setVisible(false); this.time.delayedCall(160, () => { if (!o.active) return; o.setVisible(true).setScale(z * 2.4); this.tweens.add({ targets: o, scale: z, duration: 300, ease: 'Back.out' }); }); });
    const W2 = glowTx(1048, 50, name, '#ffd45c', 14, lvl > 2 ? 1 : 0), st = put(T(cx, 1112, 24, '#fff3ea', { wordWrap: { width: 600 } }).setText(sub), D + 7); [...W2, st].forEach(o => { o.setVisible(false); this.time.delayedCall(340, () => { if (!o.active) return; o.setVisible(true).y += 24; this.tweens.add({ targets: o, y: '-=24', duration: 260, ease: 'Back.out' }); }); });
    await wait(650 + lvl * 130); return () => { this.tweens.killTweensOf(objs); objs.forEach(o => o.destroy()); };
  }
  // ---------- tip jar ----------
  drawJar() { const f = jarNow(saved.cafe), h = 380; this.jarCoins.setCrop(0, h * (1 - f * .86) - 20, 300, h); this.jarCoins.setVisible(f > .03); this.jarTx.setText(f >= 1 ? 'Tips · full!' : `Tips · ${Math.floor(f * 100)}%`); this.jarBadge.setVisible(f >= 1); if (f >= .5 && !this.jarPulse) this.jarPulse = this.tweens.add({ targets: this.jar, scale: { from: .46, to: .49 }, duration: 500, yoyo: true, repeat: -1 }); }
  emptyJar() {
    const S = saved.cafe, f = jarNow(S), T = this.T; this.clear();
    if (f < .05) { mkPanel(this, this.panel, W / 2, 820, 620, 400); this.add_(T(W / 2, 730, 38, '#8f1f35').setText('Almost empty')); this.add_(T(W / 2, 800, 24, '#4a2c2a', { wordWrap: { width: 520 } }).setText('Your cats are still serving guests. Come back later.')); mkBtn(this, this.panel, W / 2, 920, 340, 'OK', 'berry', () => this.clear()); return; }
    const coins = Math.max(1, jarCoins(S, f)), sushi = [];
    S.coins += coins; S.jarFill = 0; S.jarT = Date.now(); store(); this.refresh(); this.drawJar();
    if (this.jarPulse) { this.jarPulse.stop(); this.jarPulse = null; this.jar.setScale(.46); } sfx.coin(); burst(this, 690, 1060, 'icon_token', 10, 260, 80);
    const rows = [['icon_token', `+${coins} coins in tips`], ...(sushi.length ? [['fridge', 'Fridge: ' + sushi.map(t => NAMES[t].toLowerCase()).join(', ')]] : [])];
    const ph = 420 + rows.length * 70; mkPanel(this, this.panel, W / 2, 820, 640, ph); let y = 820 - ph / 2 + 86; this.add_(T(W / 2, y, 42, '#8f1f35').setText('Tip jar emptied!')); y += 60; this.add_(T(W / 2, y, 22, '#4a2c2a', { wordWrap: { width: 540 } }).setText('Your cats keep serving guests. Tips come in faster while the cafe is open.')); y += 76;
    rows.forEach(([ic, tx]) => { const im = this.add_(this.add.image(170, y, ic)); im.setScale(52 / Math.max(im.width, im.height)); this.add_(T(214, y, 24, '#2c8580', { wordWrap: { width: 420 }, align: 'left' }).setOrigin(0, .5).setText(tx)); y += 70; });
    mkBtn(this, this.panel, W / 2, y + 40, 360, 'Yay!', 'berry', () => this.clear());
  }
  // ---------- postcards ----------
  postcard() {
    const S = saved.cafe, T = this.T, hrs = S.card; S.card = 0; store(); const pool = SCENES.filter(s => s.cats.length <= S.cats.length), sc = pool[Math.random() * pool.length | 0], cats = Phaser.Utils.Array.Shuffle([...S.cats]).slice(0, sc.cats.length);
    const cap = sc.cap(...cats.map(c => CAT(c.id).name)); this.clear(); mkPanel(this, this.panel, W / 2, 820, 680, 1300);
    this.add_(T(W / 2, 250, 26, '#8f1f35').setText(`While you were away · ${hrs} hour${hrs == 1 ? '' : 's'}`));
    const kids = [this.add.rectangle(0, 24, 580, 660, 0xffffff).setStrokeStyle(5, 0x4a2c2a), this.add.image(0, 0, 'card_' + sc.k)];
    sc.cats.forEach(([x, y, s, m, flip], i) => { const c = catSprite(this, cats[i], m, x - 260, y - 260, s); if (flip) c.scaleX = -s; kids.push(c); });
    const card = this.add_(this.add.container(W / 2, 640, kids).setAngle(-3)); this.tweens.add({ targets: card, angle: { from: -10, to: -3 }, scale: { from: .5, to: 1 }, duration: 450, ease: 'Back.out' });
    this.add_(T(W / 2, 1046, 26, '#4a2c2a', { wordWrap: { width: 560 } }).setText(cap)); const msg = this.add_(T(W / 2, 1112, 20, '#8f1f35'));
    mkBtn(this, this.panel, W / 2, 1210, 560, 'Share this postcard', 'gold', () => this.share(sc, cats, cap, msg), { size: 30 }); mkBtn(this, this.panel, W / 2, 1330, 560, 'Back to the cafe', 'berry', () => this.clear(), { size: 30 });
    this.lastCard = { sc, cats, cap };
  }
  cardCanvas(sc, cats, cap) {
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 760; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 760); x.drawImage(CANV['card_' + sc.k], 40, 40);
    sc.cats.forEach(([cx, cy, s, m, flip], i) => { const c = cats[i], w = 512 * s; x.save(); x.translate(40 + cx, 40 + cy); if (flip) x.scale(-1, 1); x.drawImage(CANV[`cat_${c.id}_${m}`], -w / 2, -w * .93, w, w); SLOTS.forEach(sl => { const id = lookOf(c)[sl]; if (!id) return; const src = CANV['acc_' + id] || (this.textures.exists('acc_' + id) && this.textures.get('acc_' + id).getSourceImage()); if (src) x.drawImage(src, -w / 2, -w * .93, w, w); }); x.restore(); });
    x.fillStyle = '#4a2c2a'; x.font = `26px ${FONT}`; x.textAlign = 'center'; const out = []; let line = ''; cap.split(' ').forEach(w => { if (x.measureText(line + w).width > 500) { out.push(line); line = ''; } line += w + ' '; }); out.push(line); out.forEach((l, i) => x.fillText(l.trim(), 300, 620 + i * 36)); x.fillStyle = '#e58aa3'; x.font = `20px ${FONT}`; x.fillText('#MakiCat', 300, 736); return cv;
  }
  async share(sc, cats, cap, msg) {
    const text = `${cap} 🍣🐱 #MakiCat`;
    if (NATIVE && PLUG.Share && PLUG.Filesystem) try {     // iPhone app: save the postcard to the cache and hand it to the system share sheet
      const data = this.cardCanvas(sc, cats, cap).toDataURL('image/png').split(',')[1], f = await PLUG.Filesystem.writeFile({ path: 'makicat-postcard.png', data, directory: 'CACHE' });
      await PLUG.Share.share({ text, files: [f.uri] }); return msg.setText('Shared!');
    } catch (e) { if (e && /cancel/i.test(e.message || '')) return; }
    try { const blob = await new Promise(r => this.cardCanvas(sc, cats, cap).toBlob(r, 'image/png')), file = new File([blob], 'makicat-postcard.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return msg.setText('Shared!'); } } catch (e) { if (e && e.name == 'AbortError') return; }
    try { if (navigator.share) { await navigator.share({ text }); return msg.setText('Shared!'); } } catch (e) { if (e && e.name == 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); msg.setText('Caption copied. Screenshot the postcard to share it.'); } catch (e) { msg.setText('Screenshot the postcard to share it!'); }
  }
  notifCard() {
    const T = this.T; this.clear(); mkPanel(this, this.panel, W / 2, 820, 640, 600); this.add_(T(W / 2, 610, 40, '#8f1f35').setText('Want a nudge?')); const im = this.add_(this.add.image(W / 2, 720, 'speech_alert')); im.setScale(.8);
    this.add_(T(W / 2, 850, 24, '#4a2c2a', { wordWrap: { width: 520 }, lineSpacing: 6 }).setText('We can tell you when the tip jar is full or a cat burglar is about. One a day at most, never at night.'));
    mkBtn(this, this.panel, W / 2 - 150, 1010, 280, 'Yes please', 'berry', () => { this.clear(); askNotifs(1); }, { h: 92, size: 28 }); mkBtn(this, this.panel, W / 2 + 150, 1010, 280, 'No thanks', 'cream', () => { this.clear(); askNotifs(0); }, { h: 92, size: 28 });
  }
  // Drag to look around and pinch (or scroll) to zoom. The room lives on the main camera; the status board, buttons and every
  // pop-up live on a second, fixed camera, so they stay put while the room moves.
  lookAround(board) {
    const cam = this.cameras.main, ui = this.uiCam = this.cameras.add(0, 0, W, H), fixed = [board, ...this.ui, ...this.chips, ...this.bar, this.ordBadge]; cam.setBounds((W - this.roomWidth) / 2, 0, this.roomWidth, H).setScroll(0, 0);
    cam.ignore(fixed); ui.ignore(this.children.list.filter(o => !fixed.includes(o)));
    const onAdd = o => (this.wAdd ? ui : cam).ignore(o); this.events.on('addedtoscene', onAdd); this.events.once('shutdown', () => this.events.off('addedtoscene', onAdd));
    const free = () => !this.panel.length && !this.busy && !this.B, zoomTo = (z, px, py) => { const w = cam.getWorldPoint(px, py); cam.setZoom(Phaser.Math.Clamp(z, 1, 2.6)); const n = cam.getWorldPoint(px, py); cam.scrollX += w.x - n.x; cam.scrollY += w.y - n.y; };
    this.input.addPointer(1); let drag = null, pinch = 0;
    this.input.on('pointerdown', p => { if (free()) drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY }; });
    this.input.on('pointermove', p => {
      if (this.dragDeco) { const d = this.dragDeco, w = cam.getWorldPoint(p.x, p.y); d.pl.x = Math.round(Phaser.Math.Clamp(w.x, (W - this.roomWidth) / 2 + 60, (W + this.roomWidth) / 2 - 60)); d.pl.y = Math.round(Phaser.Math.Clamp(w.y + 60, 260, 1590)); d.setPosition(d.pl.x, d.pl.y).setDepth(d.pl.y > 1090 ? this.dy(d.pl.y) : 5); d.setTint(p.y > 1396 ? 0xff9a9a : 0xffffff); drag = null; return; }
      if (!free()) { drag = null; return; } const a = this.input.pointer1, b = this.input.pointer2;
      if (a.isDown && b.isDown) { const d = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y); if (pinch) zoomTo(cam.zoom * d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch = d; drag = null; return; } pinch = 0;
      if (drag && p.isDown && (this.roomWidth > W || cam.zoom > 1)) { cam.scrollX = drag.sx - (p.x - drag.x) / cam.zoom; cam.scrollY = drag.sy - (p.y - drag.y) / cam.zoom; }
    });
    this.input.on('pointerup', p => { drag = null; pinch = 0; const d = this.dragDeco; if (d) { this.dragDeco = null; if (p.y > 1396) saved.cafe.room = saved.cafe.room.filter(r => r !== d.pl); store(); this.decorate(true); } }); this.input.on('wheel', (p, o, dx, dy) => { if (free()) zoomTo(cam.zoom * (dy > 0 ? .9 : 1.1), p.x, p.y); });
    this.resetView = () => { if (cam.zoom != 1 || cam.scrollX || cam.scrollY) this.tweens.add({ targets: cam, zoom: 1, scrollX: 0, scrollY: 0, duration: 250, ease: 'Sine.out' }); };
  }
  // ---------- shop ----------
  openShop(note) {
    const S = saved.cafe, T = this.T; this.clear(); mkPanel(this, this.panel, W / 2, 820, 700, 1210);
    this.add_(T(W / 2, 282, 44, '#8f1f35').setText('Shop')); const ci = this.add_(this.add.image(W / 2 - 86, 344, 'icon_token')); ci.setScale(.3); this.add_(T(W / 2 - 60, 344, 28, '#4a2c2a').setOrigin(0, .5).setText(S.coins.toLocaleString() + ' coins'));
    const food = [1, 2, 3][Math.floor(Date.now() / 60000) % 3], strays = CATS.filter(c => !S.cats.some(o => o.id == c.id));
    const rows = [
      { icon: 'capsule_2', n: 'Gachapon ticket', d: S.tix ? `You have ${S.tix} · one turn each` : 'One turn of the machine', cost: TICKET_COST, buy: () => { S.tix++; } },
      { icon: strays.length ? `cat_${strays[0].id}_cute` : 'icon_star_full', n: 'Befriend a cat', d: strays.length ? `${strays.length} strays are hanging around` : 'Every cat lives here already', off: !strays.length, label: 'See', go: () => this.openCats() },
      { icon: 'sushi_' + food, n: NAMES[food] + ' for your cats', d: S.fridge.length >= 9 ? 'Your pantry is full' : 'Feed a cat to keep it happy', cost: 20, off: S.fridge.length >= 9, buy: () => { S.fridge = [...S.fridge, food].sort((a, b) => b - a); } },
      ...UPG.map(u => { const lv = upLv(u.id), max = lv >= u.cost.length; return { icon: u.icon, n: u.n + (lv ? ` · level ${lv}` : ''), d: max ? 'Fully upgraded' : u.d, cost: max ? 0 : u.cost[lv], off: max, buy: () => { S.up[u.id] = lv + 1; } }; }),
    ];
    rows.forEach((r, i) => {
      const y = 446 + i * 124; this.add_(this.add.rectangle(W / 2, y, 620, 108, i % 2 ? 0xfff9ee : 0xfbead2).setStrokeStyle(2, 0xe6cfa8));
      const im = this.add_(this.add.image(128, y, r.icon)); im.setScale(84 / Math.max(im.width, im.height));
      this.add_(T(188, y - 18, 25, '#4a2c2a').setOrigin(0, .5).setText(r.n)); this.add_(T(188, y + 20, 18, '#8a5a3a').setOrigin(0, .5).setText(r.d));
      if (r.off) return; const can = S.coins >= r.cost;
      mkBtn(this, this.panel, 612, y, 156, r.label || String(r.cost), can ? 'gold' : 'cream', () => {
        if (r.go) return r.go(); if (S.coins < r.cost) return this.openShop(`You need ${r.cost - S.coins} more coins for that.`);
        S.coins -= r.cost; r.buy(); store(); sfx.coin(); buzz(20); this.refresh(); this.openShop(`Bought: ${r.n.split(' · ')[0].toLowerCase()}.`);
      }, { h: 76, size: 26 });
    });
    this.add_(T(W / 2, 446 + rows.length * 124 - 22, 21, '#8f1f35', { wordWrap: { width: 600 } }).setText(note || 'Earn coins at the sushi counter, the matcha bar and the tip jar.'));
    mkBtn(this, this.panel, W / 2, 1350, 400, 'Close', 'berry', () => this.clear(), { h: 92, size: 30 });
  }
  // Strays you can befriend. Cats only ever come from here, for coins.
  openCats(page = 0, note) {
    const S = saved.cafe, T = this.T, strays = CATS.filter(c => !S.cats.some(o => o.id == c.id)), per = 4, n = Math.max(1, Math.ceil(strays.length / per)); page = Math.min(page, n - 1); this.clear(); mkPanel(this, this.panel, W / 2, 820, 700, 1210);
    this.add_(T(W / 2, 282, 44, '#8f1f35').setText('Befriend a cat')); const ci = this.add_(this.add.image(W / 2 - 86, 344, 'icon_token')); ci.setScale(.3); this.add_(T(W / 2 - 60, 344, 28, '#4a2c2a').setOrigin(0, .5).setText(S.coins.toLocaleString() + ' coins'));
    strays.slice(page * per, page * per + per).forEach((c, i) => {
      const y = 480 + i * 176, cost = CATCOST[c.rank]; this.add_(this.add.rectangle(W / 2, y, 620, 160, i % 2 ? 0xfff9ee : 0xfbead2).setStrokeStyle(2, 0xe6cfa8));
      this.add_(catSprite(this, { id: c.id, acc: 'none' }, 'cute', 140, y + 66, .36)); this.add_(T(230, y - 40, 30, '#4a2c2a').setOrigin(0, .5).setText(c.name)); this.add_(T(230, y, 19, RANKCOL[c.rank]).setOrigin(0, .5).setText(c.rank)); this.add_(T(230, y + 34, 17, '#8a5a3a', { wordWrap: { width: 260 }, align: 'left' }).setOrigin(0, .5).setText(c.desc));
      mkBtn(this, this.panel, 600, y, 180, cost.toLocaleString(), S.coins >= cost ? 'gold' : 'cream', () => {
        if (S.coins < cost) return this.openCats(page, `You need ${(cost - S.coins).toLocaleString()} more coins to befriend ${c.name}.`);
        S.coins -= cost; addCat(c.id); store(); this.refresh(); this.clear(); this.meetCat(c);
      }, { h: 80, size: 26 });
    });
    this.add_(T(W / 2, 1166, 21, '#8f1f35', { wordWrap: { width: 600 } }).setText(note || (strays.length ? 'Rarer cats cost more. Every cat adds to your tips.' : 'Every cat lives here already!')));
    if (n > 1) { mkBtn(this, this.panel, 150, 1240, 150, '‹', 'cream', () => this.openCats((page + n - 1) % n), { h: 76, size: 34 }); this.add_(T(W / 2, 1240, 22, '#4a2c2a').setText(`${page + 1} / ${n}`)); mkBtn(this, this.panel, W - 150, 1240, 150, '›', 'cream', () => this.openCats((page + 1) % n), { h: 76, size: 34 }); }
    mkBtn(this, this.panel, W / 2, 1350, 400, 'Back to the shop', 'berry', () => this.openShop(), { h: 92, size: 28 });
  }
  // A new cat arrives as a glowing shape, then the light bursts and there it is.
  async meetCat(c) {
    this.busy = 1; const S = saved.cafe, nc = S.cats.find(o => o.id == c.id);
    const clear = await this.reveal({
      lvl: Object.keys(CATCOST).indexOf(c.rank), word: c.rank, name: `${c.name} moved in!`, sub: 'More cats means more tips in the jar.',
      intro: async (put, tw, cx, cy) => { const cat = put(catSprite(this, { id: c.id, acc: 'none' }, 'cute', cx, cy + 190, .1, { still: true }), 73); cat.busy = 1; cat.body_.setTintFill(0xfff6e6); await tw({ targets: cat, scale: .74, duration: 520, delay: 420, ease: 'Back.out' }); return cat; },
      open: (put, cat) => { cat.body_.clearTint(); cat.setScale(.2); this.tweens.add({ targets: cat, scale: .84, duration: 480, ease: 'Back.out' }); cat.setMood('yum').spin(120, 300); sfx.meow(); this.time.delayedCall(1500, () => cat.active && cat.setMood('cute').wiggle()); },
    });
    const btns = []; mkBtn(this, btns, W / 2, 1230, 420, 'Welcome!', 'berry', () => { clear(); btns.forEach(o => o.destroy()); this.busy = 0; this.addCat(nc, true); this.refresh(); this.hearts(W / 2, 700); }, { depth: 77 });
  }
  // ---------- cat burglar ----------
  // Every few hours, while you are in the cafe, a stray sneaks in after the till. It is a rhythm battle fought right here in the room:
  // swat each paw as it reaches the ring. Misses let the burglar drag a coin bag toward the door; enough of them and that bag is gone.
  burgCheck() {
    const S = saved.cafe; if (this.from == 'play' || this.decoMode || this.panel.length || this.busy || this.B || !S.welcomed || !Object.keys(saved.cleared).length || burgStake() < 30) return;
    if (!S.burgT) { S.burgT = Date.now(); store(); return; } if (Date.now() - S.burgT < BURG_GAP || this.time.now < this.burgAt) return; this.burglar();
  }
  burglar() {
    const S = saved.cafe, T = this.T; if (this.B) return; this.clear(); this.busy = 1; this.stopActs(); this.resetView(); audio(); sfx.meow(); S.burgT = Date.now();
    const stray = CATS.filter(c => !S.cats.some(o => o.id == c.id)), id = (stray.length ? stray[Math.random() * stray.length | 0] : CATS[2]).id, lvl = Object.keys(saved.cleared).length;
    const bpm = 98 + Math.min(28, lvl * 3), beat = 60 / bpm, start = pc() + 2.8, off = AC ? AC.currentTime - pc() : 0, free = S.cats.filter(c => c.fed).length; S.cats.forEach(c => { c.fed = 0; this.face(c, 'mad'); }); store();
    const notes = []; let last = -1; const dens = Math.min(.5, .16 + lvl * .03);
    for (let b = 2; b * beat < 13.5; b++) { const t = start + b * beat; let l; do { l = Math.random() * 4 | 0; } while (l == last && Math.random() < .7); last = l; notes.push({ t, l }); if (Math.random() < dens && b * beat < 12.5) notes.push({ t: t + beat / 2, l: (l + 1 + (Math.random() * 3 | 0)) % 4 }); }
    const stake = burgStake(), each = stake / 3, d = 60, B = this.B = { id, beat, start, notes, free, each, end: notes[notes.length - 1].t + .8, hit: 0, perfect: 0, miss: 0, combo: 0, best: 0, objs: [], whiff: 0, taken: 0, grab: 0, need: Math.max(3, Math.ceil(notes.length * .2)), late: {} }, P = o => { B.objs.push(o); return o; };
    if (AC && !saved.muted) { for (let b = -4; b * beat < 14; b++) { const t = start + b * beat + off; sfx.taiko(t); if (b % 2 == 0) tone([131, 98, 110, 87][(b / 2 & 3)], t, beat * 1.8, 'triangle', .1); noise(t + beat / 2, .05, .06); } notes.forEach(n => pluck([523, 587, 698, 784][n.l], n.t + off, .07)); }
    const dusk = P(this.add.rectangle(W / 2, H / 2, W, H, 0x1b2044, 0).setDepth(d).setInteractive()); this.tweens.add({ targets: dusk, fillAlpha: .62, duration: 500 });
    dusk.on('pointerdown', p => this.tapLane(Math.min(3, Math.floor(p.x / (W / 4)))));
    B.lanes = [0, 1, 2, 3].map(i => P(this.add.rectangle(LANE(i), 1010, W / 4 - 8, 960, 0xffffff, i % 2 ? .04 : .08).setDepth(d)));
    B.flash = [0, 1, 2, 3].map(i => P(this.add.rectangle(LANE(i), 1010, W / 4 - 8, 960, LANECOL[i], 1).setAlpha(0).setDepth(d)));
    B.rings = [0, 1, 2, 3].map(i => P(this.add.image(LANE(i), HITY, 'ring').setDepth(d + 1).setTint(LANECOL[i])));
    B.cat = P(catSprite(this, { id, acc: 'hachimaki' }, 'mad', W + 220, 500, .5).setDepth(d + 2)); this.tweens.add({ targets: B.cat, x: W / 2, duration: 700, ease: 'Back.out' }); B.cat.walk(700);
    B.title = P(T(W / 2, 548, 34, '#fff3ea', { stroke: '#1b2044', strokeThickness: 8 }).setText('A cat burglar is after your coins!').setDepth(d + 3));
    P(this.add.rectangle(W / 2, 598, 524, 26, 0x1b2044).setDepth(d + 3).setStrokeStyle(4, 0xfff3ea)); B.fill = P(this.add.rectangle(W / 2 - 256, 598, 512, 14, 0xffd45c).setOrigin(0, .5).setDepth(d + 3));
    // the loot: three bags from the till, each worth a third of what is at stake
    B.bags = [0, 1, 2].map(i => { const x = W / 2 + (i - 1) * 150, c = P(this.add.container(x, 716, [this.add.image(0, 0, 'icon_token').setScale(.62), T(0, 46, 22, '#fff3ea', { stroke: '#1b2044', strokeThickness: 6 }).setText(String(each))]).setDepth(d + 2)); c.y0 = 716; return c; });
    B.glow = P(this.add.circle(0, 0, 54, 0xffd45c, .45).setStrokeStyle(5, 0xfff3ea, .9).setDepth(d + 1.5)); this.tweens.add({ targets: B.glow, scale: 1.12, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); this.pickBag();
    B.judge = P(T(W / 2, 1040, 64, '#ffd45c', { stroke: '#1b2044', strokeThickness: 14 }).setDepth(d + 5).setText('Ready…'));
    this.bar.forEach(o => o.setVisible(false)); this.ordBadge.setVisible(false);
    B.comboTx = P(T(W / 2, 1550, 24, '#fff3ea', { stroke: '#1b2044', strokeThickness: 6, wordWrap: { width: 700 } }).setDepth(d + 3).setText(free ? `Your fed cats give you ${free} free miss${free > 1 ? 'es' : ''}` : 'Swat each paw as it reaches the ring.\nEvery miss lets the burglar drag a bag away.'));
    notes.forEach(n => { n.img = P(this.add.image(LANE(n.l), -200, LANEKEY[n.l]).setScale(.86).setDepth(d + 4).setAlpha(0)); });
    if (!this.keysOn) { this.keysOn = 1; const KM = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 }; this.input.keyboard.on('keydown', e => { if (this.B && e.code in KM && !e.repeat) this.tapLane(KM[e.code]); }); }
    this.time.delayedCall(1200, () => { if (this.B === B) B.judge.setText('3'); }); [1, 2].forEach(k => this.time.delayedCall(1200 + k * 450, () => { if (this.B === B && pc() < start) B.judge.setText(String(3 - k)); }));
  }
  pickBag() { const B = this.B, b = B.bags.find(x => x.active && !x.gone); B.tg = b || null; B.grab = 0; if (b) B.glow.setPosition(b.x, b.y).setVisible(true); else B.glow.setVisible(false); }
  grabStep() {
    const B = this.B, b = B.tg; if (!b || B.over) return; B.grab++;
    if (B.grab < B.need) { const y = Phaser.Math.Linear(b.y0, 640, B.grab / B.need); this.tweens.add({ targets: [b, B.glow], y, duration: 180, ease: 'Back.out' }); const left = B.need - B.grab; if (left <= 2) floatTx(this, b.x, y + 110, left == 1 ? 'One more miss!' : `${left} misses left`, '#ff8a8f', 30, 66); return; }
    b.gone = 1; B.taken++; B.tg = null; B.glow.setVisible(false); addCoins(-B.each); this.refresh();
    this.tweens.add({ targets: b, x: W / 2, y: 420, scale: .4, angle: 200, duration: 380, ease: 'Quad.in', onComplete: () => { b.setVisible(false); if (this.B !== B) return; sfx.chomp(); buzz(60); this.cameras.main.shake(200, .008); B.cat.hop(60); floatTx(this, W / 2, 330, `−${B.each} coins!`, '#ff8a8f', 44, 66); if (!B.over) this.pickBag(); } });
  }
  battleTick() {
    const B = this.B, t = pc(); if (!B || B.over) return;
    const bi = Math.floor((t - B.start) / B.beat); if (bi != B.bi && t > B.start - B.beat * 2) { B.bi = bi; B.cat.squash(bi % 2 ? .035 : .06, 90); B.cat.groove(bi % 2); }
    if (t >= B.start - .05 && !B.go) { B.go = 1; B.judge.setText('Go!'); this.tweens.add({ targets: B.judge, alpha: { from: 1, to: 0 }, duration: 500 }); }
    for (const n of B.notes) { if (n.done) continue; const y = HITY - (n.t - t) * SPEED; n.img.y = y; n.img.setAlpha(Phaser.Math.Clamp((y - 790) / 110, 0, 1)); if (t - n.t > .16) { n.done = 1; B.late[n.l] = t; const g = B.tg; this.tweens.add({ targets: n.img, alpha: 0, x: g ? g.x : n.img.x, y: g ? g.y : n.img.y + 70, duration: 200, ease: 'Quad.in' }); this.judge('miss'); } }
    B.fill.width = 512 * (1 - Phaser.Math.Clamp((t - B.start) / (B.end - B.start), 0, 1)); if (t > B.end) this.endBurglar();
  }
  tapLane(l) {
    const B = this.B, t = pc(); if (!B || B.over || t < B.start - .3) return; let best = null, bd = 1; for (const n of B.notes) if (!n.done && n.l == l) { const d = Math.abs(n.t - t); if (d < bd) { bd = d; best = n; } }
    this.tweens.add({ targets: B.rings[l], scale: { from: 1.2, to: 1 }, duration: 120 }); B.flash[l].setAlpha(.3); this.tweens.add({ targets: B.flash[l], alpha: 0, duration: 180 });
    if (best && bd <= .16) { best.done = 1; const p = bd <= .07; this.judge(p ? 'perfect' : 'good'); this.tweens.add({ targets: best.img, y: '-=190', x: best.img.x + (l < 2 ? -70 : 70), angle: l < 2 ? -160 : 160, alpha: 0, duration: 240, ease: 'Quad.out' }); burst(this, LANE(l), HITY, p ? 'fx_sparkle' : 'fx_petal', p ? 8 : 5, 70, 66); sfx.hit(l, p); }
    else if (t - (B.late[l] ?? -9) > .3) { B.whiff++; if (B.whiff % 2 == 0) this.judge('miss'); }
  }
  judge(k) {
    const B = this.B; if (k == 'miss') { B.miss++; B.combo = 0; sfx.miss(); buzz(30); B.cat.hop(34, 120); if (B.miss > B.free) this.grabStep(); } else { B.hit++; B.combo++; B.best = Math.max(B.best, B.combo); if (k == 'perfect') B.perfect++; }
    B.judge.setText((k == 'perfect' ? 'Purrfect!' : k == 'good' ? 'Good' : 'Miss') + (B.combo >= 3 ? `  ×${B.combo}` : '')).setColor(k == 'miss' ? '#ff8a8f' : k == 'good' ? '#fff3ea' : '#ffd45c').setAlpha(1).setScale(1.15); this.tweens.killTweensOf(B.judge); this.tweens.add({ targets: B.judge, scale: 1, duration: 140 });
  }
  endBurglar() {
    const B = this.B, S = saved.cafe, T = this.T, D = 66; B.over = 1; const acc = Math.max(0, 1 - Math.max(0, B.miss - B.free) / B.notes.length), win = !B.taken, great = win && acc >= .85, prize = win ? (great ? 40 : 15) : 0, lost = B.taken * B.each, P = o => { B.objs.push(o); return o; };
    B.notes.forEach(n => n.img && n.img.setVisible(false)); B.judge.setVisible(false); B.rings.forEach(r => r.setAlpha(.25)); B.glow.setVisible(false); B.comboTx.setText(`${B.perfect} purrfect · best combo ${B.best}`);
    if (prize) addCoins(prize); this.refresh();
    if (win) {
      const rays = P(this.add.graphics().setDepth(61.5).setPosition(W / 2, 400).setAlpha(0)); rays.fillStyle(0xffd45c, 1); for (let k = 0; k < 12; k++) { const a0 = k * Math.PI / 6; rays.slice(0, 0, 620, a0, a0 + Math.PI / 12).fillPath(); }
      this.tweens.add({ targets: rays, alpha: great ? .3 : .18, duration: 300 }); this.tweens.add({ targets: rays, angle: 360, duration: 9000, repeat: -1 });
      this.cameras.main.flash(260, 255, 244, 214); buzz(30); sfx.win(); this.time.delayedCall(430, () => sfx.win()); B.cat.setMood('cute'); B.cat.spin(130, 300);
      for (let k = 0; k < 5; k++) this.time.delayedCall(k * 190, () => { if (!B.gone) burst(this, 90 + Math.random() * 600, 620 + Math.random() * 520, k % 2 ? 'fx_sparkle' : 'fx_petal', 9, 190, D + 3); });
    } else { sfx.lose(); B.cat.setMood('yum'); B.cat.wiggle(); }
    const rib = P(this.add.rectangle(W / 2, 850, W + 40, 250, win ? 0xc22a4a : 0x2b3160).setStrokeStyle(8, win ? 0xffd45c : 0x8f97c9).setDepth(D).setScale(0, 1).setAngle(-3)); this.tweens.add({ targets: rib, scaleX: 1, duration: 260, ease: 'Back.out' });
    const head = P(T(W / 2, 812, great ? 68 : win ? 78 : 66, win ? '#ffd45c' : '#fff3ea', { stroke: '#1b2044', strokeThickness: 16 }).setText(great ? 'Purrfect defence!' : win ? 'Burglar shooed!' : 'Robbed…').setDepth(D + 1).setAngle(-3).setScale(0)); this.tweens.add({ targets: head, scale: 1, duration: 420, delay: 140, ease: 'Back.out' });
    const sub = P(T(W / 2, 906, 30, '#fff3ea', { stroke: '#1b2044', strokeThickness: 8 }).setText(win ? `It dropped ${prize} coins on the way out!` : `The burglar got away with ${lost} coins.`).setDepth(D + 1).setAngle(-3).setAlpha(0)); this.tweens.add({ targets: sub, alpha: 1, duration: 260, delay: 380 });
    const pct = P(T(W / 2, 1090, 110, '#fff3ea', { stroke: '#1b2044', strokeThickness: 16 }).setText('0%').setDepth(D + 1));
    this.tweens.addCounter({ from: 0, to: Math.round(acc * 100), duration: 700, delay: 300, ease: 'Quad.out', onUpdate: tw => pct.active && pct.setText(Math.round(tw.getValue()) + '%') });
    this.time.delayedCall(win ? 3000 : 2600, () => { B.gone = 1; this.tweens.add({ targets: B.objs, alpha: 0, duration: 300, onComplete: () => { B.objs.forEach(x => x.destroy()); this.B = null; this.busy = 0; this.bar.forEach(o => o.setVisible(true)); this.ordBadge.setVisible(true); S.cats.forEach(c => this.face(c, 'cute')); store(); this.refresh(); if (window.planNotifs) planNotifs(); } }); });
  }
  leave() { if (this.busy || this.from != 'play') return; this.scene.stop(); if (this.from == 'play') this.scene.resume('play'); }
}
