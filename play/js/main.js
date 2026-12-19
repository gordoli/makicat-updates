'use strict';
// Boot, title screen and game setup.
class Title extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    const T = mkTx(this); this.add.image(W / 2, H / 2, 'bg_title'); petals(this, 1, 500); setBars('bg_title');
    const logo = this.add.image(W / 2, 330, 'logo').setDepth(2), name = T(W / 2, 318, 104, '#8f1f35', { stroke: '#fff8ee', strokeThickness: 10 }).setText('MakiCat').setDepth(3), jp = T(W / 2, 404, 26, '#e58aa3').setText('まきキャット').setDepth(3);
    this.tweens.add({ targets: [logo, name, jp], y: '-=10', duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const hero = this.add.image(W / 2, 880, 'title_hero').setDepth(2); this.tweens.add({ targets: hero, angle: { from: -2, to: 2 }, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); this.tweens.add({ targets: hero, y: 866, scaleY: 1.02, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const lv = Math.min(saved.level, LEVELS.length - 1), arr = [];
    mkBtn(this, arr, W / 2, 1290, 520, lv ? `Play · Level ${lv + 1}` : 'Play', 'berry', () => this.scene.start('play', { level: lv }), { h: 120, size: 40, depth: 5 });
    mkBtn(this, arr, W / 2, 1430, 520, 'Cat cafe', 'gold', () => this.scene.start('cafe', { from: 'title' }), { h: 100, size: 32, depth: 5 });
    this.dot = this.add.image(628, 1392, 'speech_alert').setScale(.5).setDepth(7).setVisible(!!cafeAlert());
    T(W / 2, 1560, 21, '#fff3ea', { stroke: '#4a2c2a', strokeThickness: 5 }).setText('Drop sushi · merge it · defend it from hungry cats').setDepth(3);
    window.TITLE = this;
  }
  update() { bgmTick('home'); }
}
class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() { const L = (k, f) => this.load.image(k, 'assets/game/spring/' + f + '.webp'); ITEMS.forEach(i => { if (i.t == 'deco') { if (!i.old) L('deco_' + i.id, 'deco_' + i.id); } else { L('ico_' + i.id, 'ico_' + i.id); if (!i.old) L('acc_' + i.id, 'acc_' + i.id); } }); Object.keys(RAR).forEach(r => L('rarity_' + r, 'rarity_' + r)); }
  create() { Object.keys(CANV).forEach(k => this.textures.addCanvas(k, CANV[k])); const q = new URLSearchParams(location.search); this.scene.start(q.get('scene') || 'cafe'); }
}
(async () => {
  await loadArt();
  try { await Promise.race([document.fonts.load('40px "Mochiy Pop One"', 'MakiCatねこ'), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
  document.getElementById('load').remove();
  window.GAME = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, backgroundColor: '#ffd9dc',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'matter', matter: { gravity: { y: 2.2 }, positionIterations: 8, velocityIterations: 6 } },
    render: { antialias: true, roundPixels: false }, scene: [Boot, Title, Play, Cafe, Visit, Matcha, Wardrobe],
  });
})();
