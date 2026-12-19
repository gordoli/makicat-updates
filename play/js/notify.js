'use strict';
// Local notifications (iPhone app only): scheduled on the phone itself, no server. Re-planned every time the app goes to the background.
// At most one nudge in the next day, never between 9 pm and 9 am, plus one gentle "come back" three days out.
const NOTIF = () => PLUG.LocalNotifications;
const dayTime = ms => { const d = new Date(ms); if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 30, 0, 0); } else if (d.getHours() < 9) d.setHours(9, 30, 0, 0); return d; };
window.planNotifs = async () => {
  const L = NOTIF(); if (!L || saved.notif != 1) return;
  try {
    const S = saved.cafe, t = Date.now(), cat = S.cats.length ? CAT(S.cats[Math.random() * S.cats.length | 0].id).name : 'Mochi', c = [];
    const f = jarNow(S); c.push({ at: t + (1 - f) * JAR_MS / jarRate(S), title: 'The tip jar is full', body: `${cat} and the others have been busy. Come and empty it.` });
    const n = ordersNow(S); c.push({ at: (n >= ORDER_MAX ? t : S.ordT + (ORDER_MAX - n) * ORDER_MS), title: 'Guests are waiting', body: 'Three guests would like matcha at your cafe.' });
    if (burgStake() >= 30 && Object.keys(saved.cleared).length) c.push({ at: Math.max(t, (S.burgT || t) + BURG_GAP), title: 'Someone is sneaking around…', body: 'A cat burglar is eyeing your till. Come and guard your coins!' });
    if (S.fridge.length && S.cats.some(k => !k.fed)) c.push({ at: t + 8 * HOUR, title: `${cat} is hungry`, body: 'There is sushi in the fridge. Feed your cats before the next burglar comes.' });
    // one for the day: the first thing that will be ready at least two hours from now, moved into waking hours
    const soon = c.map(x => ({ ...x, at: Math.max(x.at, t + 2 * HOUR) })).sort((a, b) => a.at - b.at)[0], back = new Date(t + 72 * HOUR); back.setHours(18, 0, 0, 0);
    await L.cancel({ notifications: [{ id: 1 }, { id: 2 }] }).catch(() => { });
    await L.schedule({ notifications: [{ id: 1, title: soon.title, body: soon.body, schedule: { at: dayTime(soon.at) } }, { id: 2, title: `${cat} misses you`, body: 'Your cats have been running the cafe without you. Pop in and say hello.', schedule: { at: back } }] });
  } catch (e) { console.log('notifications', e && e.message); }
};
// Asked once, with our own card first, after the player has cleared a level, so the system prompt never appears cold.
window.wantNotifAsk = () => !!NOTIF() && saved.notif == null && Object.keys(saved.cleared).length > 0;
window.askNotifs = async yes => { saved.notif = 0; store(); if (!yes) return; try { const r = await NOTIF().requestPermissions(); saved.notif = r.display == 'granted' ? 1 : 0; store(); planNotifs(); } catch (e) { } };
document.addEventListener('visibilitychange', () => { if (document.hidden) planNotifs(); });
