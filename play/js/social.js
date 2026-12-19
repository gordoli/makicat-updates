'use strict';
// Friends: a friend code, visits to each other's cafes, paw stamps and one gift a day. Talks to the small service in server/.
// Nothing is sent until the player turns friends on. With no address set (BUILD.api), the whole feature stays hidden.
const NAME_A = ['Sleepy', 'Sunny', 'Cosy', 'Lucky', 'Fluffy', 'Tiny', 'Golden', 'Moonlit', 'Happy', 'Quiet', 'Sweet', 'Drowsy'], NAME_B = ['Paw', 'Mochi', 'Sakura', 'Matcha', 'Whisker', 'Onigiri', 'Lantern', 'Taiyaki', 'Koi', 'Yuzu', 'Bamboo', 'Cushion'];
const cafeName = n => Array.isArray(n) && NAME_A[n[0]] && NAME_B[n[1]] ? `${NAME_A[n[0]]} ${NAME_B[n[1]]} Cafe` : 'A cat cafe';
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', niceCode = c => c ? c.slice(0, 3) + '-' + c.slice(3) : '';
const STAMP = { paw: 'icon_paw_full', heart: 'fx_heart', star: 'icon_star_full', sushi: 'sushi_0' };
const GIFT = { sushi: { n: 'Sushi for the cats', got: 'sushi for your cats', cost: 20, icon: 'sushi_2' }, coins: { n: 'Pouch of 30 coins', got: '30 coins', cost: 30, icon: 'icon_token' }, ticket: { n: 'Gachapon ticket', got: 'a gachapon ticket', cost: 100, icon: 'capsule_2' } };
const SAYS = { offline: "Can't reach the friends service. Check your connection and try again.", no_such_code: 'No cafe has that code. Check it with your friend.', thats_you: "That's your own code! Send it to a friend.", already: 'You already did that today. Come back tomorrow!', not_friends: "You aren't friends any more.", you_full: 'Your friends list is full.', they_full: "Your friend's list is full.", slow_down: 'Too many tries. Wait a while and try again.' };
const SOC = window.SOC = {
  get api() { return (window.BUILD && BUILD.api) || ''; },
  get me() { return saved.soc || (saved.soc = { on: 0, name: [Math.random() * 12 | 0, Math.random() * 12 | 0], friends: [], mail: [], got: [], book: [] }); },
  say: e => SAYS[e.message] || 'Something went wrong. Please try again.',
  // what visitors can see: cats, what they wear, and the room. Never coins, levels or anything else.
  cafe() { const S = saved.cafe; return { cats: S.cats.map(c => ({ id: c.id, look: lookOf(c) })), room: S.room.map(r => ({ id: r.id, x: r.x, y: r.y })) }; },
  async call(path, body) {
    const M = SOC.me, ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000); let r, j;
    try { r = await fetch(SOC.api + path, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', ...(M.id ? { Authorization: `Bearer ${M.id}.${M.secret}` } : {}) }, body: JSON.stringify(body || {}) }); j = await r.json(); } catch (e) { throw new Error('offline'); } finally { clearTimeout(t); }
    if (!r.ok) throw new Error(j.error || 'server'); return j;
  },
  async join() { const M = SOC.me, j = await SOC.call('/join', { name: M.name, cafe: SOC.cafe() }); Object.assign(M, j, { on: 1 }); store(); return SOC.sync(); },
  async sync() {
    const M = SOC.me; if (!SOC.api || !M.on) return; const j = await SOC.call('/sync', { name: M.name, cafe: SOC.cafe() }); if (!M.on) return;
    M.code = j.code; M.friends = j.friends; SOC.at = Date.now(); const again = j.mail.filter(m => M.got.includes(m.id)).map(m => m.id); if (again.length) SOC.call('/take', { ids: again }).catch(() => { });
    M.mail = j.mail.filter(m => !M.got.includes(m.id)); store();
  },
  quiet() { return SOC.api && SOC.me.on ? SOC.sync().catch(() => { }) : Promise.resolve(); },
  gifts() { return SOC.me.mail.filter(m => m.kind == 'gift' && GIFT[m.what]); },
  // Opens the gifts or the stamps that came. It is saved here before the service hears about it, so a dropped connection can't lose or double a gift.
  open(kind) {
    const M = SOC.me, S = saved.cafe, mail = M.mail.filter(m => m.kind == kind), gifts = kind == 'gift' ? SOC.gifts() : []; M.mail = M.mail.filter(m => m.kind != kind); M.got = [...M.got, ...mail.map(m => m.id)].slice(-300);
    gifts.forEach(m => { if (m.what == 'ticket') S.tix++; else if (m.what == 'sushi' && S.fridge.length < 9) S.fridge = [...S.fridge, 2].sort((a, b) => b - a); else S.coins += m.what == 'coins' ? 30 : 20; });
    M.book = [...mail.filter(m => m.kind == 'stamp' && STAMP[m.what]).map(m => ({ name: m.name, what: m.what, at: m.at })).reverse(), ...M.book].slice(0, 30); store();
    if (mail.length) SOC.call('/take', { ids: mail.map(m => m.id) }).catch(() => { }); return gifts;
  },
  key: () => Array.from({ length: 16 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.random() * 32 | 0]).join(''),
  async share() {
    const text = `Come and visit my cat cafe in MakiCat! My friend code is ${niceCode(SOC.me.code)}${window.BUILD && BUILD.web ? `\nPlay here: ${BUILD.web}` : ''}`; await lifted();
    try { if (PLUG.Share) { await PLUG.Share.share({ text }); return ''; } if (navigator.share) { await navigator.share({ text }); return ''; } } catch (e) { if (/cancel|abort/i.test(e.name + (e.message || ''))) return ''; }
    try { await navigator.clipboard.writeText(text); return 'Copied. Paste it to your friend.'; } catch (e) { return `Send your friend this code: ${niceCode(SOC.me.code)}`; }
  },
};
const daysAgo = d => d < 1 ? 'here today' : d < 2 ? 'here yesterday' : d < 30 ? `here ${d} days ago` : 'away for a while';
// ---------- panels in your own cafe ----------
Object.assign(Cafe.prototype, {
  // Runs something online from a panel. If the panel has been closed or swapped by the time it answers, the answer is not shown.
  async online(fn, note) { if (this.waiting) return; const p = this.panel; this.waiting = 1; note && note.active && note.setText('One moment…'); const here = () => this.scene.isActive() && this.panel === p; try { const r = await fn(); this.waiting = 0; return here() ? { r } : null; } catch (e) { this.waiting = 0; if (here() && note && note.active) note.setText(SOC.say(e)); return null; } },
  friendDot() { const M = SOC.me; if (!this.frDot) return; this.frDot.setVisible(!!M.mail.length); const n = SOC.gifts().length; if (!n || this.giftBox) { if (!n && this.giftBox) { this.giftBox.destroy(); this.giftBox = null; } return; }
    const b = this.giftBox = this.inRoom(() => this.add.image(700, 1420, 'fx_gift').setOrigin(.5, .9).setScale(1.05).setDepth(this.dy(1420)).setInteractive({ useHandCursor: true })); this.tweens.add({ targets: b, angle: { from: -5, to: 5 }, duration: 160, yoyo: true, repeat: -1, repeatDelay: 0, hold: 40, ease: 'Sine.inOut' });
    b.on('pointerdown', (p, x, y, ev) => { stop(ev); audio(); if (!this.panel.length && !this.busy && !this.decoMode) this.openGifts(); }); },
  openGifts() {
    const T = this.T, g = SOC.open('gift'); this.refresh(); this.friendDot(); if (!g.length) return; this.clear(); sfx.reveal(1); buzz(40); this.inRoom(() => burst(this, 700, 1370, 'fx_sparkle', 14, 170, 30));
    const show = g.slice(0, 5), h = 370 + show.length * 100 + (g.length > 5 ? 40 : 0); let y = 820 - h / 2 + 90; mkPanel(this, this.panel, W / 2, 820, 660, h); this.add_(T(W / 2, y, 40, '#8f1f35').setText(g.length == 1 ? 'A gift for you!' : `${g.length} gifts for you!`)); y += 100;
    show.forEach(m => { const G = GIFT[m.what], im = this.add_(this.add.image(140, y, G.icon)), s = 72 / Math.max(im.width, im.height); im.setScale(0); this.tweens.add({ targets: im, scale: s, duration: 360, ease: 'Back.out' }); this.add_(T(200, y - 16, 25, '#4a2c2a').setOrigin(0, .5).setText(G.got[0].toUpperCase() + G.got.slice(1))); this.add_(T(200, y + 18, 19, '#8a5a3a').setOrigin(0, .5).setText('from ' + cafeName(m.name))); y += 100; });
    if (g.length > 5) { this.add_(T(W / 2, y - 20, 22, '#4a2c2a').setText(`and ${g.length - 5} more`)); y += 40; } mkBtn(this, this.panel, W / 2, y + 30, 380, 'Thank you!', 'berry', () => this.clear());
  },
  openFriends(page = 0, note) {
    const M = SOC.me, T = this.T; if (!M.on) return this.friendsIntro(); this.clear(); mkPanel(this, this.panel, W / 2, 820, 700, 1250); const F = M.friends, per = 4, n = Math.max(1, Math.ceil(F.length / per)); page = Math.min(page, n - 1);
    this.add_(T(W / 2, 262, 42, '#8f1f35').setText('Friends')); this.add_(T(W / 2, 318, 25, '#4a2c2a').setText(cafeName(M.name)));
    this.add_(this.add.rectangle(W / 2, 400, 620, 96, 0xfff9ee).setStrokeStyle(3, 0xe6cfa8)); this.add_(T(100, 382, 17, '#8a5a3a').setOrigin(0, .5).setText('Your friend code')); this.add_(T(100, 414, 34, '#4a2c2a').setOrigin(0, .5).setText(niceCode(M.code)));
    const st = this.add_(T(W / 2, 1106, 21, '#8f1f35', { wordWrap: { width: 600 } }).setText(note || '')); mkBtn(this, this.panel, 586, 400, 190, 'Send it', 'gold', async () => { const s = await SOC.share(); if (st.active) st.setText(s); }, { h: 72, size: 24 });
    if (!F.length) { this.add_(catSprite(this, saved.cafe.cats[0] || { id: 'mochi', acc: 'none' }, 'cute', W / 2, 760, .5)); this.add_(T(W / 2, 850, 25, '#4a2c2a', { wordWrap: { width: 540 }, lineSpacing: 6 }).setText('No friends here yet. Send your code to someone, or type in theirs.')); }
    F.slice(page * per, page * per + per).forEach((f, i) => {
      const y = 532 + i * 134; this.add_(this.add.rectangle(W / 2, y, 620, 120, i % 2 ? 0xfff9ee : 0xfbead2).setStrokeStyle(2, 0xe6cfa8)); if (CAT(f.face)) { const c = this.add_(this.add.image(128, y, `cat_${f.face}_cute`)); c.setScale(104 / c.height); }
      this.add_(T(188, y - 18, 24, '#4a2c2a').setOrigin(0, .5).setText(cafeName(f.name))); this.add_(T(188, y + 20, 18, '#8a5a3a').setOrigin(0, .5).setText(`${f.cats} cat${f.cats == 1 ? '' : 's'} · ${daysAgo(f.days)}`)); if (!f.gifted) { const g = this.add_(this.add.image(524, y - 34, 'fx_gift')); g.setScale(.3).setAlpha(.9); }
      mkBtn(this, this.panel, 612, y, 150, 'Visit', 'gold', async () => { const a = await this.online(() => SOC.call('/visit', { id: f.id }), st); if (a) this.scene.start('visit', { f, cafe: a.r.cafe, name: a.r.name }); }, { h: 76, size: 26 });
    });
    if (n > 1) { mkBtn(this, this.panel, 130, 1054, 90, '‹', 'cream', () => this.openFriends((page + n - 1) % n), { h: 64, size: 30 }); this.add_(T(W / 2, 1054, 21, '#4a2c2a').setText(`${page + 1} / ${n}`)); mkBtn(this, this.panel, W - 130, 1054, 90, '›', 'cream', () => this.openFriends((page + 1) % n), { h: 64, size: 30 }); }
    mkBtn(this, this.panel, 232, 1190, 300, 'Add a friend', 'berry', () => this.addFriend(), { h: 88, size: 26 }); mkBtn(this, this.panel, 548, 1190, 300, 'Guestbook', 'cream', () => this.guestbook(), { h: 88, size: 26 });
    mkBtn(this, this.panel, 232, 1330, 300, 'Settings', 'cream', () => this.friendSettings(), { h: 88, size: 26 }); mkBtn(this, this.panel, 548, 1330, 300, 'Close', 'cream', () => this.clear(), { h: 88, size: 26 });
    if (!note && Date.now() - (SOC.at || 0) > 15000) { const p = this.panel; SOC.sync().then(() => { if (this.scene.isActive()) { this.friendDot(); if (this.panel === p && !this.waiting) this.openFriends(page); } }).catch(e => { if (this.panel === p && st.active) st.setText(SOC.say(e)); }); }
  },
  friendsIntro() {
    const M = SOC.me, T = this.T; this.clear(); mkPanel(this, this.panel, W / 2, 820, 680, 980); this.add_(T(W / 2, 398, 42, '#8f1f35').setText('Visit your friends!'));
    ['cat_udon_cute', 'fx_gift', 'cat_mochi_yum'].forEach((k, i) => { const im = this.add_(this.add.image(250 + i * 140, 492, k)); im.setScale((i == 1 ? 74 : 116) / im.height); });
    this.add_(T(W / 2, 690, 22, '#4a2c2a', { wordWrap: { width: 560 }, lineSpacing: 7 }).setText('See their cafe, leave a paw stamp and give one gift a day.\n\nFriends can see your cats, outfits and decorations. There are no real names and no messages. You can turn this off at any time.'));
    this.add_(T(W / 2, 846, 19, '#8a5a3a').setText('Your cafe is called')); const nm = this.add_(T(W / 2, 886, 30, '#4a2c2a').setText(cafeName(M.name))), st = this.add_(T(W / 2, 1022, 21, '#8f1f35', { wordWrap: { width: 580 } }));
    mkBtn(this, this.panel, W / 2, 956, 320, 'Another name', 'cream', () => { M.name = [Math.random() * 12 | 0, Math.random() * 12 | 0]; store(); nm.setText(cafeName(M.name)); }, { h: 70, size: 22 });
    mkBtn(this, this.panel, W / 2, 1100, 560, 'Turn on friends', 'berry', async () => { if (await this.online(() => SOC.join(), st)) this.openFriends(0, 'Send your code to a friend to get started.'); }, { size: 30 }); mkBtn(this, this.panel, W / 2, 1220, 560, 'Not now', 'cream', () => this.clear(), { size: 28, h: 90 });
  },
  // A keypad rather than the phone's keyboard, which would push the game about. Codes never use I, L, O, 0 or 1.
  addFriend() {
    const T = this.T; let code = ''; this.clear(); mkPanel(this, this.panel, W / 2, 820, 720, 1250); this.add_(T(W / 2 + 20, 272, 34, '#8f1f35').setText("Type your friend's code"));
    const box = Array.from({ length: 6 }, (_, i) => { const x = 150 + i * 88 + (i > 2 ? 40 : 0); this.add_(this.add.rectangle(x, 390, 76, 96, 0xfff9ee).setStrokeStyle(4, 0xe6cfa8)); return this.add_(T(x, 388, 48, '#4a2c2a')); }), st = this.add_(T(W / 2, 482, 21, '#8f1f35', { wordWrap: { width: 600 } })), show = () => { box.forEach((t, i) => t.setText(code[i] || '')); st.setText(''); };
    [...CODE_ABC].forEach((ch, i) => { mkBtn(this, this.panel, 115 + (i % 6) * 110, 566 + Math.floor(i / 6) * 92, 100, ch, 'cream', () => { if (code.length < 6) { code += ch; show(); } }, { h: 80, size: 30 }); });
    mkBtn(this, this.panel, 302, 1026, 200, 'Delete', 'cream', () => { code = code.slice(0, -1); show(); }, { h: 80, size: 24 });
    mkBtn(this, this.panel, 544, 1026, 260, 'Paste', 'cream', async () => { let t = ''; await lifted(); try { t = await navigator.clipboard.readText(); } catch (e) { } if (!st.active) return; const m = t.toUpperCase().match(/\b([A-HJKMNP-Z2-9]{3})-?([A-HJKMNP-Z2-9]{3})\b(?!.*\b[A-HJKMNP-Z2-9]{3}-[A-HJKMNP-Z2-9]{3}\b)/); if (m) { code = m[1] + m[2]; show(); } else st.setText('No friend code to paste. Type it in instead.'); }, { h: 80, size: 24 });
    mkBtn(this, this.panel, W / 2, 1170, 600, 'Add friend', 'berry', async () => { if (code.length < 6) return st.setText('A code has six letters and numbers.'); const a = await this.online(async () => { const f = await SOC.call('/friend', { code }); await SOC.sync().catch(() => { }); return f; }, st); if (a) { sfx.reveal(1); this.openFriends(0, `You and ${cafeName(a.r.name)} are friends now!`); } }, { size: 30 });
    mkBtn(this, this.panel, W / 2, 1310, 600, 'Back', 'cream', () => this.openFriends(), { size: 28, h: 90 });
  },
  guestbook() {
    const M = SOC.me, T = this.T; if (M.mail.some(m => m.kind == 'stamp')) { SOC.open('stamp'); this.friendDot(); }
    this.clear(); mkPanel(this, this.panel, W / 2, 820, 700, 1250); this.add_(T(W / 2, 270, 42, '#8f1f35').setText('Guestbook')); const B = M.book.slice(0, 8);
    if (!B.length) this.add_(T(W / 2, 760, 25, '#4a2c2a', { wordWrap: { width: 520 }, lineSpacing: 6 }).setText('No stamps yet. When a friend visits, they can leave one here.'));
    B.forEach((s, i) => { const y = 380 + i * 106; this.add_(this.add.rectangle(W / 2, y, 620, 94, i % 2 ? 0xfff9ee : 0xfbead2).setStrokeStyle(2, 0xe6cfa8)); const im = this.add_(this.add.image(130, y, STAMP[s.what])); im.setScale(62 / Math.max(im.width, im.height)).setAngle((i % 3 - 1) * 10); this.add_(T(186, y - 14, 23, '#4a2c2a').setOrigin(0, .5).setText(cafeName(s.name))); this.add_(T(186, y + 20, 17, '#8a5a3a').setOrigin(0, .5).setText(new Date(s.at).toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' }))); });
    mkBtn(this, this.panel, W / 2, 1330, 400, 'Back', 'berry', () => this.openFriends(), { h: 92, size: 28 });
  },
  friendSettings(sure) {
    const M = SOC.me, T = this.T; this.clear(); mkPanel(this, this.panel, W / 2, 820, 680, 900); this.add_(T(W / 2, 450, 40, '#8f1f35').setText('Friend settings')); this.add_(T(W / 2, 528, 20, '#8a5a3a').setText('Your cafe is called')); const nm = this.add_(T(W / 2, 572, 30, '#4a2c2a').setText(cafeName(M.name)));
    mkBtn(this, this.panel, W / 2, 660, 340, 'Another name', 'cream', () => { M.name = [Math.random() * 12 | 0, Math.random() * 12 | 0]; store(); SOC.at = 0; nm.setText(cafeName(M.name)); }, { h: 80, size: 24 });
    const st = this.add_(T(W / 2, 850, 22, '#4a2c2a', { wordWrap: { width: 560 }, lineSpacing: 6 }).setText(sure ? 'This deletes your online cafe, your friends list and any gifts you have not opened. It cannot be undone. Your game on this phone stays.' : 'Turning friends off deletes your online cafe and friends list. Your game on this phone stays.'));
    mkBtn(this, this.panel, W / 2, 1000, 560, sure ? 'Yes, delete it' : 'Turn off friends', sure ? 'berry' : 'cream', async () => { if (!sure) return this.friendSettings(1); if (await this.online(() => SOC.call('/leave').catch(e => { if (e.message != 'who') throw e; }), st)) { saved.soc = null; SOC.me; SOC.at = 0; store(); this.friendDot(); this.clear(); } }, { size: 28, h: 92 }); mkBtn(this, this.panel, W / 2, 1130, 560, sure ? 'Keep friends' : 'Back', sure ? 'cream' : 'berry', () => this.openFriends(), { size: 28, h: 92 });
  },
});
// ---------- a friend's cafe ----------
// The same room and the same busy cats, drawn from what your friend shared. Nothing here touches your own cafe except the cost of a gift.
class Visit extends Cafe {
  constructor() { super('visit'); }
  init(d) { this.f = d.f; this.name = d.name; const cats = [], c = d.cafe || {}; (c.cats || []).forEach(k => { if (CAT(k.id) && !cats.some(o => o.id == k.id)) cats.push({ id: k.id, look: k.look || {}, acc: 'none', fed: 1 }); }); this.their = { cats, room: (c.room || []).filter(r => ITEM(r.id)) }; }
  get S() { return this.their; }
  create() {
    const T = this.T = mkTx(this); this.panel = []; this.spr = new Map(); this.acts = []; this.busy = 0; this.waiting = 0; this.B = null; this.decoMode = false; this.drawRoom(); this.decoLayer = []; this.renderDecos();
    this.add.image(556, 1196, 'gacha_machine').setOrigin(.5, .94).setScale(.33).setDepth(6); this.add.image(712, 1204, 'jar_empty').setOrigin(.5, .934).setScale(.46).setDepth(8);
    const y0 = 70 + safeTop(), sign = this.add.graphics().setDepth(3); sign.fillStyle(0x4a2c2a, .25).fillRoundedRect(94, y0 - 40, 600, 108, 26); sign.fillStyle(0xf6e9c0).fillRoundedRect(90, y0 - 46, 600, 108, 26); sign.lineStyle(7, 0x86a95b).strokeRoundedRect(90, y0 - 46, 600, 108, 26);
    const t1 = T(W / 2, y0 - 12, 32, '#8f1f35').setText(cafeName(this.name)).setDepth(3.1), t2 = T(W / 2, y0 + 30, 19, '#8a5a3a').setText('You are visiting · tap a cat to pet it').setDepth(3.1);
    this.ui = [t1, t2]; this.chips = []; this.bar = []; this.ordBadge = T(0, 0, 10, '#fff').setVisible(false); const free = () => !this.panel.length && !this.busy;
    mkBtn(this, this.bar, 136, 1580, 244, 'Go home', 'cream', () => { if (free()) this.scene.start('cafe', { from: 'visit' }); }, { h: 92, size: 26, depth: 40 });
    this.stampBtn = mkBtn(this, this.bar, 390, 1580, 244, 'Leave a stamp', 'gold', () => { if (free()) this.pickStamp(); }, { h: 92, size: 21, depth: 40 }); this.giftBtn = mkBtn(this, this.bar, 644, 1580, 244, 'Give a gift', 'berry', () => { if (free()) this.pickGift(); }, { h: 92, size: 24, depth: 40 });
    const more = mkBtn(this, null, 700, y0 + 108, 120, 'More', 'cream', () => { if (free()) this.unfriend(); }, { h: 56, size: 20, depth: 40 }); this.ui.push(more.r, more.t);
    this.S.cats.forEach(c => this.addCat(c)); this.lookAround(sign); window.VISIT = this;
  }
  update() { bgmTick('home'); }
  openCat(c) { this.inRoom(() => { const sp = this.spr.get(c); if (sp && sp.active) floatTx(this, sp.x, sp.y - 190, CAT(c.id).name, '#fff3ea', 30, 41); }); }
  sent(key, title, sub) { this.clear(); mkPanel(this, this.panel, W / 2, 820, 620, 560); const im = this.add_(this.add.image(W / 2, 690, key)), s = 130 / Math.max(im.width, im.height); im.setScale(0); this.tweens.add({ targets: im, scale: s, duration: 420, ease: 'Back.out' }); sfx.reveal(1); buzz(30); burst(this, W / 2, 690, 'fx_sparkle', 12, 170, 64); this.add_(this.T(W / 2, 808, 36, '#8f1f35').setText(title)); this.add_(this.T(W / 2, 866, 22, '#4a2c2a', { wordWrap: { width: 500 } }).setText(sub)); mkBtn(this, this.panel, W / 2, 990, 360, 'Lovely', 'berry', () => this.clear(), { h: 92 }); }
  done(title, text) { this.clear(); mkPanel(this, this.panel, W / 2, 820, 620, 400); this.add_(this.T(W / 2, 712, 36, '#8f1f35').setText(title)); this.add_(this.T(W / 2, 796, 23, '#4a2c2a', { wordWrap: { width: 500 } }).setText(text)); mkBtn(this, this.panel, W / 2, 930, 340, 'OK', 'berry', () => this.clear(), { h: 92 }); }
  pickStamp() {
    const f = this.f, T = this.T; if (f.stamped) return this.done('Already stamped', 'You left a stamp here today. Come back tomorrow!'); const key = SOC.key(); this.clear(); mkPanel(this, this.panel, W / 2, 820, 660, 620); this.add_(T(W / 2, 600, 36, '#8f1f35').setText('Sign the guestbook')); const st = this.add_(T(W / 2, 916, 21, '#8f1f35', { wordWrap: { width: 560 } }).setText('Pick a stamp to leave.'));
    Object.keys(STAMP).forEach((k, i) => { const x = 171 + i * 146, bg = this.add_(this.add.rectangle(x, 760, 132, 132, 0xfff9ee).setStrokeStyle(4, 0xe6cfa8).setInteractive({ useHandCursor: true })), im = this.add_(this.add.image(x, 760, STAMP[k])); im.setScale(92 / Math.max(im.width, im.height)); bg.on('pointerdown', async (p, lx, ly, ev) => { stop(ev); audio(); sfx.tap(); const a = await this.online(() => SOC.call('/stamp', { id: f.id, what: k, key }), st); if (a) { f.stamped = 1; this.sent(STAMP[k], 'Stamped!', `${cafeName(this.name)} will find it in the guestbook.`); } }); });
    mkBtn(this, this.panel, W / 2, 1020, 340, 'Back', 'cream', () => this.clear(), { h: 88, size: 26 });
  }
  pickGift() {
    const f = this.f, T = this.T, S = saved.cafe; if (f.gifted) return this.done('One gift a day', 'You gave a gift here today. Come back tomorrow!'); const key = SOC.key(); this.clear(); mkPanel(this, this.panel, W / 2, 820, 700, 900); this.add_(T(W / 2, 462, 38, '#8f1f35').setText('Leave a gift')); this.add_(T(W / 2, 516, 22, '#4a2c2a').setText(`You have ${S.coins.toLocaleString()} coins`)); const st = this.add_(T(W / 2, 1024, 21, '#8f1f35', { wordWrap: { width: 600 } }).setText('It will be waiting in their cafe.'));
    Object.keys(GIFT).forEach((k, i) => { const G = GIFT[k], y = 618 + i * 132; this.add_(this.add.rectangle(W / 2, y, 620, 116, i % 2 ? 0xfff9ee : 0xfbead2).setStrokeStyle(2, 0xe6cfa8)); const im = this.add_(this.add.image(132, y, G.icon)); im.setScale(80 / Math.max(im.width, im.height)); this.add_(T(192, y, 25, '#4a2c2a').setOrigin(0, .5).setText(G.n));
      mkBtn(this, this.panel, 612, y, 156, String(G.cost), S.coins >= G.cost ? 'gold' : 'cream', async () => {
        if (S.coins < G.cost) return st.setText(`You need ${G.cost - S.coins} more coins for that.`); if (this.paying) return;
        // the coins go the moment the service says yes, even if this panel has been closed meanwhile
        this.paying = 1; const a = await this.online(async () => { await SOC.call('/gift', { id: f.id, what: k, key }); addCoins(-G.cost); f.gifted = 1; }, st); this.paying = 0; if (a) this.sent('fx_gift', 'Gift left!', `${cafeName(this.name)} will find it next time they open the game.`);
      }, { h: 76, size: 26 }); });
    mkBtn(this, this.panel, W / 2, 1150, 340, 'Back', 'cream', () => this.clear(), { h: 88, size: 26 });
  }
  unfriend() {
    const T = this.T; this.clear(); mkPanel(this, this.panel, W / 2, 820, 640, 620); this.add_(T(W / 2, 600, 36, '#8f1f35').setText('Remove this friend?')); const st = this.add_(T(W / 2, 740, 23, '#4a2c2a', { wordWrap: { width: 520 }, lineSpacing: 6 }).setText('You will not be able to visit each other any more. Your friend code will change too, so they cannot use the old one.'));
    mkBtn(this, this.panel, W / 2, 900, 480, 'Remove friend', 'berry', async () => { if (await this.online(async () => { const r = await SOC.call('/unfriend', { id: this.f.id }), M = SOC.me; M.code = r.code; M.friends = M.friends.filter(x => x.id != this.f.id); store(); }, st)) this.scene.start('cafe', { from: 'visit' }); }, { h: 92, size: 28 }); mkBtn(this, this.panel, W / 2, 1020, 480, 'Keep', 'cream', () => this.clear(), { h: 92, size: 28 });
  }
}
