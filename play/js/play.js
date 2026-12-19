'use strict';
// The sushi counter: the drop-and-merge game that earns coins for the cafe.
class Play extends Phaser.Scene {
  constructor() { super('play'); }
  init(d) { this.lv = d && d.level != null ? d.level : Math.min(saved.level, LEVELS.length - 1); }
  create() {
    const T = this.T = mkTx(this); this.panel = []; this.pieces = []; this.mq = []; this.B = null; this.catIx = -1;
    this.add.image(W / 2, H / 2, 'bg_play'); petals(this, .5, 1100);
    this.add.image(W / 2, 400 + 570, 'bento').setDepth(1);
    // HUD
    const sy = safeTop(); HOLDY = 318 + Math.min(sy, 70); setBars('bg_play');
    this.add.image(110, 100 + sy, 'plaque_small').setDepth(2); this.add.image(390, 100 + sy, 'plaque_wide').setDepth(2); this.add.image(670, 100 + sy, 'plaque_small').setDepth(2);
    T(110, 98 + sy, 17, '#8a5a3a').setText('SCORE').setDepth(3); this.scoreTx = T(110, 130 + sy, 32, '#4a2c2a').setDepth(3);
    T(390, 88 + sy, 15, '#8a5a3a').setText('GOAL').setDepth(3); this.goalTx = T(390, 114 + sy, 26, '#4a2c2a', { wordWrap: { width: 300 } }).setDepth(3); this.goalSub = T(390, 146 + sy, 18, '#8a5a3a').setDepth(3);
    T(670, 96 + sy, 17, '#8a5a3a').setText('NEXT').setDepth(3); this.nextImg = this.add.image(670, 132 + sy, 'sushi_0').setDepth(3);
    // The menu: every sushi in merge order, always on screen along the top rim of the box (behind the pieces), with this level's target ringed. Tapping the goal plaque opens it with names.
    const my = 466, mg = this.add.graphics().setDepth(1.5); mg.fillStyle(0xfff9ee, .92).fillRoundedRect(W / 2 - 236, my - 28, 472, 56, 28); mg.lineStyle(3, 0x4a2c2a, .45).strokeRoundedRect(W / 2 - 236, my - 28, 472, 56, 28);
    this.menuX = i => W / 2 - 198 + i * 66; this.menuRing = this.add.circle(0, my, 26, 0xffd45c, .55).setStrokeStyle(4, 0xc22a4a).setDepth(1.55).setVisible(false);
    this.tweens.add({ targets: this.menuRing, scale: 1.14, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    NAMES.forEach((_, i) => { const im = this.add.image(this.menuX(i), my, 'sushi_' + i).setDepth(1.6); im.setScale(42 / im.height); if (i < NAMES.length - 1) T(this.menuX(i) + 33, my - 3, 22, '#8a5a3a').setText('›').setDepth(1.6); });
    this.add.zone(390, 100 + sy, 340, 160).setInteractive({ useHandCursor: true }).on('pointerdown', (p, x, y, ev) => { stop(ev); if (this.mode == 'play') { sfx.tap(); this.hideGoal(); this.showMenu(); } });
    // bottom bar
    this.bar = []; mkBtn(this, this.bar, 104, 1576, 176, 'Cafe', 'gold', () => this.goCafe(), { h: 84, size: 30, depth: 45 });
    this.cafeDot = this.add.image(182, 1538, 'speech_alert').setScale(.42).setDepth(47).setVisible(false);
    this.add.image(236, 1574, 'chopsticks').setScale(.2).setDepth(45); this.dropTx = T(300, 1576, 34, '#4a2c2a', { stroke: '#fff3ea', strokeThickness: 6 }).setDepth(45);
    this.add.image(470, 1576, 'icon_token').setScale(.34).setDepth(45); this.coinTx = T(500, 1576, 30, '#4a2c2a', { stroke: '#fff3ea', strokeThickness: 6 }).setOrigin(0, .5).setDepth(45);
    this.snd = this.add.image(728, 1578, saved.muted ? 'icon_sound_off' : 'icon_sound_on').setScale(.62).setDepth(45).setInteractive({ useHandCursor: true });
    this.sndBg = this.add.circle(728, 1578, 34, 0x4a2c2a).setDepth(44);
    this.snd.on('pointerdown', (p, x, y, ev) => { stop(ev); audio(); setMuted(!saved.muted); this.snd.setTexture(saved.muted ? 'icon_sound_off' : 'icon_sound_on'); });
    // held piece
    this.guide = this.add.graphics().setDepth(4); this.held = this.add.image(W / 2, HOLDY, 'sushi_0').setDepth(6);
    this.sticks = this.add.image(W / 2, HOLDY, 'chopsticks').setOrigin(.21, .85).setScale(.44).setDepth(7);
    this.hint = T(W / 2, 600, 30, '#8f1f35', { stroke: '#fff3ea', strokeThickness: 8 }).setDepth(8);
    this.dangerG = this.add.graphics().setDepth(3);
    this.warn = T(W / 2, 460, 34, '#e8394a', { stroke: '#fff3ea', strokeThickness: 8 }).setText('Too full!').setDepth(30).setVisible(false);
    // walls
    const M = this.matter, st = { isStatic: true, friction: .2 };
    M.add.rectangle(BOX.l - 60, 700, 120, 1900, st); M.add.rectangle(BOX.r + 60, 700, 120, 1900, st); M.add.rectangle(W / 2, BOX.b + 60, W + 200, 120, st);
    const onPair = ev => { for (const pr of ev.pairs) { const a = pr.bodyA.gameObject, b = pr.bodyB.gameObject; if (a && b && a.tier !== undefined && a.tier === b.tier && !a.dead && !b.dead) this.mq.push([a, b]); } };
    M.world.on('collisionstart', onPair); M.world.on('collisionactive', onPair);
    // input
    this.input.on('pointerdown', p => { audio(); if (this.mode == 'play' && p.y < 1500) { this.hideGoal(); this.aiming = true; this.aim(p.x); } });
    this.input.on('pointermove', p => { if (this.aiming && this.mode == 'play') this.aim(p.x); });
    this.input.on('pointerup', () => { if (this.aiming && this.mode == 'play') { this.aiming = false; this.drop(); } });
    const KEYMAP = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
    this.input.keyboard.on('keydown', e => {
      audio(); if (this.mode == 'play') { if (e.code == 'ArrowLeft') this.aim(this.held.x - 40); if (e.code == 'ArrowRight') this.aim(this.held.x + 40); if (e.code == 'Space' || e.code == 'Enter') this.drop(); }
      else if (this.mode == 'end' && this.btn && !e.repeat && (e.code == 'Space' || e.code == 'Enter')) this.btn();
    });
    this.time.addEvent({ delay: 1500, loop: true, callback: () => this.cafeDot.setVisible(!!cafeAlert()) });
    this.events.on('resume', () => { setBars('bg_play'); this.refresh(); });
    window.SC = this; this.startLevel(this.lv);
  }
  clearPanel() { this.panel.forEach(o => o.destroy()); this.panel = []; this.btn = null; }
  // A card at the start of every level that says what to do. It leaves on the first touch or after a few seconds.
  // First time in: five short cards that teach the game with its own art. Next steps through them; Skip ends it.
  showTutorial() {
    this.mode = 'tut'; this.hint.setAlpha(0); const T = this.T, D = 90, all = [], cy = 800, img = (x, y, k, h) => { const i = this.add.image(x, y, k); i.setScale(h / i.height); return i; };
    all.push(this.add.rectangle(W / 2, H / 2, W, H, 0x2a1620, .62).setDepth(D).setInteractive());
    all.push(this.add.nineslice(W / 2, cy, 'panel', null, 680, 900, 70, 70, 70, 70).setDepth(D + 1));
    const pages = [
      ['Drop the sushi', 'Drag anywhere to aim. Let go to drop it into the bento box.', c => {
        const su = img(0, 40, 'sushi_1', 110), st = this.add.image(4, -8, 'chopsticks').setOrigin(.21, .85).setScale(.5), g = this.add.container(0, 0, [su, st]); c.add(g);
        this.tweens.add({ targets: g, x: { from: -150, to: 150 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }],
      ['Match to merge', 'Two of the same sushi merge into a bigger one. Keep merging to climb the menu.', c => {
        const a = img(-190, 0, 'sushi_0', 84), b = img(-70, 0, 'sushi_0', 84), r = img(170, 0, 'sushi_1', 130); c.add([a, b, T(50, -4, 60, '#8f1f35').setText('→'), r]);
        this.tweens.add({ targets: a, x: -140, duration: 500, yoyo: true, repeat: -1, repeatDelay: 500, ease: 'Quad.in' }); this.tweens.add({ targets: b, x: -120, duration: 500, yoyo: true, repeat: -1, repeatDelay: 500, ease: 'Quad.in' });
        this.tweens.add({ targets: r, scale: r.scale * 1.12, duration: 500, yoyo: true, repeat: -1, repeatDelay: 500, ease: 'Back.out' });
        [0, 1, 2, 3, 4, 5].forEach(i => c.add(img(-225 + i * 90, 150, 'sushi_' + i, 64)));
      }],
      ['Hit the goal', 'Every level has a goal and a set number of drops. Don\u2019t let the box overflow!', c => {
        c.add([this.add.image(-130, 20, 'plaque_wide').setScale(.9), T(-130, 12, 15, '#8a5a3a').setText('GOAL'), T(-130, 40, 24, '#4a2c2a').setText('Make 3 onigiri'), this.add.image(120, 30, 'chopsticks').setScale(.34), T(210, 34, 44, '#4a2c2a').setText('×' + LEVELS[0].drops)]);
      }],
      ['Earn for the cafe', 'Every level you clear pays coins. Drops you have left over and big scores pay more.', c => {
        const coin = img(0, 30, 'icon_token', 170); c.add([coin, img(-170, 50, 'icon_star_full', 90), img(170, 50, 'icon_star_full', 90)]);
        this.tweens.add({ targets: coin, y: 6, duration: 380, yoyo: true, repeat: -1, ease: 'Quad.out' }); this.tweens.add({ targets: coin, scaleX: { from: coin.scaleX, to: -coin.scaleX }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }],
      ['Your cat cafe', 'Spend coins in the shop and the gachapon on accessories, decorations and new cats. Keep an eye out for cat burglars!', c => {
        const cat = img(130, 40, 'cat_mochi_cute', 230); c.add([img(-130, 30, 'gacha_machine', 280), cat, this.add.image(40, -90, 'fx_heart')]);
        this.tweens.add({ targets: cat, y: 20, duration: 320, yoyo: true, repeat: -1, repeatDelay: 500, ease: 'Quad.out' });
      }],
    ];
    let n = 0, page = null, btn = [];
    const dots = pages.map((_, i) => { const d = this.add.circle(W / 2 - (pages.length - 1) * 17 + i * 34, cy + 252, 9, 0x8f1f35).setDepth(D + 2); all.push(d); return d; });
    const done = () => { saved.tut = 1; store(); if (page) page.destroy(); [...all, ...btn].forEach(o => o.destroy()); this.mode = 'play'; this.hint.setAlpha(1); this.lastDrop = this.time.now; this.showGoal(); };
    const show = () => {
      if (page) page.destroy(); btn.forEach(o => o.destroy()); btn = []; const [title, body, art] = pages[n];
      const pic = this.add.container(0, -150), last = n == pages.length - 1; art(pic);
      page = this.add.container(W / 2, cy, [T(0, -372, 22, '#8a5a3a').setText('HOW TO PLAY'), T(0, -318, 50, '#8f1f35').setText(title), pic, T(0, 84, 24, '#4a2c2a', { align: 'center', lineSpacing: 8, wordWrap: { width: 560 } }).setOrigin(.5, 0).setText(body)]).setDepth(D + 2).setAlpha(0);
      this.tweens.add({ targets: page, alpha: 1, x: { from: W / 2 + 40, to: W / 2 }, duration: 220, ease: 'Quad.out' });
      dots.forEach((d, i) => d.setAlpha(i == n ? 1 : .25));
      mkBtn(this, btn, W / 2, cy + 316, 360, last ? 'Let\u2019s play!' : 'Next', 'berry', () => { if (last) done(); else { n++; show(); } }, { depth: D + 3, h: 96 });
      if (!last) { const sk = T(W / 2 + 262, cy - 394, 24, '#8a5a3a').setText('Skip').setDepth(D + 3).setInteractive({ useHandCursor: true }).setPadding(16); sk.on('pointerdown', (p, x, y, ev) => { stop(ev); sfx.tap(); done(); }); btn.push(sk); }
    };
    show();
  }
  // The full menu with names: opened by tapping the goal plaque, closed by tapping anywhere.
  showMenu() {
    this.mode = 'tut'; const T = this.T, D = 90, all = [], cy = 830;
    const close = () => { all.forEach(o => o.destroy()); this.mode = 'play'; this.lastDrop = this.time.now; };
    all.push(this.add.rectangle(W / 2, H / 2, W, H, 0x2a1620, .62).setDepth(D).setInteractive().on('pointerdown', (p, x, y, ev) => { stop(ev); close(); }));
    all.push(this.add.nineslice(W / 2, cy, 'panel', null, 640, 860, 70, 70, 70, 70).setDepth(D + 1), T(W / 2, cy - 362, 46, '#8f1f35').setText('The menu').setDepth(D + 2), T(W / 2, cy - 308, 22, '#8a5a3a').setText('Two of a kind merge into the next').setDepth(D + 2));
    NAMES.forEach((nm, i) => {
      const y = cy - 236 + i * 84, goal = this.L.t == 'make' && this.L.tier == i;
      if (goal) all.push(this.add.rectangle(W / 2, y, 540, 76, 0xffd45c, .45).setDepth(D + 1.5));
      const im = this.add.image(W / 2 - 200, y, 'sushi_' + i).setDepth(D + 2); im.setScale(66 / im.height);
      all.push(im, T(W / 2 - 140, y, 30, '#4a2c2a').setOrigin(0, .5).setText(nm).setDepth(D + 2), T(W / 2 + 262, y, 20, goal ? '#8f1f35' : '#8a5a3a').setOrigin(1, .5).setText(goal ? 'this level\u2019s goal' : i ? `2 × ${NAMES[i - 1].toLowerCase()}` : 'dropped').setDepth(D + 2));
    });
    all.push(T(W / 2, cy + 384, 20, '#8a5a3a').setText('Tap anywhere to close').setDepth(D + 2));
  }
  showGoal() {
    if (!saved.tut && this.mode != 'tut') return this.showTutorial();
    if (this.goalCard && this.goalCard.active) this.goalCard.destroy(); const L = this.L, T = this.T, kids = [];
    kids.push(L.t == 'make' ? this.add.nineslice(0, 62, 'panel', null, 640, 474, 70, 70, 70, 70) : this.add.nineslice(0, 0, 'panel', null, 600, 350, 70, 70, 70, 70));
    kids.push(T(0, -112, 24, '#8a5a3a').setText(`LEVEL ${this.lv + 1}` + (L.boss ? '  ·  BOSS' : '')));
    kids.push(T(L.t == 'make' ? -70 : 0, -40, 46, '#8f1f35', { wordWrap: { width: L.t == 'make' ? 360 : 520 } }).setText(L.txt));
    if (L.t == 'make') kids.push(this.add.image(190, -36, 'sushi_' + L.tier).setScale(Math.min(1, 62 / RAD[L.tier])));
    kids.push(T(0, 62, 24, '#4a2c2a', { wordWrap: { width: 520 } }).setText(`You have ${L.drops} drops. ` + (L.t == 'make' ? 'Two of a kind merge into the next sushi.' : 'Bigger merges and quick chains score more.')));
    if (L.t == 'make') {   // the recipe: what to merge, in order, to reach the target
      const n = L.tier + 1, step = Math.min(92, 500 / n), x0 = -(n - 1) * step / 2;
      for (let i = 0; i < n; i++) { const im = this.add.image(x0 + i * step, 190, 'sushi_' + i); im.setScale((i == L.tier ? 64 : 48) / im.height); kids.push(im); if (i < n - 1) kids.push(T(x0 + i * step + step / 2, 186, 26, '#8f1f35').setText('→')); }
      kids.push(T(0, 246, 19, '#8a5a3a').setText('Merge two of a kind to move along the row'));
    }
    kids.push(T(0, 116, 18, '#8a5a3a').setText('Every clear pays coins for your cafe'));
    const c = this.goalCard = this.add.container(W / 2, 800, kids).setDepth(40).setScale(.6).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 260, ease: 'Back.out' });
    this.time.delayedCall(L.t == 'make' ? 5200 : 3800, () => this.hideGoal(c));
  }
  hideGoal(c = this.goalCard) { if (!c || !c.active || c.leaving) return; c.leaving = 1; this.tweens.add({ targets: c, alpha: 0, y: 740, duration: 220, onComplete: () => c.destroy() }); }
  startLevel(i) {
    this.clearPanel(); this.pieces.slice().forEach(p => this.kill(p)); this.mq = [];
    this.lv = i; this.L = LEVELS[i]; saved.level = i; store();
    this.score = 0; this.drops = this.L.drops; this.made = 0; this.meter = 0; this.merges = 0; this.chain = 0; this.chainT = 0; this.danger = 0; this.idle = 0; this.lastDrop = 0; this.dropped = 0;
    this.cur = this.roll(); this.next = this.roll(); this.mode = 'play'; this.matter.world.resume();
    this.held.setVisible(true); this.sticks.setVisible(true); this.aim(W / 2);
    this.hint.setText(i == 0 ? 'Drag to aim, let go to drop' : this.L.wasabi && !saved.seenWasabi ? 'Wasabi only clears when two touch!' : this.L.boss ? 'Boss level!' : '').setAlpha(1);
    if (this.L.wasabi) { saved.seenWasabi = 1; store(); }
    this.menuRing.setVisible(this.L.t == 'make').setX(this.menuX(this.L.tier || 0));
    this.refresh(); this.showGoal();
  }
  roll() { const r = Math.random(); if (this.L.wasabi && this.dropped > 3 && Math.random() < this.L.wasabi) return -1; return r < .45 ? 0 : r < .8 ? 1 : 2; }
  key(t) { return t < 0 ? 'sushi_wasabi' : 'sushi_' + t; }
  rad(t) { return t < 0 ? WAS_R : RAD[t]; }
  aim(x) {
    const r = this.rad(this.cur); x = Phaser.Math.Clamp(x, BOX.l + r + 2, BOX.r - r - 2);
    this.held.setTexture(this.key(this.cur)).setPosition(x, HOLDY); this.sticks.setPosition(x + 4, HOLDY - r + 6);
    const g = this.guide; g.clear(); g.fillStyle(0x8f1f35, .35); for (let y = HOLDY + r + 14; y < BOX.b - 10; y += 30)g.fillCircle(x, y, 4);
  }
  drop() {
    const t = this.time.now; if (this.mode != 'play' || t - this.lastDrop < 420 || this.drops <= 0) return; this.lastDrop = t;
    const x = this.held.x; this.spawn(this.cur, x, HOLDY, true); this.drops--; this.dropped++; this.idle = 0; sfx.drop();
    this.tweens.add({ targets: this.sticks, angle: { from: -14, to: 0 }, duration: 260 }); this.tweens.add({ targets: this.hint, alpha: 0, duration: 400 });
    this.cur = this.next; this.next = this.roll(); this.held.setVisible(false); this.guide.clear();
    this.time.delayedCall(380, () => { if (this.mode == 'play' && this.drops > 0) { this.held.setVisible(true); this.aim(x); this.held.setScale(.5); this.tweens.add({ targets: this.held, scale: 1, duration: 140, ease: 'Back.out' }); } });
    this.refresh();
  }
  spawn(tier, x, y, dropped) {
    const r = this.rad(tier), p = this.matter.add.image(x, y, this.key(tier));
    p.setCircle(r, { restitution: .12, friction: .35, frictionAir: .012, density: .0012 }); p.tier = tier; p.born = this.time.now; p.setDepth(5 + (tier < 0 ? 0 : tier) * .01);
    if (!dropped) { const f = this.add.circle(x, y, r, 0xffffff, .85).setDepth(6); this.tweens.add({ targets: f, scale: 1.35, alpha: 0, duration: 260, ease: 'Quad.out', onComplete: () => f.destroy() }); } else p.setVelocity(0, 9);
    this.pieces.push(p); return p;
  }
  kill(p) { if (!p || p.dead) return; p.dead = true; this.pieces = this.pieces.filter(q => q !== p); p.destroy(); }
  doMerge(a, b) {
    const t = a.tier, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; this.kill(a); this.kill(b); this.idle = 0;
    if (t < 0) { burst(this, x, y, 'fx_puff', 6, 70); sfx.puff(); this.score += 50; floatTx(this, x, y, '+50', '#b9dc86'); this.refresh(); return; }
    const tn = this.time.now; this.chain = tn - this.chainT < 1400 ? this.chain + 1 : 1; this.chainT = tn; const mult = Math.min(3, 1 + (this.chain - 1) * .5);
    if (t == 6) {
      const pts = 5000; this.score += pts; floatTx(this, x, y, 'SUSHI FEAST! +5,000', '#ffd45c', 44); this.cameras.main.shake(250, .008); sfx.win();
      this.pieces.filter(p => p.y < (BOX.t + BOX.b) / 2).forEach(p => { burst(this, p.x, p.y, 'fx_sparkle', 5, 50); this.kill(p); });
    } else {
      const nt = t + 1, r = RAD[nt], p = this.spawn(nt, Phaser.Math.Clamp(x, BOX.l + r, BOX.r - r), Math.min(y, BOX.b - r)); const pts = Math.round(PTS[nt] * mult);
      this.score += pts; if (this.L.t == 'make' && nt == this.L.tier) { this.made++; floatTx(this, p.x, p.y - r - 30, `${Math.min(this.made, this.L.n)}/${this.L.n}`, '#ffd45c', 44); sfx.coin(); buzz(18); this.tweens.add({ targets: [this.goalTx, this.goalSub], scale: { from: 1.25, to: 1 }, duration: 320, ease: 'Back.out' }); }
      floatTx(this, x, y, '+' + pts + (mult > 1 ? `  ×${mult}` : ''), mult > 1 ? '#ffd45c' : '#fff3ea', 28 + nt * 3); burst(this, x, y, nt >= 4 ? 'fx_sparkle' : 'fx_petal', 5 + nt * 2, 40 + r);
      sfx.merge(nt); if (this.chain > 1) sfx.combo(this.chain); if (nt >= 4) this.cameras.main.shake(90, .002 * nt);
    }
    this.merges++;
    this.refresh();
  }
  goalMet() { return this.L.t == 'make' ? this.made >= this.L.n : this.score >= this.L.n; }
  refresh() {
    const L = this.L; this.scoreTx.setText(this.score.toLocaleString()); this.goalTx.setText(L.txt);
    this.goalSub.setText(`Level ${this.lv + 1} · ` + (L.t == 'make' ? `${Math.min(this.made, L.n)} of ${L.n}` : `${Math.min(this.score, L.n).toLocaleString()} of ${L.n.toLocaleString()}`));
    this.nextImg.setTexture(this.key(this.next)).setScale(Math.min(1, 34 / this.rad(this.next)));
    this.dropTx.setText('×' + this.drops).setColor(this.drops <= 5 ? '#e8394a' : '#4a2c2a');
    this.coinTx.setText(saved.cafe.coins.toLocaleString()); this.cafeDot.setVisible(!!cafeAlert());
  }
  update(t, dt) {
    bgmTick(); if (this.mode != 'play') return;
    const seen = new Set(); for (const [a, b] of this.mq.splice(0)) { if (a.dead || b.dead || seen.has(a) || seen.has(b)) continue; seen.add(a); seen.add(b); this.doMerge(a, b); if (this.mode != 'play') return; }
    for (const p of this.pieces.slice()) if (p.y > BOX.b + 300 || p.x < -100 || p.x > W + 100) this.kill(p);
    const over = this.pieces.some(p => t - p.born > 1600 && p.y - this.rad(p.tier) < DANGER && Math.abs(p.body.velocity.y) < 1.5);
    this.danger = over ? this.danger + dt : Math.max(0, this.danger - dt * 2);
    const g = this.dangerG, a = over ? (Math.sin(t / 90) + 1) / 2 : 0; g.clear(); g.lineStyle(6, 0xe8394a, .4 + a * .6); for (let x = BOX.l + 10; x < BOX.r - 20; x += 38)g.lineBetween(x, DANGER, x + 20, DANGER);
    this.warn.setVisible(this.danger > 300).setAlpha(.6 + .4 * Math.sin(t / 90));
    if (this.goalMet()) return this.finish(true);
    if (this.danger > 2200) return this.finish(false, 'The bento overflowed.');
    if (this.drops <= 0) { const still = this.pieces.every(p => p.body.speed < .4); this.idle = still ? this.idle + dt : 0; if (this.idle > 1500 || t - this.lastDrop > 7000) return this.finish(false, 'Out of drops.'); }
  }
  goCafe() { this.aiming = false; if (this.mode == 'end') return this.scene.start('cafe'); this.scene.pause(); this.scene.launch('cafe', { from: 'play' }); }   // mid-level: the cafe opens over the paused box
  finish(win, why) {
    this.mode = 'end'; this.matter.world.pause(); this.warn.setVisible(false); this.held.setVisible(false); this.sticks.setVisible(false); this.guide.clear(); this.clearPanel();
    const S = saved.cafe, L = this.L, T = this.T, stars = win ? starsFor(this.drops, L.drops) : 0, rw = [];
    if (win) {
      saved.best[this.lv] = Math.max(saved.best[this.lv] || 0, stars); const first = !saved.cleared[this.lv], pay = payFor(this.lv, stars, this.score, first); S.coins += pay; rw.push(['icon_token', `+${pay} coins for the cafe` + (first ? ' (first clear bonus!)' : '')]);
      this.coinTx.setText(S.coins.toLocaleString()); saved.cleared[this.lv] = 1; if (this.lv < LEVELS.length - 1) saved.level = this.lv + 1; store(); sfx.win(); burst(this, W / 2, 560, 'fx_sparkle', 18, 320, 70); burst(this, W / 2, 560, 'fx_petal', 18, 360, 70);
    } else sfx.lose();
    const last = this.lv == LEVELS.length - 1, ph = win ? 800 + rw.length * 64 : 760, py = 860; mkPanel(this, this.panel, W / 2, py, 660, ph);
    let y = py - ph / 2 + 90; const add = o => { this.panel.push(o); return o; };
    add(T(W / 2, y, 54, '#8f1f35').setText(win ? 'Level clear!' : 'Oh no!').setDepth(61)); y += 62;
    add(T(W / 2, y, 24, '#c98a1a').setText(win ? 'ごちそうさま！' : 'もういっかい！').setDepth(61)); y += 60;
    add(T(W / 2, y, 26, '#4a2c2a', { wordWrap: { width: 540 } }).setText(win ? (last ? 'That was every level. Thanks for playing!' : `${L.txt}, with ${this.drops} drops to spare.`) : why + ' Retrying is free.').setDepth(61)); y += 86;
    if (win) {
      [0, 1, 2].forEach(i => { const s = add(this.add.image(W / 2 - 110 + i * 110, y, i < stars ? 'icon_star_full' : 'icon_star_empty').setDepth(61).setScale(0)); this.tweens.add({ targets: s, scale: i == 1 ? .95 : .8, duration: 300, delay: 200 + i * 160, ease: 'Back.out' }); }); y += 96;
      rw.forEach(([ic, tx]) => { const im = add(this.add.image(150, y, ic).setDepth(61)); im.setScale(54 / Math.max(im.width, im.height)); add(T(190, y, 23, '#4a2c2a', { align: 'left', wordWrap: { width: 440 } }).setOrigin(0, .5).setText(tx).setDepth(61)); y += 64; }); y += 30;
    } else { const c = add(catSprite(this, saved.cafe.cats[0] || { id: 'mochi', acc: 'none' }, 'sleep', W / 2, y + 120, .34).setDepth(61)); y += 170; }
    const B = (label, kind, cb) => { const b = mkBtn(this, this.panel, W / 2, y, 460, label, kind, cb, { h: 96 }); y += 108; return b; };
    if (win && !last) this.btn = B('Next level', 'berry', () => this.startLevel(this.lv + 1)).press;
    else if (win) this.btn = B('Play again', 'berry', () => this.startLevel(0)).press;
    else this.btn = B('Try again', 'berry', () => this.startLevel(this.lv)).press;
    if (win) B('Replay level', 'cream', () => this.startLevel(this.lv));
    B(win ? 'Back to the cafe' : 'Cheer up at the cafe', 'gold', () => this.goCafe());
  }
}
