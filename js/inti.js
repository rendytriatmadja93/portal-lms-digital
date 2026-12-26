/* inti.js — klien API, lapisan data instan, sesi, router, dan komponen antarmuka. */
'use strict';
const VERSI = '1.2.0';
const KFG = window.KONFIG || {}, GAS = String(KFG.GAS_URL || ''), SIAP = /^https?:\/\/\S+$/.test(GAS);

/* ================= alat kecil ================= */
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, k) => `<svg class="i ${k || ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const jeda = ms => new Promise(r => setTimeout(r, ms));
const tunda = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const aman = u => /^https:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? String(u) : '';
const rupiah = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const angka = n => Number(n || 0).toLocaleString('id-ID');
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const tgl = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? +m[3] + ' ' + BLN[m[2] - 1] + ' ' + m[1] : ''; };
const jam = s => (String(s || '').match(/[ T](\d{2}:\d{2})/) || [])[1] || '';
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const hariIni = () => iso(new Date());
const geser = (t, n) => { const d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
const lalu = s => { if (!s) return ''; const h = String(s).slice(0, 10), k = hariIni(); return h === k ? jam(s) || 'Hari ini' : h === geser(k, -1) ? 'Kemarin' : tgl(s); };
const inisial = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const ukuran = b => { b = +b || 0; return !b ? '' : b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' MB'; };
const gambar = (id, w) => { id = String(id || ''); return /^img\/[\w.-]+$/.test(id) ? './' + id : aman(id) || (/^[\w-]{20,}$/.test(id) ? `https://drive.google.com/thumbnail?id=${id}&sz=w${w || 800}` : ''); };
const idBaru = a => a + '-' + [...crypto.getRandomValues(new Uint8Array(10))].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('');
const waLink = (no, teks) => { no = String(no || '').replace(/\D/g, ''); return no ? `https://wa.me/${no}?text=${encodeURIComponent(teks || '')}` : ''; };
const salin = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { } x.remove(); return ok; } };
const simpanLokal = { baca(k, d, s) { try { const v = (s || localStorage).getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, tulis(k, v, s) { try { (s || localStorage).setItem(k, JSON.stringify(v)); } catch (e) { } }, hapus(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) { } } };
const hashData = d => { const s = JSON.stringify(d) || ''; let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; };
const _skrip = {}; const muatSkrip = src => _skrip[src] || (_skrip[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src + '?v=' + VERSI; s.onload = ok; s.onerror = () => { delete _skrip[src]; no(new GalatApi('JARINGAN', 'Gagal memuat bagian aplikasi. Periksa koneksi.')); }; document.head.append(s); }));

/* ================= klien API ================= */
const BACA = new Set('auth.boot auth.cekAktivasi publik.data member.semua member.pustaka diskusi.list asisten.riwayat admin.list admin.overview member.list tiket.list moderasi.list company.ambil pengaturan.ambil wa.ringkas wa.hitungSasaran kontak.riwayat laporan.data log.list pin.status publik.logo auth.googleInfo google.ambil'.split(' '));
class GalatApi extends Error { constructor(kode, pesan, fields) { super(pesan || 'Terjadi kesalahan.'); this.kode = kode || 'SERVER'; this.fields = fields || null; } }
const Bilah = { n: 0, mulai() { if (this.n++ === 0) { const b = $('#bilah'); b.className = ''; void b.offsetWidth; b.className = 'jalan'; } }, selesai() { if (--this.n <= 0) { this.n = 0; const b = $('#bilah'); b.className = 'usai'; setTimeout(() => { if (!this.n) b.className = ''; }, 250); } } };
const Api = {
  token: '', pin: '',
  async panggil(aksi, payload, o = {}) {
    if (!SIAP) throw new GalatApi('KONFIG', 'Alamat server belum diisi. Buka js/config.js lalu tempel URL /exec.');
    const p = Object.assign({}, payload); if (o.sesudah) p._sesudah = o.sesudah; if (this.pin) p._pin = this.pin;
    if (!o.diam) Bilah.mulai();
    let r; try { r = await this._kirim({ action: aksi, token: this.token, payload: p }, 0); } finally { if (!o.diam) Bilah.selesai(); }
    if (r.nq) this.kuras();
    if (!r.ok) {
      const e = r.error || {};
      if (e.code === 'AUTH_REQUIRED' && this.token) Sesi.berakhir(e.message);
      if (e.code === 'PIN_DIPERLUKAN' && !o.tanpaPin) { this.pin = ''; if (await UI.mintaPin()) return this.panggil(aksi, payload, o); throw new GalatApi('BATAL', 'Dibatalkan.'); }
      throw new GalatApi(e.code, e.message, e.fields);
    }
    return r;
  },
  async _kirim(req, coba) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 60000), boleh = BACA.has(req.action) || req.action === 'batch';
    try {
      const h = await fetch(GAS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: c.signal });
      const s = await h.text(); let r; try { r = JSON.parse(s); } catch (e) { throw new GalatApi('BALASAN', 'Server membalas tidak valid. Pastikan URL /exec benar dan aksesnya "Siapa saja".'); }
      UI.luring(false);
      if (!r.ok && r.error && r.error.code === 'SERVER_BUSY' && coba < 3) { await jeda(600 * (coba + 1)); return this._kirim(req, coba + 1); }
      return r;
    } catch (e) {
      if (e instanceof GalatApi) throw e;
      if (boleh && coba < 2 && navigator.onLine !== false) { await jeda(600 * (coba + 1)); return this._kirim(req, coba + 1); }
      if (navigator.onLine === false) UI.luring(true);
      throw new GalatApi('JARINGAN', navigator.onLine === false ? 'Anda sedang offline.' : e.name === 'AbortError' ? 'Server terlalu lama merespons. Coba lagi.' : 'Tidak bisa terhubung ke server.');   // aksi tulis tidak diulang otomatis
    } finally { clearTimeout(t); }
  },
  kuras: tunda(() => Api.panggil('notif.kuras', {}, { diam: true }).catch(() => { }), 500),
  hangatkan() { if (!SIAP) return; const k = simpanLokal.baca('hangat', 0, sessionStorage); if (Date.now() - k < 240000) return; simpanLokal.tulis('hangat', Date.now(), sessionStorage); fetch(GAS + '?w=1', { mode: 'no-cors' }).catch(() => { }); }
};

