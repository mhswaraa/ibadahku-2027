# IbadahKu 2027 — Spiritual & Worship Tracker

Aplikasi pendamping ibadah **100% offline-first** untuk memantau pertumbuhan ibadah sepanjang 2027: checklist ibadah harian, jadwal sholat, tasbih digital, tilawah & target khatam, mode Ramadhan 1448 H, jurnal muhasabah/doa/kajian, hingga laporan tren dan ekspor data.

Seluruh data tersimpan di perangkat (IndexedDB) — tanpa server, tanpa akun, tanpa sinkronisasi awan. Bisa dipasang sebagai aplikasi (PWA) dan tetap berjalan penuh saat offline.

---

## Fitur Utama

### Beranda
- **Sapaan personal** (nama panggilan dari onboarding/Setelan) dan navigasi tanggal (Kemarin · Hari Ini · Besok + pemilih tanggal).
- **Target Harian & Streak**: skor ibadah harian, jumlah ibadah selesai, streak dan rekor.
- **Jadwal sholat offline** (metode Kemenag RI via `adhan`): kartu tipis berisi 5 waktu sholat + countdown ke waktu sholat berikutnya. Pilih dari **51 kota** di Indonesia atau gunakan koordinat GPS/kustom. Ketuk kartu untuk detail jadwal.
- **Kartu Ramadhan 1448 H** (muncul bila Mode Ramadhan diaktifkan di Setelan).
- **Pengingat backup otomatis** bila backup terakhir >14 hari lalu, atau belum pernah backup dan total catatan >10.
- **Checklist ibadah wajib** (Subuh, Dzuhur, Ashar, Maghrib, Isya) dan **sunnah** (Dhuha, Tahajud, Rawatib, Dzikir Pagi, Dzikir Petang, Puasa Senin-Kamis) dengan status tepat waktu / terlambat / terlewat / udzur.

### Tasbih Digital
- Preset **33x**, **100x**, atau bebas.
- Getar halus (`navigator.vibrate`) setiap hitungan bila perangkat mendukung.
- **Reset aman** dua langkah agar tidak terhapus tak sengaja.
- Bila ditautkan ke item checklist (mis. Dzikir Pagi/Petang), mencapai target otomatis menandai item tersebut **Tepat Waktu** (`on_time`) di `dailyLogs`.

### Mode Ramadhan 1448 H
- Diaktifkan lewat toggle di **Setelan**.
- Kartu Beranda menampilkan fase **sebelum / selama / sesudah** Ramadhan, checklist harian **Puasa Wajib, Tarawih, Witir, Qiyamul Lail** (hanya terbuka pada 10 malam terakhir, malam ke-21 s.d. 30), dan **Zakat Fitrah**.
- **Target khatam Ramadhan** 1 juz/hari (20 halaman) dengan akumulasi bacaan selama rentang Ramadhan.
- **Tracker hutang & qadha puasa** sepanjang tahun (catat hutang, catat qadha, ringkasan sisa) yang bisa dibuka dari kartu Ramadhan maupun Setelan.

> **Catatan tanggal:** Ramadhan 1448 H diperkirakan **8 Februari – 9 Maret 2027 (30 hari)** dan Idul Fitri **10 Maret 2027**, mengacu pada Kalender Hijriah Indonesia 2027 (Kemenag RI). Tanggal resmi dapat bergeser 1 hari menunggu **sidang isbat**. Konstanta tanggal terpusat di `src/utils/ramadan.js` (`RAMADAN_1448`) sehingga mudah disesuaikan.

### Tilawah, Sedekah & Amal
- **Tilawah**: target bacaan harian (default 4 halaman, bisa diubah), posisi terakhir (juz/surah/ayat/halaman), estimasi khatam, riwayat bacaan, dan **kartu share pencapaian khatam** (PNG).
- Sub-tab **Sedekah & Amal**: catat sedekah (nominal Rupiah), kebaikan harian, dan daftar doa.

### Jurnal
- **Muhasabah**: refleksi malam dengan mood, rasa syukur, dan rencana perbaikan.
- **Doa**: daftar doa dengan kategori, status (menunggu/terkabul), dan catatan.
- **Kajian**: catatan kajian dengan pemateri, ringkasan, dan aksi.
- **Pencarian & filter cepat** di ketiga sub-tab: kata kunci, chip mood, kategori, serta filter pemateri (dengan tombol Reset Filter saat hasil kosong).

