/* mulai.js — menyalakan aplikasi. Sesi lama langsung digambar dari perangkat, lalu disegarkan di latar. */
'use strict';
(async () => {
  const ada = Sesi.muat(); Data.pulihkan();
  if (ada && Sesi.saya.role === 'admin') { try { await muatSkrip('./js/admin.js'); } catch (e) { } }
  const { id } = Router.urai(); if (ada && id === 'depan' && Pasang.terpasang()) location.replace(Sesi.saya.role === 'admin' ? '#/admin/overview' : '#/beranda');
  await Router.tampil();
  if (!SIAP) UI.toast('Alamat server belum diisi di js/config.js.', 'was');
  if (ada) { Sesi.segarkanBoot(); Sesi.siapkan(); } else Api.hangatkan();
  if (navigator.onLine === false) UI.luring(true);
  const mulaiMain = Rangka.pasang;                                              // tombol AI Asisten hanya di portal member
  Rangka.pasang = function (H, i) { const el = mulaiMain.call(this, H, i); let f = $('.fab'); if (this.area === 'member' && i !== 'diskusi') { if (!f) { f = document.createElement('button'); f.className = 'tbl u fab'; f.dataset.a = 'asisten'; f.innerHTML = ic('bot') + 'AI Asisten'; f.setAttribute('aria-label', 'AI Asisten'); $('.rangka').append(f); } } else if (f) f.remove(); return el; };
  if (Rangka.area === 'member') Rangka.pasang(Router.kini, Router.id);
  let gelap = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { gelap = Date.now(); return; } if (Sesi.saya && Date.now() - gelap > 60000) { Router.kini && Router.kini.muat && Router.kini.muat(Router.q).forEach(([a, p]) => Data.ambil(a, p)); Sesi.segarkanBoot(); } });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').then(r => { const tawar = w => { if (w && navigator.serviceWorker.controller) UI.toast('Versi baru aplikasi tersedia.', '', { teks: 'Muat ulang', fn: () => w.postMessage('pakai') }); }; if (r.waiting) tawar(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') tawar(w); }); }); }).catch(() => { });
    let muat = false, punya = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (punya && !muat) { muat = true; location.reload(); } punya = true; });
  }
})();