/* ================= lapisan data: tampil dari cache, segarkan di latar, satu permintaan per klik ================= */
const Data = {
  c: {}, jalan: {}, epoch: 0, tulis: 0, antre: null, SEGAR: 30000,
  kunci: (a, p) => a + '|' + JSON.stringify(p || {}),
  intip(a, p) { const e = this.c[this.kunci(a, p)]; return e ? e.d : null; },
  ambil(a, p, o = {}) {
    const k = this.kunci(a, p), e = this.c[k];
    if (e && !o.paksa) { if (e.basi || Date.now() - e.t > this.SEGAR) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, !!o.diam);
  },
  _jaringan(a, p, k, latar) {
    if (this.jalan[k]) return this.jalan[k];
    const ep = this.epoch;
    const pr = this._antre(a, p, latar).then(d => {
      if (this.jalan[k] === pr) delete this.jalan[k];
      const lama = this.c[k]; if (ep !== this.epoch && lama) return lama.d;     // dibaca sebelum ada penyimpanan: jangan menimpa
      const h = hashData(d); this.c[k] = { d, t: Date.now(), h }; this.simpan();
      if (lama ? lama.h !== h : latar) Router.segarkan(k);
      return d;
    }, e => { if (this.jalan[k] === pr) delete this.jalan[k]; if (latar) return this.c[k] ? this.c[k].d : null; throw e; });
    return this.jalan[k] = pr;
  },
  _antre(a, p, diam) { return new Promise((ok, no) => { if (!this.antre) { this.antre = []; setTimeout(() => this._kirim(), 0); } this.antre.push({ a, p, ok, no, diam }); }); },
  _kirim() {
    const q = this.antre; this.antre = null;
    while (q && q.length) {
      const b = q.splice(0, 10), diam = b.every(x => x.diam);
      if (b.length === 1) { Api.panggil(b[0].a, b[0].p, { diam }).then(r => b[0].ok(r.data), b[0].no); continue; }
      Api.panggil('batch', { calls: b.map(x => ({ action: x.a, payload: x.p || {} })) }, { diam }).then(r => b.forEach((x, i) => {
        const h = r.data[i] || {}; if (h.ok) return x.ok(h.data); const e = h.error || {}; if (e.code === 'AUTH_REQUIRED' && Api.token) Sesi.berakhir(e.message); x.no(new GalatApi(e.code, e.message));
      }), e => b.forEach(x => x.no(e)));
    }
  },
  isi(a, p, d) { this.c[this.kunci(a, p)] = { d, t: Date.now(), h: hashData(d) }; },
  /**
   * Simpan dengan tampilan langsung berubah. optimis: [[aksi, payload, fungsi(dataLama) → dataBaru], …]
   * sesudah: daftar baca yang dikembalikan server di permintaan yang sama. Gagal → tampilan dikembalikan.
   */
  async kirim(aksi, payload, o = {}) {
    const balik = []; this.epoch++; this.jalan = {}; this.tulis++;
    (o.optimis || []).forEach(([a, p, fn]) => { const k = this.kunci(a, p), e = this.c[k]; if (!e) return; balik.push([k, e]); const d = fn(typeof structuredClone === 'function' ? structuredClone(e.d) : JSON.parse(JSON.stringify(e.d))); this.c[k] = { d, t: e.t, h: 0, basi: true }; });
    if (balik.length) Router.segarkan();
    try {
      const r = await Api.panggil(aksi, payload, { sesudah: o.sesudah, diam: !!balik.length, tanpaPin: o.tanpaPin }); this.tulis--; this.epoch++; this.jalan = {};
      Object.values(this.c).forEach(e => { e.basi = true; });
      if (!this.tulis) (r.sesudah || []).forEach((h, i) => { if (h.ok) this.isi(o.sesudah[i][0], o.sesudah[i][1], h.data); });
      this.simpan(); Router.segarkan();
      if (o.pesan !== false) { const t = o.pesan || r.pesan; if (t) UI.toast(t, 'ok'); }
      return r;
    } catch (e) {
      this.tulis--; balik.forEach(([k, x]) => { this.c[k] = Object.assign(x, { basi: true }); }); if (balik.length) Router.segarkan();
      if (o.lempar) throw e; if (e.kode !== 'BATAL') UI.toast(e.message, 'bad'); return null;
    }
  },
  prefetch(daftar) { daftar.forEach(([a, p]) => { const k = this.kunci(a, p); if (!this.c[k] && !this.jalan[k]) this._jaringan(a, p || {}, k, true); }); },
  /* Data member disimpan di perangkat agar tetap terbuka saat offline. Data admin (berisi data orang lain) hanya sampai tab ditutup. */
  simpan: tunda(() => { const pub = {}, sen = {}; Object.entries(Data.c).sort((a, b) => b[1].t - a[1].t).slice(0, 40).forEach(([k, v]) => { (k.startsWith('publik.') ? pub : sen)[k] = v; }); simpanLokal.tulis('swr_publik', pub); if (Sesi.saya) simpanLokal.tulis('swr_' + Sesi.saya.id, sen, Sesi.saya.role === 'admin' ? sessionStorage : localStorage); }, 700),
  pulihkan() { const a = simpanLokal.baca('swr_publik', {}), b = Sesi.saya ? simpanLokal.baca('swr_' + Sesi.saya.id, {}, Sesi.saya.role === 'admin' ? sessionStorage : localStorage) : {}; Object.assign(this.c, a, b); Object.values(this.c).forEach(e => { e.basi = true; }); },
  bersih() { const p = {}; Object.keys(this.c).forEach(k => { if (k.startsWith('publik.')) p[k] = this.c[k]; }); this.c = p; this.jalan = {}; this.epoch++; }
};

/* ================= sesi ================= */
const Sesi = {
  saya: null, boot: null,
  muat() { const s = simpanLokal.baca('sesi', null); if (s && s.token && s.boot) { Api.token = s.token; this.boot = s.boot; this.saya = s.boot.saya; return true; } return false; },
  terapkan(token, boot) { if (token) Api.token = token; this.boot = boot; this.saya = boot.saya; simpanLokal.tulis('sesi', { token: Api.token, boot }); },
  masuk(username, password, sebagai) { return this._masuk('auth.masuk', { username, password, sebagai }, sebagai); },
  masukGoogle(credential) { return this._masuk('auth.google', { credential }, 'admin'); },
  async _masuk(aksi, payload, sebagai) {
    const baca = sebagai === 'admin' ? [['auth.boot', {}], ['admin.overview', PERIODE()], ['member.list', {}]] : [['auth.boot', {}], ['member.semua', {}], ['member.pustaka', {}]];
    const r = await Api.panggil(aksi, payload, { sesudah: baca });
    Data.bersih(); Api.pin = ''; HST = {}; Api.token = r.data.token;
    const b = r.sesudah && r.sesudah[0] && r.sesudah[0].ok ? r.sesudah[0].data : (await Api.panggil('auth.boot')).data;
    this.terapkan(r.data.token, b); (r.sesudah || []).slice(1).forEach((h, i) => { if (h.ok) Data.isi(baca[i + 1][0], baca[i + 1][1], h.data); });
    Data.simpan(); this.siapkan();
  },
  /* Ambil data semua menu saat perangkat senggang, sehingga klik pertama pun tidak menunggu. */
  siapkan() { setTimeout(async () => { const u = this.saya; if (!u) return; if (u.role === 'admin') { try { await muatSkrip('./js/admin.js'); } catch (e) { return; } Data.prefetch(ADMIN_AWAL()); } else { Data.prefetch([D_SEMUA, D_PUSTAKA]); const d = Data.intip(...D_SEMUA); if (d && d.kursus[0]) Data.prefetch([['diskusi.list', { kursus_id: d.kursus[0].id }]]); } }, 250); },
  segarkanBoot() { return Api.panggil('auth.boot', {}, { diam: true }).then(r => { const beda = hashData(r.data) !== hashData(this.boot); this.terapkan(null, r.data); if (beda) Rangka.segarkan(); }).catch(() => { }); },
  keluar() { if (this.saya) simpanLokal.hapus('swr_' + this.saya.id); simpanLokal.hapus('sesi'); this.saya = this.boot = null; Api.token = Api.pin = ''; HST = {}; Data.bersih(); Rangka.area = ''; UI.tutupSemua(); },
  berakhir(pesan) { if (!this.saya) return; const admin = this.saya.role === 'admin', ke = location.hash; this.keluar(); simpanLokal.tulis('kembali', ke, sessionStorage); location.hash = admin ? '#/masuk-admin' : '#/masuk'; UI.toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'was'); }
};
let HST = {};                                                                  // keadaan filter/tab per halaman
const hst = (id, awal) => HST[id] || (HST[id] = Object.assign({}, awal));
const PERIODE = () => hst('periode', { dari: hariIni().slice(0, 8) + '01', sampai: hariIni() });