### Laporan & Analitik
- **Perbandingan pekanan**: 7 hari terakhir vs 7 hari sebelumnya (selisih poin persen konsistensi, hari aktif, halaman tilawah).
- **Tampilan Bulanan & Tahunan**: ringkasan bulan, kalender konsistensi (heatmap harian), rasio ibadah, paling konsisten / paling sering terlewat, grafik 12 bulan, dan ringkasan khatam tahunan.
- **Kartu shareable PNG** (1080×1350) untuk **ringkasan bulanan** dan **pencapaian khatam**. Kartu bulanan hanya memuat skor & metrik agregat — tidak pernah membocorkan isi muhasabah.

### Ekspor, Backup & Restore
- **Backup JSON** lengkap (`ibadahku-backup-YYYY-MM-DD.json`) dan **Restore JSON**.
- **Ekspor Laporan Excel** (`ibadahku-2027-laporan-YYYY-MM-DD.xlsx`) berisi **8 sheet**:
  1. `Ringkasan_Bulanan`
  2. `Log_Ibadah_Harian`
  3. `Tilawah_Bacaan`
  4. `Sedekah_Kebaikan`
  5. `Jurnal_Doa_Kajian`
  6. `Muhasabah_Malam`
  7. `Checklist_Ramadhan`
  8. `Hutang_Qadha_Puasa`

### Tampilan & Pengalaman
- **Soft Dark Olive**: mode terang yang lembut dan mode malam olive gelap (`#0f150b`). Toggle di header Beranda dan switch di Setelan; preferensi disimpan di IndexedDB + cache `localStorage`.
- **Onboarding sekali jalan** (3 langkah): nama panggilan, kota jadwal sholat, dan target tilawah harian; menghasilkan sapaan personal di Beranda.
- **Quick-Add global**: tombol FAB `+` di tengah BottomNav untuk mencatat cepat **Tilawah, Sedekah, Kebaikan, atau Doa** dari halaman mana pun.
- **Kunci PIN** opsional untuk membuka aplikasi.
- **BottomNav 5 slot**: Beranda · Tilawah · `+` · Jurnal · Laporan; Setelan dibuka lewat ikon gerigi di header Beranda.

### PWA (Progressive Web App)
- Dapat dipasang ke layar utama (manifest, ikon 192/512/maskable, `display: standalone`).
- **Service worker offline** dengan `registerType: 'prompt'` — pembaruan tidak dipaksakan; pengguna melihat banner **"Versi baru IbadahKu tersedia"** dan menekan **Perbarui** saat siap.
- **Tombol pasang kustom** ("Pasang IbadahKu ke Perangkat") muncul di Setelan lewat event `beforeinstallprompt`; tersedia panduan manual untuk browser yang tidak mendukung (termasuk iOS Safari).

---

## Teknologi

| Lapisan | Teknologi |
| --- | --- |
| UI | React 19, Tailwind CSS 4, lucide-react |
| Build | Vite 6, `@vitejs/plugin-react` |
| Penyimpanan | Dexie 4 (IndexedDB `IbadahKuDB` versi 2), `dexie-react-hooks` |
| Jadwal sholat | `adhan` (parameter Kemenag RI) |
| Excel | SheetJS (`xlsx`) |
| PWA | `vite-plugin-pwa` (Workbox) |
| Ikon | Skrip Python + Pillow (`scripts/generate-icons.py`) |

---

## Menjalankan Proyek

Prasyarat: **Node.js 18+** dan npm.

```bash
# 1. Pasang dependensi
npm install

# 2. Mode pengembangan (HMR)
npm run dev

# 3. Build produksi ke folder dist/
npm run build

# 4. Pratinjau hasil build (termasuk service worker PWA)
npm run preview
```

Build produksi menghasilkan bundel di `dist/` dengan service worker siap pakai. Untuk menguji PWA secara penuh (install prompt & update prompt), gunakan `npm run build` lalu `npm run preview` melalui `http://localhost` atau HTTPS.

### Regenerasi Ikon PWA

Ikon di `public/` (`icon-192.png`, `icon-512.png`, `icon-512-maskable.png`, `icon-180.png`, `apple-touch-icon.png`) dihasilkan dari skrip:

```bash
pip install pillow
python scripts/generate-icons.py
```

---

## Struktur Proyek

