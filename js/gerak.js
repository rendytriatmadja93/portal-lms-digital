/* gerak.js — gerak interaktif tiap bagian landing page (selain panggung 3D). Tanpa pustaka.
 * Isi halaman selalu ada di HTML: bila skrip ini gagal atau pengguna memilih "kurangi gerak", halaman tetap tampil utuh.
 * Tandai elemen dengan data-m (muncul bertahap). Perilaku khusus: data-miring, data-jejak, data-langkah, data-layarhp, data-geser. */
'use strict';
const Gerak = {
  diam: matchMedia('(prefers-reduced-motion: reduce)').matches, halus: matchMedia('(hover: hover) and (pointer: fine)').matches, lepas: null, io: null, minta: 0,
  pasang(el, diam) {
    if (!diam) this.bongkar(); if (!this.lepas) { this.lepas = new AbortController(); const g = () => { if (!this.minta) this.minta = requestAnimationFrame(() => { this.minta = 0; this.gulir(); }); }; addEventListener('scroll', g, { passive: true, signal: this.lepas.signal }); addEventListener('resize', g, { signal: this.lepas.signal }); }
    this.el = el; this.muncul(el, diam); this.jejak(el); this.langkah(el); this.pratinjau(el); this.faq(el); this.formulir(el); this.testimoni(el); this.gulir();
  },
  bongkar() { if (this.lepas) this.lepas.abort(); if (this.io) this.io.disconnect(); this.lepas = this.io = null; document.documentElement.classList.remove('gerak'); },

  /* muncul bertahap saat masuk layar; angka ikut berhitung */
  muncul(el, diam) {
    if (this.diam || !('IntersectionObserver' in window)) return; document.documentElement.classList.add('gerak');
    if (!this.io) this.io = new IntersectionObserver(b => b.forEach(x => { if (!x.isIntersecting) return; this.io.unobserve(x.target); x.target.classList.add('tampak'); $$('[data-angka]', x.target).forEach(a => this.hitung(a)); }), { rootMargin: '0px 0px -10% 0px', threshold: .08 });
    $$('[data-m]:not(.tampak)', el).forEach(x => { const s = [...x.parentNode.children].filter(y => y.hasAttribute('data-m')).indexOf(x); x.style.setProperty('--u', Math.min(s, 6)); if (diam && x.getBoundingClientRect().top < innerHeight) x.classList.add('tampak', 'langsung'); else this.io.observe(x); });
  },
  hitung(a) { const n = +a.dataset.angka, akhir = a.dataset.akhir || '', t0 = performance.now(), f = t => { const p = Math.min(1, (t - t0) / 900), v = Math.round(n * (1 - Math.pow(1 - p, 3))); a.textContent = v + akhir; if (p < 1 && a.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); },

  /* cahaya mengikuti kursor (keunggulan) dan kartu miring mengikuti kursor (katalog) */
  jejak(el) {
    if (this.diam || !this.halus) return;
    $$('[data-jejak],[data-miring]', el).forEach(k => { if (k._g) return; k._g = 1; k.addEventListener('pointermove', e => { const r = k.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; k.style.setProperty('--mx', x * 100 + '%'); k.style.setProperty('--my', y * 100 + '%'); if (k.hasAttribute('data-miring')) { k.style.setProperty('--ry', (x - .5) * 9 + 'deg'); k.style.setProperty('--rx', (.5 - y) * 7 + 'deg'); } }); k.addEventListener('pointerleave', () => { k.style.setProperty('--ry', '0deg'); k.style.setProperty('--rx', '0deg'); }); });
  },

  /* cara mulai: garis terisi mengikuti gulir; langkah bisa ditekan */
  langkah(el) {
    const w = $('[data-langkah]', el); if (!w || w._g) return; w._g = 1; w._n = -1;
    w.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; w._kunci = Date.now(); this.setLangkah(w, +b.dataset.i); });
    if (this.diam) this.setLangkah(w, 3);
  },
  setLangkah(w, i) { if (w._n === i) return; w._n = i; w.style.setProperty('--isi', i / 3); $$('[data-i]', w).forEach((b, n) => { b.classList.toggle('lewat', n <= i); b.classList.toggle('kini', n === i); b.setAttribute('aria-pressed', n === i); }); },

  gulir() {
    if (!this.el || !this.el.isConnected || this.diam) return; const vh = innerHeight;
    const p = $('.cuplik', this.el); if (p) { const r = p.getBoundingClientRect(), t = Math.min(1, Math.max(0, (vh - r.top) / (vh * .72))); p.style.setProperty('--rebah', (1 - t) * 26 + 'deg'); p.style.setProperty('--kecil', .9 + t * .1); }
    const w = $('[data-langkah]', this.el); if (w && Date.now() - (w._kunci || 0) > 2500) { const r = w.getBoundingClientRect(), t = (vh * .82 - r.top) / (vh * .5); if (r.bottom > 0 && r.top < vh) this.setLangkah(w, Math.max(0, Math.min(3, Math.floor(t * 4)))); }
    const g = $('[data-geser]', this.el); if (g) { const r = g.parentNode.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) g.style.setProperty('--gy', ((r.top + r.height / 2) / vh - .5) * -36 + 'px'); }
  },

  /* pratinjau portal: menu di contoh layar benar-benar bisa ditekan */
  pratinjau(el) {
    const c = $('.cuplik', el); if (!c || c._g) return; c._g = 1; const isi = $('[data-layarhp]', c), tab = $$('[data-pra]', c);
    const buka = (k, otomatis) => { if (c._k === k) return; c._k = k; tab.forEach(t => { const y = t.dataset.pra === k; t.classList.toggle('ada', y); t.setAttribute('aria-selected', y); }); isi.innerHTML = Pratinjau[k](); isi.classList.remove('ganti'); void isi.offsetWidth; isi.classList.add('ganti'); if (!this.diam) $$('[data-angka]', isi).forEach(a => this.hitung(a)); if (!otomatis) clearInterval(c._t); };
    c.addEventListener('click', e => { const t = e.target.closest('[data-pra]'); if (t) return buka(t.dataset.pra); const s = e.target.closest('[data-salin]'); if (s) { s.innerHTML = ic('check', 'k') + 'Tersalin'; s.classList.add('okx'); setTimeout(() => { if (s.isConnected) { s.innerHTML = ic('copy', 'k') + 'Salin'; s.classList.remove('okx'); } }, 1400); } const q = e.target.closest('[data-cek]'); if (q) { q.classList.toggle('sl'); const n = $$('[data-cek]', isi), j = n.filter(x => x.classList.contains('sl')).length, b = $('.bar i', isi); if (b) b.style.width = j / n.length * 100 + '%'; const l = $('[data-j]', isi); if (l) l.textContent = j + ' dari ' + n.length + ' selesai'; } });
    buka('beranda', true);
  },

  /* FAQ terbuka dan tertutup dengan tinggi yang mengalir */
  faq(el) {
    $$('.faq details', el).forEach(d => { if (d._g || this.diam) return; d._g = 1; const s = $('summary', d); s.addEventListener('click', e => { e.preventDefault(); const buka = !d.open, h0 = d.offsetHeight; if (d._a) d._a.cancel(); if (buka) { d.open = true; $$('.faq details[open]', el).forEach(x => { if (x !== d) $('summary', x).click(); }); } d.classList.toggle('tutup', !buka); const h1 = buka ? s.offsetHeight + $('p', d).offsetHeight + 2 : s.offsetHeight + 2; d.style.overflow = 'hidden'; const a = d._a = d.animate({ height: [h0 + 'px', h1 + 'px'] }, { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); a.onfinish = () => { if (!buka) d.open = false; d.classList.remove('tutup'); d.style.overflow = ''; d._a = null; }; }); });
  },

  /* formulir: tanda benar muncul saat isian sah, dan tombol terisi sesuai kelengkapan */
  formulir(el) {
    const f = $('#fminat', el); if (!f || f._g) return; f._g = 1; const cek = { f_nama: v => v.trim().length >= 3, f_no_wa: v => /^\d{9,15}$/.test(v.replace(/\D/g, '')) };
    const g = () => { let n = 0; Object.keys(cek).forEach(k => { const x = $('#' + k, f), y = cek[k](x.value); x.closest('.isian').classList.toggle('sah', y); n += y; }); f.style.setProperty('--lengkap', n / 2); }; f.addEventListener('input', g); g();
  },

  /* testimoni bisa digeser dengan jari, roda, atau tombol */
  testimoni(el) { const w = $('[data-testi]', el); if (!w || w._g) return; w._g = 1; const s = $('.rel', w); $$('[data-arah]', w).forEach(b => b.addEventListener('click', () => s.scrollBy({ left: +b.dataset.arah * (s.firstElementChild.offsetWidth + 16), behavior: this.diam ? 'auto' : 'smooth' }))); const t = () => { const maks = s.scrollWidth - s.clientWidth; $$('[data-arah]', w).forEach(b => { b.hidden = maks < 8; b.disabled = +b.dataset.arah < 0 ? s.scrollLeft < 8 : s.scrollLeft > maks - 8; }); }; s.addEventListener('scroll', t, { passive: true }); t(); },

  /* serpihan kecil saat form minat berhasil */
  rayakan(wadah) { if (this.diam || !wadah) return; const w = ['#1565FF', '#22B566', '#FFC94D', '#7A45E5', '#EF3340']; for (let i = 0; i < 26; i++) { const s = document.createElement('i'); s.className = 'serpih'; s.style.background = w[i % 5]; wadah.append(s); const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 130; s.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r * .8 + 50}px)) rotate(${Math.random() * 540}deg) scale(.6)`, opacity: 0 }], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.15,.8,.4,1)' }).onfinish = () => s.remove(); } }
};

/* isi contoh layar; angka dan nama di sini contoh, bukan data peserta */
const Pratinjau = {
  beranda: () => `<div class="kartu baris"><img src="./img/produk-uiux.webp" alt="" width="96" height="54" style="border-radius:8px;width:96px"><div class="mulur tumpuk r"><span class="kecil" style="color:var(--biru-teks)">Lanjutkan Belajar</span><b class="h4 potong">Desain UI/UX Modern</b><div class="baris r"><div class="mulur" style="max-width:150px">${UI.bar(68)}</div><span class="kecil redup">68% selesai</span></div></div></div><div class="grid g4">${[['Kelas aktif', 3, ''], ['Materi selesai', 24, ''], ['Rata-rata progres', 68, '%'], ['Masa akses', 142, ' hari']].map(x => `<div class="kartu" style="padding:14px"><span class="kecil redup">${x[0]}</span><div class="h2 angka" data-angka="${x[1]}" data-akhir="${x[2]}">${x[1]}${x[2]}</div></div>`).join('')}</div>`,
  kelas: () => `<div class="kartu tumpuk m"><div class="baris antara"><b class="h4">Desain UI/UX Modern</b><span class="kecil redup" data-j>2 dari 4 selesai</span></div>${UI.bar(50)}${['Sistem Desain dan Grid', 'Spasi dan Radius', 'Sidebar dan Topbar', 'Tipografi dan Warna'].map((t, i) => `<button type="button" class="mtr ${i < 2 ? 'sl' : ''}" data-cek><span class="no">${ic('check', 'k')}</span><span class="h4">${t}</span></button>`).join('')}<span class="kecil redup">Coba tekan materi untuk menandai selesai.</span></div>`,
  unduhan: () => `<div class="kartu garisi">${[['PDF', 'Modul Tipografi.pdf', '2,4 MB'], ['Excel', 'Checklist Audit.xlsx', '640 KB'], ['ZIP', 'Aset Latihan.zip', '8,1 MB']].map(b => `<div class="baris">${ubinTipe(b[0])}<div class="mulur"><b class="h4 potong" style="display:block">${b[1]}</b><span class="kecil redup">${b[0]}, ${b[2]}</span></div><span class="tbl s m">${ic('download', 'k')}</span></div>`).join('')}</div>`,
  prompt: () => `<div class="kartu tumpuk m"><div><span class="lenc br">Pemasaran</span></div><b class="h3">Ide konten 30 hari</b><p class="redup">Buatkan 30 ide konten untuk [bisnis Anda] dengan target [siapa]. Bagi menjadi edukasi, promosi, dan interaksi.</p><div><button type="button" class="tbl s u" data-salin>${ic('copy', 'k')}Salin</button></div></div>`,
  asisten: () => `<div class="kartu obrol"><div class="gel s">Cara unduh materi?</div><div class="gel" style="animation:gelembung .4s .5s backwards">Buka menu Unduhan, pilih format, lalu tekan Unduh.</div><div class="gel s" style="animation:gelembung .4s 1.2s backwards">Terima kasih!</div></div>`
};