/* ================= router ================= */
/* Halaman: { area:'publik'|'akun'|'member'|'admin', judul, sub, muat(q) → [[aksi,payload]], isi(data[], q) → html, siap(el, data, q), kerangka } */
const Hal = {};
const Router = {
  seq: 0, kini: null, q: {}, el: null, html: '', blok: {},
  urai() { const h = location.hash.replace(/^#\/?/, ''), [p, s] = h.split('?'); return { id: p.replace(/\/$/, '') || 'depan', q: Object.fromEntries(new URLSearchParams(s || '')) }; },
  async tampil() {
    const { id, q } = this.urai(), seq = ++this.seq, u = Sesi.saya; UI.tutupSemua(true);
    if (id.startsWith('admin') && u && u.role === 'admin' && !window.ADMIN_SIAP) { try { await muatSkrip('./js/admin.js'); } catch (e) { UI.toast(e.message, 'bad'); return; } if (seq !== this.seq) return; }
    let H = Hal[id];
    const perlu = H ? H.area : id.startsWith('admin') ? 'admin' : '';
    if ((perlu === 'member' || perlu === 'admin') && !u) { simpanLokal.tulis('kembali', location.hash, sessionStorage); return location.replace(perlu === 'admin' ? '#/masuk-admin' : '#/masuk'); }
    if (perlu === 'admin' && u.role !== 'admin') return location.replace('#/beranda');
    if (perlu === 'member' && u.role === 'admin') return location.replace('#/admin/overview');
    if (perlu === 'akun' && u && id !== 'aktivasi') return location.replace(u.role === 'admin' ? '#/admin/overview' : '#/beranda');
    if (!H) H = Hal.hilang;
    /* halaman hidup (landing dengan panggung 3D): pindah bagian cukup bergulir, tidak digambar ulang */
    if (H.hidup && this.kini === H && this.html && this.el && this.el.isConnected) { this.q = q; this._segar(); H.menuju(q); return; }
    if (this.kini && this.kini !== H && this.kini.tinggal) this.kini.tinggal();
    const sama = this.kini === H && JSON.stringify(q) === JSON.stringify(this.q); this.kini = H; this.id = id; this.q = q;
    this.el = Rangka.pasang(H, id); document.title = (H.judul ? H.judul + ' | ' : '') + ((Sesi.boot && Sesi.boot.company.nama) || Publik.co().nama);
    const daftar = H.muat ? H.muat(q) : [], ada = daftar.map(([a, p]) => Data.intip(a, p));
    if (ada.every(x => x !== null) || H.langsung) { this.gambar(ada, false); daftar.forEach(([a, p], i) => { if (H.langsung && ada[i] === null) Data.ambil(a, p, { diam: true }); else Data.ambil(a, p); }); }
    else {
      const t = setTimeout(() => { if (seq === this.seq) { this.el.innerHTML = UI.kerangka(H.kerangka); this.html = ''; this.blok = {}; } }, 90);
      try { const d = await Promise.all(daftar.map(([a, p]) => Data.ambil(a, p))); clearTimeout(t); if (seq !== this.seq) return; this.gambar(d, false); }
      catch (e) { clearTimeout(t); if (seq !== this.seq) return; this.html = ''; this.el.innerHTML = UI.gagal(e.message); return; }
    }
    if (!sama && !q.ke) scrollTo(0, 0);
    if (!sama && H.area !== 'publik' && this.el.focus) this.el.focus({ preventScroll: true });
  },
  /* Gambar ulang tanpa kedip: isian yang sedang diketik dan posisi gulir dipertahankan; bila ada blok, hanya blok yang berubah yang diganti. */
  gambar(data, diam) {
    const H = this.kini, el = this.el, html = H.isi(data, this.q), t = document.createElement('template'); t.innerHTML = html;
    const baru = {}; $$('[data-blok]', t.content).forEach(b => { baru[b.dataset.blok] = b.outerHTML; });
    if (diam && html === this.html) return;
    const tahan = diam ? $$('input,textarea,select', el).filter(x => x.id && x.type !== 'file').map(x => [x.id, x.type === 'checkbox' || x.type === 'radio' ? x.checked : x.value, x === document.activeElement, x.selectionStart]) : [];
    const kunciSama = diam && this.html && Object.keys(baru).length && Object.keys(baru).join() === Object.keys(this.blok).join();
    if (kunciSama) Object.keys(baru).forEach(k => { if (baru[k] === this.blok[k]) return; const l = $(`[data-blok="${k}"]`, el), n = $(`[data-blok="${k}"]`, t.content); if (l && n) l.replaceWith(n); });
    else { el.replaceChildren(t.content); if (!diam) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } }
    this.html = html; this.blok = baru; IkonApp.cek();
    tahan.forEach(([id, v, f, s]) => { const x = document.getElementById(id); if (!x) return; if (x.type === 'checkbox' || x.type === 'radio') { if (!x.dataset.ikut) x.checked = v; } else if (!x.dataset.ikut) x.value = v; if (f) { x.focus({ preventScroll: true }); try { x.setSelectionRange(s, s); } catch (e) { } } });
    if (H.siap) H.siap(el, data, this.q, diam);
  },
  segarkan: tunda(() => Router._segar(), 30),
  _segar() { const H = this.kini; if (!H) return; const d = (H.muat ? H.muat(this.q) : []).map(([a, p]) => Data.intip(a, p)); if (d.some(x => x === null) && !H.langsung) return; if (!this.el || !this.el.isConnected) return; if (!this.html && !H.langsung && d.length) return; this.gambar(d, true); UI.segarkanPanel(); },
  ulang() { this._segar(); }
};
/* ================= ikon aplikasi mengikuti logo Company ================= */
const IkonApp = {
  GUDANG: 'portal-lms-ikon', sibuk: '', asal: null,
  cek: tunda(() => IkonApp._cek(), 400),
  logo() { if (Sesi.boot && Sesi.boot.company) return Sesi.boot.company.logo_id || ''; const d = Data.intip('publik.data', {}); return d ? d.company.logo_id || '' : null; },
  async _cek() {
    const id = this.logo(); if (id === null || !window.caches) return;
    if (!this.asal) this.asal = { ikon: $('link[rel=icon]').href, apple: $('link[rel=apple-touch-icon]').href };
    try {
      const g = await caches.open(this.GUDANG), r = await g.match('./ikon-tersimpan.json'), s = r ? await r.json() : null;
      if (s && s.id === id) return this.tampil(s);
      if (!id) { if (s) { await g.delete('./ikon-tersimpan.json'); await g.delete('./manifest.json'); this.tampil(null); } return; }
      if (this.sibuk === id) return; this.sibuk = id;                        // satu percobaan per logo selama aplikasi terbuka
      const x = (await Api.panggil('publik.logo', {}, { diam: true })).data; if (!x || x.id !== id || !x.isi) return;
      const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = x.isi; });
      const gambarIkon = (sisi, isi, latar) => { const c = document.createElement('canvas'); c.width = c.height = sisi; const k = c.getContext('2d'); if (latar) { k.fillStyle = latar; k.fillRect(0, 0, sisi, sisi); } const sk = sisi * isi / Math.max(im.width, im.height), w = im.width * sk, h = im.height * sk; k.drawImage(im, (sisi - w) / 2, (sisi - h) / 2, w, h); return c.toDataURL('image/png'); };
      const baru = { id, i192: gambarIkon(192, 1), i512: gambarIkon(512, 1), mask: gambarIkon(512, .72, '#fff'), apple: gambarIkon(180, .88, '#fff') };
      const m = await (await fetch(new URL('./manifest.json?asli=1', location.href), { cache: 'no-cache' })).json();
      m.icons = [{ src: baru.i192, sizes: '192x192', type: 'image/png' }, { src: baru.i512, sizes: '512x512', type: 'image/png' }, { src: baru.mask, sizes: '512x512', type: 'image/png', purpose: 'maskable' }];
      await g.put('./manifest.json', new Response(JSON.stringify(m), { headers: { 'Content-Type': 'application/manifest+json' } }));
      await g.put('./ikon-tersimpan.json', new Response(JSON.stringify(baru)));
      this.tampil(baru);
    } catch (e) { }                                                          // server lama / offline: ikon bawaan tetap dipakai
  },
  tampil(s) {
    const tanda = s ? s.id : ''; if (this.kini === tanda) return; const pertama = this.kini === undefined; this.kini = tanda; if (pertama && !s) return;
    const pasang = (rel, href, tipe) => { const l = document.createElement('link'); l.rel = rel; l.href = href; if (tipe) l.type = tipe; const lama = $(`link[rel="${rel}"]`); if (lama) lama.replaceWith(l); else document.head.append(l); };
    pasang('icon', s ? s.i192 : this.asal.ikon, s ? 'image/png' : 'image/svg+xml'); pasang('apple-touch-icon', s ? s.apple : this.asal.apple); pasang('manifest', './manifest.json');
  }
};