```text
ibadahku-2027/
├── index.html                  # Meta, font, manifest link
├── vite.config.js              # Konfigurasi Vite + PWA (prompt mode)
├── public/                     # Ikon PWA, favicon, apple-touch-icon
├── scripts/
│   └── generate-icons.py       # Generator ikon PNG
└── src/
    ├── main.jsx                # Entry: inisialisasi PWA + render React
    ├── App.jsx                 # Root: tema, onboarding, PIN, PWA banner, Quick-Add
    ├── index.css               # Tailwind + tema Soft Dark Olive
    ├── data/
    │   └── cities.js           # 51 kota + koordinat & zona waktu
    ├── db/
    │   └── database.js         # Skema Dexie v2, seed, helper settings, backup
    ├── utils/
    │   ├── prayerTimes.js      # Jadwal sholat offline (adhan, Kemenag RI)
    │   ├── ramadan.js          # Tanggal & logika Ramadhan 1448 H
    │   ├── format.js           # Tanggal, skor harian, streak, estimasi khatam, pekanan
    │   ├── records.js          # Rekor pribadi
    │   ├── backup.js           # Backup JSON & pengingat backup
    │   ├── exportExcel.js      # Ekspor 8 sheet Excel
    │   ├── shareCard.js        # Render kartu PNG (bulanan & khatam) + share
    │   └── pwa.js              # Registrasi SW, prompt install, prompt update
    ├── components/
    │   ├── BottomNav.jsx       # 5 slot + FAB Quick-Add
    │   ├── QuickAddSheet.jsx   # Form cepat Tilawah/Sedekah/Kebaikan/Doa
    │   ├── PrayerTimesCard.jsx # Kartu jadwal sholat + countdown + sheet detail
    │   ├── RamadanCard.jsx     # Kartu & checklist Ramadhan
    │   ├── QadhaTrackerModal.jsx
    │   ├── TasbihModal.jsx
    │   ├── ShareCardModal.jsx  # Pratinjau, unduh, & bagikan kartu PNG
    │   ├── Onboarding.jsx      # 3 langkah: nama, kota, target tilawah
    │   ├── PinLock.jsx         # Kunci PIN opsional
    │   └── SearchPill.jsx
    └── pages/
        ├── HomePage.jsx        # Beranda
        ├── TilawahPage.jsx     # Tilawah, Sedekah & Amal
        ├── JournalPage.jsx     # Muhasabah, Doa, Kajian
        ├── StatsPage.jsx       # Laporan bulanan & tahunan
        └── SettingsPage.jsx    # Profil, tema, jadwal sholat, backup, PWA, reset
```

---

## Penyimpanan Data & Privasi

- Database: **IndexedDB `IbadahKuDB` versi 2** dengan object store: `worshipItems`, `dailyLogs`, `readingLogs`, `goodDeeds`, `prayers`, `studyNotes`, `reflections`, `ramadanLogs`, `qadhaLogs`, `settings`.
- Preferensi kecil (tema) di-cache di `localStorage` (`ibadahku-theme`) agar tidak berkedip saat memuat; sumber kebenaran tetap di IndexedDB.
- Tidak ada telemetri, iklan, atau pengiriman data ke server. Satu-satunya permintaan jaringan saat pertama kali memuat adalah font Google (Plus Jakarta Sans) yang otomatis fallback ke `system-ui` saat offline.
- Menghapus data situs / menekan **Reset Semua Data** di Setelan akan menghapus seluruh catatan lokal secara permanen — lakukan **Backup JSON** terlebih dahulu.

---

## Catatan Pengembangan

- Tanggal Ramadhan & Idul Fitri terpusat di `src/utils/ramadan.js`; perbarui `RAMADAN_1448` bila sidang isbat menetapkan tanggal berbeda.
- Parameter metode Kemenag RI (Fajr 20°, Isya 18°, Maghrib 1°, madhab Syafi'i, pembulatan ke atas, ihtiyat) ada di `getKemenagParams()` pada `src/utils/prayerTimes.js`.
- Service worker memakai mode `prompt` (`skipWaiting: false`, `clientsClaim: true`). Jangan ubah ke `autoUpdate` bila ingin mempertahankan banner pembaruan.
- Skema database menggunakan versi Dexie bernomor; tambahkan `db.version(3).stores(...)` untuk perubahan skema berikutnya agar data pengguna tidak hilang.
- Skrip `npm run build` dapat menampilkan peringatan ukuran chunk >500 kB (dipengaruhi `xlsx` dan `adhan`); ini hanya peringatan dan tidak memengaruhi fungsi.
