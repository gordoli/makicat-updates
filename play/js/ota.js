// Over-the-air updates (iPhone app only). On launch and whenever the app comes back to the front it reads
// <ota url>/version.json; if that names a newer build it downloads the zip quietly and switches to it the
// next time the app is closed or sent to the background, so a game in progress is never interrupted.
// A build that fails to start is rolled back by the plugin, because notifyAppReady() never runs for it.
(() => {
  const U = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.CapacitorUpdater, B = window.BUILD || {};
  if (!U) return;
  // Tell the plugin this build works only once a real scene is on screen (it rolls back after 10 s otherwise).
  const ok = setInterval(() => { try { if (window.GAME && GAME.scene.getScenes(true).length) { clearInterval(ok); U.notifyAppReady().catch(() => { }); } } catch (e) { } }, 300);
  if (!B.ota) return;
  const base = B.ota.replace(/\/?$/, '/'); let queued = '', busy = false;
  const check = async () => {
    if (busy) return; busy = true;
    try {
      const r = await fetch(base + 'version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
      const j = await r.json(); if (!j.version || !j.url || j.version <= B.v || j.version == queued) return;
      const b = await U.download({ url: new URL(j.url, base).href, version: j.version, checksum: j.checksum || undefined });
      await U.next({ id: b.id }); queued = j.version; window.OTA_READY = j.version;
    } catch (e) { console.log('ota check failed', e && e.message); } finally { busy = false; }
  };
  check(); document.addEventListener('visibilitychange', () => document.visibilityState == 'visible' && check());
})();