const ke = h => { if (location.hash === h) Router.tampil(); else location.hash = h; };

/* ================= kerangka (sidebar, topbar, navigasi bawah) ================= */
const MENU = {
  member: [['beranda', 'house', 'Beranda'], ['kelas', 'book-open', 'Kelas Saya'], ['unduhan', 'download', 'Unduhan'], ['prompt', 'sparkles', 'Master Prompt'], ['library', 'layout-grid', 'Library Aplikasi'], ['diskusi', 'message-square', 'Diskusi'], ['survei', 'clipboard-check', 'Survei'], ['helpdesk', 'life-buoy', 'Helpdesk'], ['panduan', 'circle-question-mark', 'Panduan'], ['profil', 'user', 'Profil']],
  admin: [['admin/overview', 'layout-dashboard', 'Overview'], ['admin/member', 'users', 'Member'], ['admin/konten', 'layers', 'Konten'], ['admin/kelas', 'book-open', 'Kelas'], ['admin/skill', 'award', 'Bank Skill'], ['admin/prompt', 'terminal', 'Prompt'], ['admin/katalog', 'shopping-bag', 'Katalog Produk'], ['admin/company', 'building-2', 'Company'], ['admin/leads', 'user-plus', 'Leads'], ['admin/whatsapp', 'message-circle', 'WhatsApp'], ['admin/helpdesk', 'life-buoy', 'Helpdesk'], ['admin/moderasi', 'shield-check', 'Moderasi'], ['admin/laporan', 'chart-column', 'Laporan'], ['admin/analyzer', 'sparkles', 'AI Analyzer'], ['admin/pin', 'key-round', 'PIN Keamanan'], ['admin/pengaturan', 'settings', 'Pengaturan']]
};
const BAWAH = { member: ['beranda', 'kelas', 'unduhan', 'diskusi'], admin: ['admin/overview', 'admin/member', 'admin/leads', 'admin/whatsapp'] };
const Rangka = {
  area: '',
  merek(c) { const l = c && gambar(c.logo_id, 200); return `<span class="lg">${l ? `<img src="${esc(l)}" alt="">` : ic('graduation-cap', 'k')}</span><span class="teks potong">${esc((c && c.nama) || 'Portal LMS Digital')}</span>`; },
  pasang(H, id) {
    const app = $('#app');
    if (H.area === 'publik' || H.area === 'akun') { Tema.pakai(false); if (this.area !== H.area) { app.innerHTML = '<div id="isi-publik" tabindex="-1"></div>'; this.area = H.area; } return $('#isi-publik'); }
    if (this.area !== H.area) {
      this.area = H.area; const u = Sesi.saya, ciut = simpanLokal.baca('ciut', false);
      app.innerHTML = `<div class="rangka ${ciut ? 'ciut' : ''}"><aside class="sisi" id="sisi"><div class="atas"><a class="merek" id="merek" href="#/${H.area === 'admin' ? 'admin/overview' : 'beranda'}"></a><button class="tbl g s ik ciutkan" data-a="ciut" aria-label="Perkecil atau perbesar menu">${ic('panel-left-close', 'k')}</button></div><nav id="menu" aria-label="Menu utama"></nav><div class="bawah"><button class="mn" data-a="keluar" title="Keluar">${ic('log-out')}<span class="teks">Keluar</span></button></div></aside><div class="tirai" data-a="laci"></div>
        <div style="min-width:0"><header class="atasan"><div class="mulur"><h1 class="potong" id="jdl"></h1><p class="redup kecil sub potong" id="sub"></p></div><div id="alat" class="baris r"></div><button class="tbl ik tema-tbl" data-a="tema"></button><div class="bel"><button class="tbl ik" data-a="bel" aria-label="Pemberitahuan">${ic('bell')}</button><span id="titik"></span></div><div class="bel"><button class="baris r profil" data-a="menuProfil" aria-label="Menu akun" style="min-height:44px"><span class="ava">${esc(inisial(u.nama))}</span><span class="teks" style="text-align:left;max-width:140px"><span class="h4 potong" style="display:block">${esc(u.nama)}</span><span class="redup kecil">${u.role === 'admin' ? 'Administrator' : 'Member'}</span></span>${ic('chevron-down', 'k')}</button></div></header>
        <main id="isi" tabindex="-1"></main></div><nav class="nbawah" id="nbawah" aria-label="Navigasi cepat"></nav></div>`;
    }
    Tema.pakai(true); $('.rangka').classList.remove('buka'); this.id = id; this.H = H; this.segarkan(); return $('#isi');
  },
  segarkan() {
    if (this.area !== 'member' && this.area !== 'admin') return; const b = Sesi.boot, H = this.H, l = b.lencana || {}, n = { 'admin/helpdesk': l.tiket, 'admin/leads': l.leads, 'admin/moderasi': l.moderasi }, aktif = H.menu || this.id;
    const pasang = (s, h) => { const e = $(s); if (e._h !== h) { e.innerHTML = h; e._h = h; } };
    const tandai = s => $$(s + ' a').forEach(a => { const ya = a.getAttribute('href') === '#/' + aktif; a.classList.toggle('ada', ya); if (ya) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    pasang('#merek', this.merek(b.company)); IkonApp.cek();
    pasang('#menu', MENU[this.area].map(m => `<a class="mn" href="#/${m[0]}" title="${m[2]}">${ic(m[1])}<span class="teks">${m[2]}</span>${n[m[0]] ? `<span class="n">${n[m[0]] > 99 ? '99+' : n[m[0]]}</span>` : ''}</a>`).join('')); tandai('#menu');
    pasang('#nbawah', BAWAH[this.area].map(i => { const m = MENU[this.area].find(x => x[0] === i); return `<a href="#/${i}">${ic(m[1])}<span>${m[2].split(' ')[0]}</span></a>`; }).join('') + `<button data-a="laci">${ic('menu')}<span>Menu</span></button>`); tandai('#nbawah');
    $('#jdl').textContent = typeof H.judul === 'function' ? H.judul() : H.sapa ? 'Selamat datang, ' + Sesi.saya.nama.split(' ')[0] : H.judul; $('#sub').textContent = H.sub || ''; $('#alat').innerHTML = H.alat ? H.alat() : '';
    const ada = this.area === 'admin' ? (l.tiket || l.leads || l.moderasi) : (() => { const d = Data.intip('member.semua', {}), p = d && d.pengumuman[0]; return p && simpanLokal.baca('dibaca', '') !== p.id; })(); $('#titik').innerHTML = ada ? '<b></b>' : '';
  }
};

/* ================= tema terang / gelap (hanya halaman member dan admin) ================= */
const Tema = {
  dalam: false,
  gelap: () => simpanLokal.baca('tema', 'terang') === 'gelap',
  pakai(dalam) {
    this.dalam = dalam; const g = dalam && this.gelap(), h = document.documentElement, t = $('.tema-tbl'), m = $('meta[name=theme-color]');
    if (g) h.dataset.tema = 'gelap'; else delete h.dataset.tema;
    if (m) m.content = g ? '#101a30' : '#1565FF';
    if (t && t._g !== this.gelap()) { t._g = this.gelap(); t.innerHTML = ic(t._g ? 'sun' : 'moon'); const l = t._g ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'; t.setAttribute('aria-label', l); t.title = l; }
  },
  ganti() { simpanLokal.tulis('tema', this.gelap() ? 'terang' : 'gelap'); this.pakai(this.dalam); }
};

/* ================= komponen ================= */
const UI = {
  toast(t, j, aksi) { const el = document.createElement('div'); el.className = 'ts ' + (j || ''); el.innerHTML = ic(j === 'ok' ? 'circle-check' : j === 'bad' ? 'triangle-alert' : 'info') + `<span class="mulur">${esc(t)}</span>`; if (aksi) { const b = document.createElement('button'); b.className = 'tbl s m'; b.textContent = aksi.teks; b.onclick = aksi.fn; el.append(b); } $('#toast').append(el); while ($('#toast').children.length > 3) $('#toast').firstChild.remove(); if (!aksi) setTimeout(() => el.remove(), j === 'bad' ? 6000 : 3500); return el; },
  luring(ya) { let e = $('.luring'); if (ya && !e) { e = document.createElement('div'); e.className = 'luring'; e.textContent = 'Anda sedang offline. Data terakhir tetap bisa dibuka.'; document.body.prepend(e); } else if (!ya && e) e.remove(); },
  kerangka(j) { const k = (h, n) => Array(n).fill(`<div class="sk" style="height:${h}px"></div>`).join(''); return j === 'kartu' ? `<div class="gpos">${k(230, 8)}</div>` : j === 'dasbor' ? `<div class="grid g4">${k(110, 4)}</div><div class="grid g2" style="margin-top:16px">${k(240, 4)}</div>` : `<div class="kartu tumpuk m">${k(40, 1)}${k(48, 7)}</div>`; },
  kosong(ikon, judul, teks, tombol) { return `<div class="kosong"><span class="ubin">${ic(ikon)}</span><h3 class="h3">${esc(judul)}</h3><p>${esc(teks || '')}</p>${tombol || ''}</div>`; },
  gagal(t) { return `<div class="kartu">${this.kosong('triangle-alert', 'Belum bisa dimuat', t, `<button class="tbl u" data-a="cobaLagi">${ic('refresh-cw', 'k')}Coba lagi</button>`)}</div>`; },
  bar: (n, w) => `<div class="bar" role="progressbar" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.max(0, Math.min(100, n))}%${w ? ';background:' + w : ''}"></i></div>`,
  lapisan: [],
  buka({ judul, isi, kaki, kanan, lebar, siap, tutupDulu }) {
    const l = document.createElement('div'), fokus = document.activeElement; l.className = 'lapis ' + (kanan ? 'kn' : '');
    l.innerHTML = `<div class="dlg ${lebar ? 'lebar' : ''}" role="dialog" aria-modal="true" aria-label="${esc(judul)}"><header><h2 class="h3">${esc(judul)}</h2><button class="tbl g ik" data-tutup aria-label="Tutup">${ic('x')}</button></header><div class="bd">${isi}</div>${kaki ? `<footer>${kaki}</footer>` : ''}</div>`;
    const o = { el: l, tutup: hasil => { if (!l.isConnected) return; l.remove(); this.lapisan = this.lapisan.filter(x => x !== o); document.body.style.overflow = this.lapisan.length ? 'hidden' : ''; if (fokus && fokus.isConnected) fokus.focus({ preventScroll: true }); if (o.saatTutup) o.saatTutup(hasil); } };
    let tekan = null; l.addEventListener('pointerdown', e => { tekan = e.target; });
    l.addEventListener('click', e => { if ((e.target === l && tekan === l && !tutupDulu) || e.target.closest('[data-tutup]')) o.tutup(); });
    l.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = $$('a[href],button:not(:disabled),input:not(:disabled),select,textarea', l).filter(x => x.offsetParent); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } });
    document.body.append(l); document.body.style.overflow = 'hidden'; this.lapisan.push(o); if (siap) siap(l, o);
    const f = $('.bd input:not([type=hidden]):not([type=file]),.bd textarea,.bd select', l) || $('footer .tbl.u,footer .tbl', l) || $('[data-tutup]', l); if (f && (innerWidth > 760 || f.tagName === 'BUTTON')) f.focus({ preventScroll: true }); else $('.dlg', l).tabIndex = -1;
    return o;
  },
  tutupSemua() { this.lapisan.slice().forEach(x => x.tutup()); $$('.pop').forEach(x => x.remove()); },
  panel: null, segarkanPanel() { if (this.panel) this.panel(); },
  konfirmasi(teks, o = {}) { return new Promise(res => { const d = this.buka({ judul: o.judul || 'Konfirmasi', isi: `<p>${esc(teks)}</p>`, kaki: `<button class="tbl" data-tutup>Batal</button><button class="tbl ${o.bahaya ? 'x' : 'u'}" data-ya>${esc(o.ya || 'Ya, lanjutkan')}</button>`, siap: (l, x) => { $('[data-ya]', l).onclick = () => { x.saatTutup = null; x.tutup(); res(true); }; } }); d.saatTutup = () => res(false); }); },
  mintaPin() {
    return new Promise(res => {
      const d = this.buka({ judul: 'PIN Keamanan', isi: `<form class="tumpuk" id="fpin"><p class="redup">Aksi ini berisiko. Masukkan PIN 6 angka untuk melanjutkan. PIN berlaku 10 menit.</p><div class="isian"><label for="pinx">PIN</label><input class="inp" id="pinx" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><small class="salah" id="pinx-e"></small></div></form>`, kaki: '<button class="tbl" data-tutup>Batal</button><button class="tbl u" form="fpin">Lanjutkan</button>',
        siap: (l, x) => { $('#fpin', l).onsubmit = async e => { e.preventDefault(); const b = $('footer .u', l); b.classList.add('sibuk'); try { const r = await Api.panggil('pin.verifikasi', { pin: $('#pinx', l).value }); Api.pin = r.data.pin; x.saatTutup = null; x.tutup(); res(true); } catch (er) { $('#pinx-e', l).textContent = er.message; $('#pinx', l).value = ''; $('#pinx', l).focus(); } finally { b.classList.remove('sibuk'); } }; } });
      d.saatTutup = () => res(false);
    });
  },
  /* ---- formulir dari daftar bidang ---- */
  bidang(b, v) {
    const id = 'f_' + b.n, w = b.wajib ? ' required' : '', p = `id="${id}" name="${b.n}" ${b.ph ? `placeholder="${esc(b.ph)}"` : ''}${b.mati ? ' disabled' : ''}`; let x; v = v == null ? (b.awal == null ? '' : b.awal) : v;
    if (b.j === 'area') x = `<textarea class="inp" ${p} rows="${b.baris || 4}">${esc(v)}</textarea>`;
    else if (b.j === 'pilih') x = `<select class="inp" ${p}>${b.opsi.map(o => { const [k, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`;
    else if (b.j === 'cek') return `<div class="isian ${b.pn ? 'pn' : ''}" data-b="${b.n}"><label class="cek"><input type="checkbox" ${p} ${v === true || v === 'Ya' ? 'checked' : ''}><span>${esc(b.l)}</span></label></div>`;
    else if (b.j === 'multi') x = `<div class="tumpuk r kotak" id="${id}" style="max-height:220px;overflow:auto">${b.opsi.length ? b.opsi.map(([k, t]) => `<label class="cek"><input type="checkbox" value="${esc(k)}" data-multi="${b.n}" ${(v || []).includes(k) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('') : '<span class="redup">Belum ada pilihan.</span>'}</div>`;
    else if (b.j === 'gambar') x = `<input type="hidden" ${p} value="${esc(v)}"><label class="jatuh" data-unggah="gambar" data-ke="${id}"><input type="file" accept="image/*" hidden>${v ? `<img src="${esc(gambar(v, 300))}" alt="">` : `<span class="ubin">${ic('image')}</span>`}<span class="mulur"><b class="h4">${v ? 'Ganti gambar' : 'Pilih gambar'}</b><br><span class="redup kecil">PNG, JPG, atau WEBP. Otomatis diperkecil.</span></span></label>`;
    else if (b.j === 'berkas') x = `<input type="hidden" ${p} value="${esc(v)}"><label class="jatuh" data-unggah="berkas" data-ke="${id}"><input type="file" hidden accept="${b.terima || ''}"><span class="ubin">${ic('upload')}</span><span class="mulur"><b class="h4">${v ? 'Berkas sudah ada. Ganti?' : 'Pilih berkas untuk diunggah'}</b><br><span class="redup kecil">Maksimal 25 MB. Lebih besar: unggah ke Drive lalu tempel ID-nya.</span></span></label>`;
    else if (b.j === 'sandi') x = `<div class="dgikon kn"><input class="inp" type="password" ${p}${w} autocomplete="${b.ac || 'new-password'}"><button type="button" data-a="intip" aria-label="Tampilkan password">${ic('eye')}</button></div>`;
    else x = `<input class="inp" type="${b.j || 'text'}" ${p}${w} value="${esc(b.j === 'datetime-local' ? String(v).replace(' ', 'T').slice(0, 16) : v)}" ${b.mode ? `inputmode="${b.mode}"` : ''} ${b.ac ? `autocomplete="${b.ac}"` : ''}>`;
    return `<div class="isian ${b.pn ? 'pn' : ''}" data-b="${b.n}"><label for="${id}">${esc(b.l)}${b.wajib ? '' : ' <span class="redup kecil">(opsional)</span>'}</label>${x}${b.ket ? `<small>${esc(b.ket)}</small>` : ''}<small class="salah" data-e="${b.n}"></small></div>`;
  },
  nilai(f, bidang) { const o = {}; bidang.forEach(b => { if (b.j === 'multi') o[b.n] = $$(`[data-multi="${b.n}"]:checked`, f).map(x => x.value); else { const x = $('#f_' + b.n, f); if (!x) return; o[b.n] = b.j === 'cek' ? x.checked : b.j === 'datetime-local' ? x.value.replace('T', ' ') : x.value.trim(); } }); return o; },
  galat(f, e) { $$('[data-e]', f).forEach(x => { x.textContent = ''; }); $$('.inp.galat', f).forEach(x => x.classList.remove('galat')); let pertama; Object.entries((e && e.fields) || {}).forEach(([k, t]) => { const s = $(`[data-e="${k}"]`, f), i = $('#f_' + k, f); if (s) s.textContent = t; if (i) { i.classList.add('galat'); pertama = pertama || i; } }); if (pertama) pertama.focus(); },
  formulir({ judul, bidang, nilai, simpan, teks, atas, bawah, siap }) {
    return this.buka({ judul, kanan: true, tutupDulu: true, isi: `<form id="flaci" class="tumpuk" novalidate>${atas || ''}<div class="form2">${bidang.map(b => this.bidang(Object.assign({ pn: !b.st }, b), (nilai || {})[b.n])).join('')}</div>${bawah || ''}</form>`, kaki: `<button class="tbl" data-tutup>Batal</button><button class="tbl u" form="flaci">${esc(teks || 'Simpan')}</button>`,
      siap: (l, o) => {
        const f = $('#flaci', l); f.onsubmit = async e => {
          e.preventDefault(); const b = $('footer .u', l), v = this.nilai(f, bidang), kosong = {}; if (f.dataset.unggah > 0) return this.toast('Tunggu unggahan selesai dulu.', 'was');
          bidang.forEach(x => { if (x.wajib && (v[x.n] === '' || v[x.n] == null)) kosong[x.n] = 'Wajib diisi'; if (x.j === 'url' && v[x.n] && !aman(v[x.n])) kosong[x.n] = 'Harus diawali https://'; });
          if (Object.keys(kosong).length) return this.galat(f, { fields: kosong });
          b.classList.add('sibuk'); try { await simpan(v, o); } catch (er) { if (er.kode !== 'BATAL') { this.galat(f, er); if (!er.fields) this.toast(er.message, 'bad'); } } finally { b.classList.remove('sibuk'); }
        }; if (siap) siap(l, o);
      } });
  },
  tabel({ kolom, baris, kosong, id, per = 25, kunci = 'id' }) {
    if (!baris.length) return kosong || this.kosong('search', 'Tidak ada data', 'Belum ada data yang cocok.');
    const s = hst('hal_' + id, { n: 0 }), hal = Math.ceil(baris.length / per); if (s.n >= hal) s.n = hal - 1; const p = baris.slice(s.n * per, s.n * per + per);
    return `<div class="tabelw"><table class="tabel"><thead><tr>${kolom.map(k => `<th scope="col" class="${k.k || ''}">${esc(k.l)}</th>`).join('')}</tr></thead><tbody>${p.map(r => `<tr data-id="${esc(r[kunci])}" class="${r.__tunda ? 'tunda' : ''}">${kolom.map((k, i) => `<td data-l="${esc(k.l)}" class="${(k.k || '') + (i === 0 ? ' ut' : '') + (k.aksi ? ' ak' : '')}">${k.aksi ? `<div class="aksi">${k.f(r)}</div>` : k.f ? k.f(r) : esc(r[k.n])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` + (hal > 1 ? `<div class="hal"><span class="redup kecil angka">${s.n * per + 1}–${Math.min(baris.length, (s.n + 1) * per)} dari ${angka(baris.length)}</span><div class="baris r"><button class="tbl s ik" data-a="hal" data-ke="${id}" data-n="-1" ${s.n ? '' : 'disabled'} aria-label="Sebelumnya">${ic('chevron-left', 'k')}</button><button class="tbl s ik" data-a="hal" data-ke="${id}" data-n="1" ${s.n < hal - 1 ? '' : 'disabled'} aria-label="Berikutnya">${ic('chevron-right', 'k')}</button></div></div>` : '');
  },
  cari: (id, ph) => `<div class="dgikon mulur" style="min-width:min(220px,100%)">${ic('search')}<input class="inp" type="search" id="cari_${id}" data-cari="${id}" placeholder="${esc(ph)}" aria-label="${esc(ph)}" value="${esc(hst(id).cari || '')}" autocomplete="off"></div>`,
  pilTab: (id, k, daftar, kelas) => `<div class="${kelas || 'tab'}" role="tablist">${daftar.map(([v, t]) => `<button role="tab" aria-selected="${(hst(id)[k] || '') === v}" class="${(hst(id)[k] || '') === v ? 'ada' : ''}" data-a="setel" data-h="${id}" data-k="${k}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`,
  saring: (id, k, daftar, label) => `<select class="inp" style="width:auto;max-width:100%" id="s_${id}_${k}" data-setel="${id}" data-k="${k}" data-ikut="1" aria-label="${esc(label)}">${daftar.map(([v, t]) => `<option value="${esc(v)}" ${(hst(id)[k] || '') === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`,
  bintang: n => `<span class="bintang" role="img" aria-label="${n} dari 5 bintang">${[1, 2, 3, 4, 5].map(i => ic('star', 'k' + (i <= n ? ' n' : ''))).join('')}</span>`,
  kalender(tanda) { const d = new Date(), y = d.getFullYear(), b = d.getMonth(), awal = new Date(y, b, 1).getDay(), n = new Date(y, b + 1, 0).getDate(), pl = new Date(y, b, 0).getDate(), k = hariIni(), pre = k.slice(0, 8); let h = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(x => `<span class="h">${x}</span>`).join(''); for (let i = awal; i > 0; i--) h += `<span class="l">${pl - i + 1}</span>`; for (let i = 1; i <= n; i++) { const t = pre + String(i).padStart(2, '0'); h += `<span class="${t === k ? 'k' : tanda[t] ? 'a' : 's'}" ${tanda[t] ? `title="${esc(tanda[t])}"` : ''}>${i}</span>`; } return `<div class="kepala"><h3 class="h3">Kalender</h3><span class="redup kecil">${BULAN[b]} ${y}</span></div><div class="kal">${h}</div>`; }
};
const LENC = { Aktif: 'ok', Selesai: 'ok', Terkirim: 'ok', Terbit: 'ok', Daftar: 'ok', Ya: 'ok', Tampil: 'ok', Berlangsung: 'ok', 'Hari ini': 'ok', Rendah: '', Menunggu: 'was', Antre: 'was', Proses: 'was', Sedang: 'was', Ditinjau: 'was', Baru: 'inf', Diproses: 'inf', Dikerjakan: 'inf', Dihubungi: 'inf', Berjalan: 'inf', Mendatang: 'inf', Gagal: 'bad', Ditolak: 'bad', Mendesak: 'bad', Tinggi: 'bad', Batal: 'bad' };
const lenc = (s, t) => `<span class="lenc ${LENC[s] || ''}">${esc(t || s)}</span>`;
const TIPE = { PDF: ['file-text', 'bad'], WORD: ['file-text', 'inf'], ZIP: ['file-archive', 'was'], TXT: ['file-text', 'net'], EXCEL: ['file-spreadsheet', 'ok'] };
const tipeDari = n => { const e = String(n || '').split('.').pop().toLowerCase(); return { pdf: 'PDF', doc: 'Word', docx: 'Word', zip: 'ZIP', rar: 'ZIP', txt: 'TXT', xls: 'Excel', xlsx: 'Excel', csv: 'Excel' }[e] || e.toUpperCase().slice(0, 5) || 'Berkas'; };
const ubinTipe = t => { const x = TIPE[String(t).toUpperCase()] || ['file', '']; return `<span class="ubin ${x[1]}">${ic(x[0])}</span>`; };

/* ---- unggahan ---- */
const bacaBerkas = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(new Error('Berkas tidak bisa dibaca.')); r.readAsDataURL(f); });
async function kecilkan(f, maks = 1280) { const u = URL.createObjectURL(f); try { const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Gambar tidak bisa dibaca.')); i.src = u; }), s = Math.min(1, maks / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const b = await new Promise(r => c.toBlob(r, 'image/webp', .85)); return b && b.type === 'image/webp' ? b : new Promise(r => c.toBlob(r, 'image/jpeg', .88)); } finally { URL.revokeObjectURL(u); } }
async function unggah(label, f) {
  const jenis = label.dataset.unggah, form = label.closest('form'), sasar = document.getElementById(label.dataset.ke), t = $('b', label); if (!f) return;
  if (jenis === 'berkas' && f.size > 25 * 1048576) return UI.toast('Berkas lebih dari 25 MB. Unggah ke Google Drive lalu tempel ID-nya.', 'bad');
  form.dataset.unggah = (+form.dataset.unggah || 0) + 1; t.textContent = 'Mengunggah ' + f.name + '…';
  try {
    const b = jenis === 'gambar' ? await kecilkan(f) : f, nama = jenis === 'gambar' ? f.name.replace(/\.\w+$/, '') + (b.type === 'image/webp' ? '.webp' : '.jpg') : f.name;
    const r = await Api.panggil('admin.unggah', { nama, mime: b.type || 'application/octet-stream', isi: await bacaBerkas(b), publik: jenis === 'gambar' });
    sasar.value = r.data.id; t.textContent = 'Terunggah: ' + f.name;
    if (jenis === 'gambar') { const i = document.createElement('img'); i.src = URL.createObjectURL(b); i.alt = ''; const l = $('img,.ubin', label); if (l) l.replaceWith(i); }
    else { const n = $('#f_nama', form), u = $('#f_ukuran', form), p = $('#f_tipe', form); if (n && !n.value) n.value = f.name; if (u) u.value = r.data.ukuran; if (p) p.value = [...p.options].some(o => o.value === tipeDari(f.name)) ? tipeDari(f.name) : 'Lainnya'; }
  } catch (e) { t.textContent = 'Gagal. Pilih lagi'; UI.toast(e.message, 'bad'); } finally { form.dataset.unggah--; }
}
function unduhBlob(b, nama) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }

/* ================= grafik SVG ================= */
const WARNA = ['#22B566', '#1565FF', '#7A45E5', '#F7922B', '#12A0B0', '#EF3340'];
const Grafik = {
  donat(data, tengah, bawah) { const tot = data.reduce((a, d) => a + d.n, 0), R = 58, C = 2 * Math.PI * R; let off = 0; const seg = tot ? data.filter(d => d.n > 0).map(d => { const l = d.n / tot * C, s = `<circle cx="75" cy="75" r="${R}" fill="none" stroke="${d.w}" stroke-width="15" stroke-dasharray="${Math.max(0, l - (l < C ? 2 : 0))} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 75 75)"><title>${esc(d.l)}: ${d.t || d.n}</title></circle>`; off += l; return s; }).join('') : '';
    return `<div class="donat"><svg class="bagan" viewBox="0 0 150 150" role="img" aria-label="${esc(data.map(d => d.l + ' ' + (d.t || d.n)).join(', '))}"><circle cx="75" cy="75" r="${R}" fill="none" stroke="#E8EDF5" stroke-width="15"/>${seg}<text x="75" y="78" text-anchor="middle" style="font-size:22px;font-weight:700;fill:#0B1B3F">${esc(tengah)}</text><text x="75" y="95" text-anchor="middle">${esc(bawah)}</text></svg><div class="legenda">${data.map(d => `<div><i style="background:${d.w}"></i><span class="redup">${esc(d.l)}</span><b>${esc(d.t || angka(d.n))}</b></div>`).join('')}</div></div>`; },
  garis(data, panjang) { if (!data.length) return ''; const W = panjang ? 1040 : 440, H = panjang ? 220 : 180, L = 30, B = 24, mx = Math.max(4, ...data.map(d => d.n)), st = Math.ceil(mx / 4), top = st * 4, x = i => L + (data.length < 2 ? (W - L) / 2 : i * (W - L - 8) / (data.length - 1)), y = n => 8 + (H - B - 8) * (1 - n / top), p = data.map((d, i) => `${x(i).toFixed(1)},${y(d.n).toFixed(1)}`), tiap = Math.ceil(data.length / 5);
    return `<svg class="bagan ${panjang ? 'panjang' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik garis, nilai tertinggi ${mx}"><defs><linearGradient id="gd" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1565FF" stop-opacity=".22"/><stop offset="1" stop-color="#1565FF" stop-opacity="0"/></linearGradient></defs>${[0, 1, 2, 3, 4].map(i => `<line x1="${L}" x2="${W}" y1="${y(i * st)}" y2="${y(i * st)}" stroke="#E8EDF5" ${i ? 'stroke-dasharray="4 4"' : ''}/><text x="${L - 8}" y="${y(i * st) + 4}" text-anchor="end">${i * st}</text>`).join('')}<polygon points="${x(0)},${y(0)} ${p.join(' ')} ${x(data.length - 1)},${y(0)}" fill="url(#gd)"/><polyline points="${p.join(' ')}" fill="none" stroke="#1565FF" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${data.map((d, i) => `<g>${i % tiap === 0 ? `<text x="${x(i)}" y="${H - 4}" text-anchor="${i ? 'middle' : 'start'}">${esc(tgl(d.l).replace(/ \d{4}$/, ''))}</text>` : ''}<circle cx="${x(i)}" cy="${y(d.n)}" r="${data.length > 20 ? 2 : 3.5}" fill="#fff" stroke="#1565FF" stroke-width="1.8"/><rect x="${x(i) - 8}" y="0" width="16" height="${H - B}" fill="transparent"><title>${esc(tgl(d.l))}: ${d.n}</title></rect></g>`).join('')}</svg>`; },
  batang(data, maks, akhir = '%') { return `<div class="tumpuk">${data.map((d, i) => `<div class="barisb"><span class="redup potong" title="${esc(d.l)}">${esc(d.l)}</span>${UI.bar(maks ? d.n / maks * 100 : 0, d.w || WARNA[i % 6])}<b>${String(d.n).replace('.', ',')}${akhir}</b></div>`).join('')}</div>`; }
};

/* ================= kejadian global ================= */
const Aksi = {
  cobaLagi() { Router.kini && Router.kini.muat && Router.kini.muat(Router.q).forEach(([a, p]) => { delete Data.jalan[Data.kunci(a, p)]; }); Router.tampil(); },
  tema() { Tema.ganti(); },
  ciut() { const r = $('.rangka'); simpanLokal.tulis('ciut', r.classList.toggle('ciut')); },
  laci() { $('.rangka').classList.toggle('buka'); },
  async keluar() { if (!await UI.konfirmasi('Keluar dari akun ini? Data yang tersimpan di perangkat ikut dihapus.', { ya: 'Keluar' })) return; const a = Sesi.saya.role === 'admin'; Sesi.keluar(); ke(a ? '#/masuk-admin' : '#/masuk'); },
  setel(el) { hst(el.dataset.h)[el.dataset.k] = el.dataset.v; hst('hal_' + el.dataset.h, { n: 0 }).n = 0; Router.ulang(); },
  hal(el) { hst('hal_' + el.dataset.ke).n += +el.dataset.n; Router.ulang(); },
  intip(el) { const i = el.parentNode.querySelector('input'), p = i.type === 'password'; i.type = p ? 'text' : 'password'; el.innerHTML = ic(p ? 'eye-off' : 'eye'); el.setAttribute('aria-label', p ? 'Sembunyikan password' : 'Tampilkan password'); },
  pop(el, html) { const l = el.parentNode.querySelector('.pop'); $$('.pop').forEach(x => x.remove()); if (l) return; const d = document.createElement('div'); d.className = 'pop'; d.innerHTML = html; el.parentNode.append(d); },
  menuProfil(el) { Aksi.pop(el, (Sesi.saya.role === 'admin' ? `<a href="#/admin/pengaturan">${ic('settings')}Pengaturan</a><button data-a="gantiSandi">${ic('lock')}Ganti password</button><a href="#/">${ic('globe')}Lihat landing page</a>` : `<a href="#/profil">${ic('user')}Profil saya</a><button data-a="gantiSandi">${ic('lock')}Ganti password</button>`) + `<button data-a="keluar" style="color:var(--bad-tbl)">${ic('log-out')}Keluar</button>`); },
  bel(el) {
    if (Sesi.saya.role === 'admin') { const l = Sesi.boot.lencana || {}; return Aksi.pop(el, [[l.tiket, 'tiket menunggu balasan', 'admin/helpdesk', 'life-buoy'], [l.leads, 'lead baru', 'admin/leads', 'user-plus'], [l.moderasi, 'testimoni perlu ditinjau', 'admin/moderasi', 'shield-check']].filter(x => x[0]).map(x => `<a href="#/${x[2]}">${ic(x[3])}<span><b>${x[0]}</b> ${x[1]}</span></a>`).join('') || '<p class="redup" style="padding:12px">Tidak ada pemberitahuan baru.</p>'); }
    const d = Data.intip('member.semua', {}), a = d ? d.pengumuman.slice(0, 5) : []; if (a[0]) simpanLokal.tulis('dibaca', a[0].id); $('#titik').innerHTML = '';
    Aksi.pop(el, a.map(p => `<div style="padding:10px 12px"><b class="h4">${esc(p.judul)}</b><p class="redup kecil pra">${esc(p.isi)}</p><span class="redup kecil">${tgl(p.dibuat)}</span></div>`).join('') || '<p class="redup" style="padding:12px">Belum ada pengumuman.</p>');
  },
  gantiSandi() {
    UI.formulir({ judul: 'Ganti password', bidang: [{ n: 'lama', l: 'Password lama', j: 'sandi', wajib: 1, ac: 'current-password' }, { n: 'password', l: 'Password baru', j: 'sandi', wajib: 1, ket: 'Minimal 8 karakter, berisi huruf dan angka.' }, { n: 'ulang', l: 'Ulangi password baru', j: 'sandi', wajib: 1 }],
      simpan: async (v, o) => { if (v.password !== v.ulang) throw new GalatApi('VALIDASI', '', { ulang: 'Password tidak sama' }); const r = await Api.panggil('auth.gantiPassword', { lama: v.lama, password: v.password }); Api.token = r.data.token; Sesi.terapkan(r.data.token, Object.assign({}, Sesi.boot, { saya: Object.assign({}, Sesi.saya, { wajib_ganti: 'Tidak' }) })); o.tutup(); UI.toast(r.pesan, 'ok'); Object.values(Data.c).forEach(e => { e.basi = true; }); Router.tampil(); } });
  }
};
document.addEventListener('click', e => {
  if (!e.target.closest('.bel')) $$('.pop').forEach(x => x.remove());
  const b = e.target.closest('[data-a]'); if (b && Aksi[b.dataset.a]) { if (b.tagName !== 'INPUT' && b.type !== 'submit') e.preventDefault(); Aksi[b.dataset.a](b, e); }
  const a = e.target.closest('.pop a'); if (a) $$('.pop').forEach(x => x.remove());
});
document.addEventListener('input', e => { const c = e.target.closest('[data-cari]'); if (c) { hst(c.dataset.cari).cari = c.value; hst('hal_' + c.dataset.cari, { n: 0 }).n = 0; cariUlang(); } });
const cariUlang = tunda(() => Router.ulang(), 120);
document.addEventListener('change', e => { const s = e.target.closest('[data-setel]'); if (s) { hst(s.dataset.setel)[s.dataset.k] = s.value; hst('hal_' + s.dataset.setel, { n: 0 }).n = 0; Router.ulang(); } const u = e.target.closest('[data-unggah] input[type=file]'); if (u) { unggah(u.closest('[data-unggah]'), u.files[0]); u.value = ''; } });
['dragover', 'dragleave', 'drop'].forEach(v => document.addEventListener(v, e => { const l = e.target.closest && e.target.closest('[data-unggah]'); if (!l) return; e.preventDefault(); l.classList.toggle('di', v === 'dragover'); if (v === 'drop') unggah(l, e.dataTransfer.files[0]); }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const l = UI.lapisan.at(-1); if (l) l.tutup(); $$('.pop').forEach(x => x.remove()); const r = $('.rangka.buka'); if (r) r.classList.remove('buka'); } });
/* Data halaman diambil saat kursor/jari mendekati menu, sebelum diklik. */
const niat = {}; ['pointerover', 'touchstart', 'focusin'].forEach(v => document.addEventListener(v, e => { const a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.saya) return; const id = a.getAttribute('href').slice(2).split('?')[0], H = Hal[id]; if (!H || !H.muat || H.area === 'publik' || Date.now() - (niat[id] || 0) < 30000) return; niat[id] = Date.now(); Data.prefetch(H.muat(Object.fromEntries(new URLSearchParams(a.getAttribute('href').split('?')[1] || '')))); }, { passive: true }));
addEventListener('hashchange', () => Router.tampil());
addEventListener('online', () => { UI.luring(false); Object.values(Data.c).forEach(e => { e.basi = true; }); Router.tampil(); }); addEventListener('offline', () => UI.luring(true));
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && !i.dataset.gagal) { i.dataset.gagal = 1; i.style.visibility = 'hidden'; } }, true);
