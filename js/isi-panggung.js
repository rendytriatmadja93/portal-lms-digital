/* isi-panggung.js — kalimat dan warna panggung 3D di landing page. Boleh diubah tanpa merakit ulang apa pun.
 * Judul besar dan paragrafnya diambil dari menu Company → Hero. Nama di `bagian` harus sama dengan label di model 3D. */
window.PANGGUNG = {
  awal: 'Video', merek: 'Portal LMS Digital', font: '800 60px Figtree', fontBerkas: 'font/figtree.woff2',
  tujuan: '#katalog', tujuanSemua: '#katalog', tanpaData: true,
  teks: { panel: 'Tentang {nama}', lain: 'Lihat katalog produk' },
  daftar: {
    'Video': { latar: '#1565FF', teks: '#FFFFFF', kalimat: 'Belajar bertahap, lalu lanjutkan dari materi terakhir.', bagian: ['Tombol putar', 'Video kelas', 'Daftar materi', 'Bisa dari laptop'], poin: ['Materi video tersusun per kelas', 'Tanda selesai dan progres otomatis', 'Ringkasan dan target di setiap materi', 'Diskusi dengan peserta dan pengajar'] },
    'Materi': { latar: '#FFC94D', teks: '#0B1B3F', kalimat: 'Semua berkas latihan ada di kelasnya masing-masing.', bagian: ['Dokumen Word', 'Modul PDF', 'Lembar Excel', 'Aset ZIP', 'Rapi per kelas'], poin: ['PDF, Word, Excel, TXT, dan ZIP', 'Cari berdasarkan nama, kelas, atau format', 'Simpan tautan referensi pribadi Anda'] },
    'Prompt': { latar: '#6A35D6', teks: '#FFFFFF', kalimat: 'Pilih kategori, salin promptnya, lalu langsung dipakai.', bagian: ['Untuk aplikasi AI', 'Salin sekali klik', 'Dibagi per kategori', 'Koleksi kartu', 'Bertambah terus'], poin: ['Koleksi Master Prompt per kategori', 'Tersalin dengan satu ketukan', 'Bank Skill dan library aplikasi pendukung'] },
    'Aplikasi': { latar: '#B8F0D2', teks: '#0B1B3F', kalimat: 'Pasang di layar utama HP tanpa lewat Play Store.', bagian: ['Kabar WhatsApp', 'Tampilan ringan', 'Progres belajar', 'Terpasang di HP'], poin: ['Berjalan di Android, iPhone, dan komputer', 'Kelas yang pernah dibuka tetap tampil saat offline', 'Kabar akun dan tiket lewat WhatsApp', 'AI Asisten untuk panduan fitur'] }
  }
};
