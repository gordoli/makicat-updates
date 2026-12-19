'use strict';
// The wardrobe: a dressing room for one cat. Pick a category, then drag (or tap) an accessory onto the cat. One item per slot; Save keeps the look.
class Wardrobe extends Phaser.Scene {
  constructor() { super('wardrobe'); }
  init(d) { this.ix = (d && d.cat) || 0; }
  create() {
    const T = this.T = mkTx(this), sy = safeTop(), c = this.c = saved.cafe.cats[this.ix] || saved.cafe.cats[0], info = CAT(c.id); this.look = { ...lookOf(c) }; this.tab = 'all'; this.page = 0; this.tiles = []; setBars('bg_cafe');
    // the room, drawn here: plaster wall, shoji screens either side, a tansu chest and a round mirror behind the cat, tatami underfoot
    const g = this.add.graphics(); g.fillStyle(0xf3e2c4, 1).fillRect(0, 0, W, H); g.fillStyle(0xe9d3ad, 1).fillRect(0, 0, W, 90 + sy);
    const shoji = x => { g.fillStyle(0x6b4433, 1).fillRect(x - 8, 150 + sy, 196, 716 - sy); g.fillStyle(0xfff8ea, 1).fillRect(x, 158 + sy, 180, 700 - sy); g.lineStyle(5, 0x8a5a3a, 1); for (let k = 1; k < 3; k++) g.lineBetween(x + k * 60, 158 + sy, x + k * 60, 858); for (let y = 158 + sy + 100; y < 858; y += 100) g.lineBetween(x, y, x + 180, y); };
    shoji(-40); shoji(W - 140);
    g.fillStyle(0x7a4a32, 1).fillRoundedRect(190, 610, 400, 250, 14); g.fillStyle(0x94603f, 1); [[202, 622], [396, 622], [202, 742], [396, 742]].forEach(([x, y]) => g.fillRoundedRect(x, y, 182, 108, 8)); g.fillStyle(0x2f2a2a, 1); [[293, 676], [487, 676], [293, 796], [487, 796]].forEach(([x, y]) => g.fillCircle(x, y, 10));
    g.fillStyle(0x6b4433, 1).fillCircle(W / 2, 430, 232); g.fillStyle(0xc22a4a, 1).fillCircle(W / 2, 430, 218); g.fillStyle(0xdff1f0, 1).fillCircle(W / 2, 430, 204); g.fillStyle(0xffffff, .5).fillEllipse(W / 2 - 70, 350, 150, 60);
    g.fillStyle(0xd9b56a, 1).fillRect(0, 860, W, 80); g.lineStyle(6, 0x86a95b, 1).lineBetween(0, 862, W, 862); g.lineStyle(3, 0xc49f55, 1); for (let x = -40; x < W; x += 56) g.lineBetween(x, 866, x + 30, 938);
    g.fillStyle(0x4a2c2a, 1).fillRect(0, 938, W, H - 938); g.fillStyle(0x5c3a34, 1).fillRect(0, 944, W, H - 944);
    const nor = this.add.graphics().setDepth(2); nor.fillStyle(0x7a4a32, 1).fillRect(0, 84 + sy, W, 14); [0, 1, 2].forEach(i => { nor.fillStyle(0x3b3f86, 1).fillRect(20 + i * 250, 98 + sy, 240, 74); });
    T(W / 2, 134 + sy, 34, '#fff3ea').setText('きせかえ  Wardrobe').setDepth(3);
    this.add.ellipse(W / 2, 852, 330, 50, 0x4a2c2a, .25);
    this.cat = catSprite(this, { id: c.id, look: this.look }, 'cute', W / 2, 850, 1.12).setDepth(5);
    this.nameTx = T(W / 2, 898, 30, '#4a2c2a', { stroke: '#fff3ea', strokeThickness: 6 }).setDepth(6).setText(info.name);
    // category tabs
    this.tabs = [['all', 'All'], ['head', 'Hats'], ['face', 'Face'], ['neck', 'Neck'], ['clip', 'Clips']].map(([k, n], i) => { const b = mkBtn(this, null, 86 + i * 152, 1000, 146, n, 'cream', () => { this.tab = k; this.page = 0; this.grid(); }, { h: 72, size: 22, depth: 10 }); b.k = k; return b; });
    this.note = T(W / 2, 1066, 20, '#fff3ea', { wordWrap: { width: 700 } }).setDepth(10);
    mkBtn(this, null, 200, 1570, 330, 'Cancel', 'cream', () => this.close(false), { h: 92, size: 28, depth: 10 });
    mkBtn(this, null, 560, 1570, 380, 'Save look', 'berry', () => this.close(true), { h: 92, size: 28, depth: 10 });
    // dragging: a ghost of the item follows the finger; let go over the cat to put it on
    this.input.on('pointermove', p => { const d = this.drag; if (!d) return; if (!d.ghost && Phaser.Math.Distance.Between(p.x, p.y, d.x, d.y) > 16) { d.ghost = this.add.image(p.x, p.y, 'ico_' + d.id).setDepth(50).setScale(1.1); this.ring.setVisible(true); } if (d.ghost) d.ghost.setPosition(p.x, p.y - 40); });
    this.input.on('pointerup', p => { const d = this.drag; if (!d) return; this.drag = null; this.ring.setVisible(false); if (!d.ghost) return this.toggle(d.id); d.ghost.destroy(); if (Math.abs(p.x - W / 2) < 250 && p.y > 220 && p.y < 900) this.wear(d.id, true); });
    this.ring = this.add.circle(W / 2, 600, 250, 0xffd45c, .12).setStrokeStyle(6, 0xffd45c, .9).setDepth(4).setVisible(false); this.tweens.add({ targets: this.ring, scale: 1.05, duration: 500, yoyo: true, repeat: -1 });
    this.grid(); window.WARD = this;
  }
  owned() { return ITEMS.filter(i => i.t == 'acc' && saved.cafe.inv.includes(i.id) && (this.tab == 'all' || i.slot == this.tab)); }
  grid() {
    this.tiles.forEach(o => o.destroy()); this.tiles = []; const T = this.T, P = o => { this.tiles.push(o); return o; }, list = this.owned(), per = 8, n = Math.max(1, Math.ceil(list.length / per)); this.page = Math.min(this.page, n - 1);
    this.tabs.forEach(b => b.r.setTint(b.k == this.tab ? 0xffd45c : 0xffffff));
    const total = ITEMS.filter(i => i.t == 'acc' && (this.tab == 'all' || i.slot == this.tab)).length;
    this.note.setText(list.length ? `Drag onto ${CAT(this.c.id).name}, or tap. Tap again to take it off.  ·  ${list.length} of ${total} found` : 'Nothing here yet. Accessories come from the gachapon.');
    list.slice(this.page * per, this.page * per + per).forEach((it, i) => {
      const x = 126 + (i % 4) * 176, y = 1180 + Math.floor(i / 4) * 184, on = this.look[it.slot] == it.id, col = parseInt(RAR[it.r].col.slice(1), 16);
      const bg = P(this.add.rectangle(x, y, 160, 168, on ? 0xfff0b8 : 0xfff8ea).setStrokeStyle(on ? 8 : 5, on ? 0xc22a4a : col).setDepth(10).setInteractive({ useHandCursor: true }));
      const im = P(this.add.image(x, y - 14, 'ico_' + it.id).setDepth(11)); im.setScale(118 / Math.max(im.width, im.height)); if (it.glow && im.postFX) im.postFX.addGlow(parseInt(it.glow.slice(1), 16), 3, 0, false, .1, 10);
      P(this.add.image(x - 58, y - 62, 'rarity_' + it.r).setScale(.36).setDepth(12)); P(T(x, y + 62, 15, '#4a2c2a', { wordWrap: { width: 150 } }).setText(it.n).setDepth(12));
      if (on) P(T(x + 56, y - 62, 26, '#c22a4a').setText('✓').setDepth(12));
      bg.on('pointerdown', p => { audio(); this.drag = { id: it.id, x: p.x, y: p.y }; });
    });
    if (n > 1) { mkBtn(this, this.tiles, 60, 1470, 90, '‹', 'cream', () => { this.page = (this.page + n - 1) % n; this.grid(); }, { h: 60, size: 30, depth: 12 }); P(T(W / 2, 1470, 20, '#fff3ea').setText(`${this.page + 1} / ${n}`).setDepth(12)); mkBtn(this, this.tiles, W - 60, 1470, 90, '›', 'cream', () => { this.page = (this.page + 1) % n; this.grid(); }, { h: 60, size: 30, depth: 12 }); }
    else if (Object.keys(this.look).length) mkBtn(this, this.tiles, W / 2, 1470, 300, 'Take everything off', 'cream', () => { Object.keys(this.look).forEach(k => delete this.look[k]); this.apply(); }, { h: 60, size: 20, depth: 12 });
  }
  toggle(id) { const it = ITEM(id); if (this.look[it.slot] == id) { delete this.look[it.slot]; sfx.tap(); this.apply(); } else this.wear(id); }
  wear(id, dropped) { const it = ITEM(id); this.look[it.slot] = id; sfx.drop(); buzz(16); this.apply(); this.cat.hop(dropped ? 50 : 30, 130); if (dropped) burst(this, W / 2, 520, 'fx_sparkle', 8, 200, 20); }
  apply() { this.cat.setAcc(this.look); this.grid(); }
  close(save) {
    if (save) { this.c.look = { ...this.look }; this.c.acc = 'none'; store(); sfx.coin(); }
    this.scene.stop(); if (this.scene.isPaused('cafe')) this.scene.resume('cafe'); else this.scene.start('cafe');
  }
  update() { bgmTick('home'); }
}
