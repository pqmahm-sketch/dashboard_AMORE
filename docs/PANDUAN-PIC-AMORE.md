# Panduan PIC — Pemeliharaan Dashboard AMORE

> Untuk: PIC yang bertanggung jawab menjaga Dashboard AMORE tetap benar tiap bulan.
> Bahasa dibuat sesederhana mungkin. Tidak perlu bisa coding.

---

## 1. Latar belakang (kenapa ada panduan ini)

Dashboard AMORE menampilkan angka pencapaian (achievement) tiap Main Dealer. Angka itu **tidak
diketik manual** — ia mengalir otomatis lewat rangkaian rumus dari beberapa spreadsheet:

```
Spreadsheet AHM  →  Spreadsheet MD  →  Dashboard  →  tampilan web
   (data mentah)     (disaring per       (angka %)
                      bulan & tahun)
```

Karena semua terhubung rumus, sesekali bisa "tersendat", misalnya:
- sambungan antar-spreadsheet (IMPORTRANGE) terputus,
- rumus di sebuah kolom tak sengaja tertimpa ketikan,
- ada **kode Main Dealer baru** yang belum terdaftar, sehingga kolom Region kosong,
- pergantian bulan/tahun belum disiapkan kolomnya.

Dulu masalah seperti ini harus dicari dan dibetulkan manual — lama dan mudah terlewat.

## 2. Tujuan sistem ini

Membuat pemeliharaan jadi **cepat & minim repot**:
- **Ketahuan cepat:** sistem memeriksa dirinya sendiri tiap bulan dan mengirim email bila ada masalah.
- **Dibetulkan cepat:** ada "asisten AI" (agent) yang bisa mendiagnosa dan memperbaiki rumus yang
  rusak secara otomatis, dan meminta persetujuanmu untuk hal yang berisiko.

## 3. Gambaran sistem (2 lapis)

**Lapis 1 — Penjaga otomatis di dalam Google (health-check).**
Tiap **tanggal 8** sekitar jam 07:00, Google menjalankan pemeriksaan sendiri, menulis hasilnya ke
sheet bernama **`Health`**, dan **mengirim email** bila ada yang perlu ditinjau.

**Lapis 2 — Asisten AI (agent Claude) lewat perintah `/maintain`.**
Saat ada masalah, kamu buka Claude lalu ketik `/maintain`. Asisten akan memeriksa, **memperbaiki
otomatis error yang aman**, dan **menanyakan izin** untuk perbaikan yang berisiko (yang menyentuh data).

**Tambahan — pengingat bulanan.** Tiap tanggal 8 ada notifikasi otomatis "waktunya cek AMORE".

---

## 4. Rutinitas bulanan PIC (cukup ikuti kalender ini)

| Kapan | Yang dilakukan |
|---|---|
| **Tanggal 6** | Isi **Google Form** pengecekan (link dikirim via email otomatis). Pertanyaan: *"Apakah sudah waktunya ganti bulan pengecekan?"* Jawab **Ya** → pilih Bulan & Tahun baru. Jawab **Tidak** → selesai, periode tidak berubah. |
| **Tanggal 8** | Cek email/notifikasi hasil pemeriksaan. **Semua PASS/hijau → tidak perlu apa-apa.** Ada **WARN/FAIL** → buka Claude, jalankan **`/maintain`**, ikuti langkahnya (lihat bagian 6). |
| **Awal tahun baru** (sekali setahun) | Minta asisten menambah kolom bulan tahun baru di sheet Rekap: jalankan `/maintain` lalu setujui langkah "tambah kolom tahun". (Saat ini kolom sudah tersedia s/d **Des-2027**.) |

> Catatan: kalau pada tgl 6 kamu jawab **Ya**, saat itu juga sistem otomatis **membekukan** angka
> bulan yang baru selesai ke sheet `Rekap Result All MD`, lalu pindah ke bulan berikutnya. Kamu tidak
> perlu menghitung apa pun.

### Penting — bagaimana angka bulan berjalan bekerja (model LIVE)

Di sheet `Rekap Result All MD`, tiap kolom = satu bulan. Cara kerjanya:

- **Bulan yang sedang berjalan** (mis. Desember saat ini): kolomnya **tampil LIVE** — angkanya
  mengikuti `Dashboard` secara otomatis dan **ikut berubah** setiap ada data baru masuk. Ini **wajar**;
  angka itu **belum final** (masih berjalan).
- **Saat bulan ditutup** (kamu jawab **Ya** di Form bulan berikutnya): angka bulan itu **dibekukan**
  menjadi nilai tetap (statik) — itulah angka final yang tersimpan selamanya.
- **Bulan yang sudah lewat**: angka **beku (statik)**, tidak berubah lagi.
- **Bulan yang belum tiba** (masa depan): kolomnya tampak **kosong** dulu, nanti menyala sendiri saat
  bulannya tiba.

> Ringkas: **berjalan = hidup/berubah (belum final) → ditutup = beku (final)**. Jadi kalau kamu lihat
> angka bulan berjalan di Rekap berubah-ubah, itu **normal**, bukan error.

---

## 5. Cara membaca sheet `Health`

Buka spreadsheet **MD** → tab **`Health`**. Isinya tabel status:

| Warna | Status | Artinya |
|---|---|---|
| 🟢 Hijau | **PASS** | Sehat, tidak perlu tindakan. |
| 🟡 Kuning | **WARN** | Perlu diperhatikan (mis. ada kode Main Dealer baru, atau filter belum ada data). |
| 🔴 Merah | **FAIL** | Ada yang rusak (mis. rumus hilang/terputus) — perlu diperbaiki. |

Kolom **Detail** menjelaskan masalahnya dan di **sel/sheet mana**. Kalau ada WARN/FAIL → lanjut ke bagian 6.

### Arti tiap baris pemeriksaan & tindakan PIC

Health-check memeriksa 8 area. Ini arti tiap baris dan apa yang harus kamu lakukan:

| Baris (Area) | Kalau WARN/FAIL artinya | Tindakan PIC |
|---|---|---|
| **Kelengkapan script** | Ada file `.gs` belum ditempel/Save ke Apps Script | Buka **Extensions → Apps Script**, pastikan **semua** file `.gs` (00, 02, 03, 04, 05, 06) ada, lalu **Save**. Uji ulang `jalankanHealthCheck`. |
| **IMPORTRANGE** | Sambungan AHM→MD putus, atau butuh izin "Allow access" | Buka `Data Mentah All!A1`; kalau muncul tombol **Allow access**, klik. Kalau WARN "A2 kosong" = sumber AHM belum ada data → cukup tunggu. Masih merah → `/maintain`. |
| **Kolom turunan M/N/O/P** | Rumus Region/Bulan/Tahun tertimpa atau error | `/maintain` → **auto-fix** (asisten pasang ulang rumus; aman). |
| **Region / master data** | Ada **kode Main Dealer baru** belum terdaftar (kolom Region kosong) | `/maintain` → asisten `amore-masterdata`. **Kamu** tentukan Region-nya, lalu disetujui ditambahkan ke `Sheet9` + ingat sinkron ke `database MD` (Master). |
| **Data Mentah (filter)** | `B1/C1` kosong (Form belum diisi / jawab "Tidak"), atau FILTER 0 baris, atau `A4` rusak | `B1/C1` kosong = normal kalau belum ganti periode. "0 baris" = cek apakah memang belum ada data bulan itu. `A4` bukan FILTER = `/maintain` auto-fix. |
| **Dashboard** | `Dashboard!B1` kosong/error | Kosong = `B1/C1` Data Mentah belum diisi (isi Form). Error = `/maintain`. |
| **Rekap Result All MD** | Kolom bulan berjalan bermasalah | **PASS "live…terisi…belum final, normal" = sehat, tidak usah apa-apa.** WARN "tidak memakai formula live (ketimpa statik)" → `/maintain` pasang ulang formula frontier (biar angka ikut update lagi). WARN "hasil masih kosong" → cek Dashboard sudah ada angka untuk periode ini. FAIL "kolom bulan belum ada" → pergantian tahun, `/maintain` → tambah kolom tahun. |
| **Trigger** | Trigger (submit/email/health-check) belum terpasang | Buka Apps Script, jalankan **`setupSemua`** (kalau Form belum ada) atau **`pasangTriggerHealthCheck`** (kalau Form sudah ada). Lihat bagian 8. |

> Prinsip gampang: **PASS/hijau → diam saja. WARN/FAIL → `/maintain` dulu.** Yang perlu keputusanmu
> (Region MD baru, tutup bulan, tambah kolom tahun) akan **ditanyakan** asisten sebelum dikerjakan.

---

## 6. Cara menjalankan asisten `/maintain` (langkah detail)

1. Buka **Claude Code** di browser: **https://claude.ai/code** (login dengan akun yang punya akses).
2. Pilih project/repo **`dashboard_AMORE`**.
3. Pada kolom chat, ketik:
   ```
   /maintain
   ```
   (bisa juga menyebut area tertentu, mis. `/maintain region`.)
4. Asisten akan **mendiagnosa dulu** (hanya membaca, tidak mengubah), lalu menampilkan temuan.
5. Asisten **otomatis memperbaiki error yang aman** (memasang ulang rumus yang seharusnya ada).
6. Untuk perbaikan **berisiko** (menyentuh data, menambah kode Main Dealer, tutup bulan, tambah kolom
   tahun), asisten akan **berhenti dan menanyakanmu** dulu. Baca penjelasannya, lalu jawab **setuju**
   atau **tidak**.
7. Setelah selesai, asisten memberi **ringkasan**: apa yang diperbaiki & apa yang masih perlu kamu putuskan.

> Kalau asisten menyarankan hal yang perlu dikerjakan di **Apps Script** (mis. pasang trigger), ia akan
> memberi langkahnya — bagian itu kamu lakukan di editor Apps Script (lihat bagian 8).

---

## 7. Daftar masalah umum & siapa yang menangani

| Gejala | Artinya | Ditangani |
|---|---|---|
| Kolom Region kosong, ada kode MD aneh | Kode Main Dealer baru belum terdaftar | `/maintain` → asisten `amore-masterdata`; kamu tentukan Region-nya |
| Angka dashboard hilang / `#REF!` | Rumus (IMPORTRANGE/ARRAYFORMULA/FILTER) rusak | `/maintain` → auto-fix (aman) |
| Email "arsip: kolom bulan tidak ditemukan" | Pergantian tahun, kolom belum ada | `/maintain` → asisten `amore-periode-rekap` (minta izin) |
| Tanggal 6 terlewat, periode belum pindah | Form belum diisi | Isi Form, atau `/maintain` untuk tutup bulan manual |
| Email "GAGAL memproses submit form" | Proses ganti periode error | `/maintain` untuk cek & betulkan |
| Angka bulan berjalan di Rekap berubah-ubah | **Normal** — bulan berjalan tampil live (belum final) | Tidak perlu tindakan |
| Angka bulan berjalan di Rekap tidak ikut update / terlihat beku padahal belum ditutup | Kolomnya ketimpa nilai statik | `/maintain` → `amore-periode-rekap`: pasang ulang formula frontier |

---

## 8. Hal yang harus dilakukan di Apps Script (sekali / jarang)

Beberapa hal **hanya bisa** dijalankan di dalam Google, bukan oleh asisten:

- **Memasang penjaga otomatis & trigger:** buka spreadsheet MD → **Extensions → Apps Script** →
  jalankan fungsi **`setupSemua`** (sekali, saat pertama) — ini membuat Form + semua trigger
  (submit, email pengingat, health-check tgl 8).
- **Kalau Form sudah pernah dibuat**, jangan jalankan `setupSemua` lagi (nanti Form-nya dobel) —
  cukup jalankan **`pasangTriggerHealthCheck`**.
- **Menguji pemeriksaan kapan saja:** jalankan fungsi **`jalankanHealthCheck`**.

---

## 9. Pantangan (biar tidak merusak)

- **Jangan mengetik manual** di kolom yang berisi rumus otomatis:
  - `Data Mentah All` → kolom **A** (IMPORTRANGE) dan **M, N, O, P** (rumus turunan).
  - `Data Mentah` → sel **A4** (FILTER). Isi hanya **B1** (bulan) & **C1** (tahun) — itu pun biasanya
    lewat Form.
- **Jangan jalankan `setupSemua` dua kali** (membuat Google Form baru & link berubah).
- **Jangan menghapus** sheet `Data Mentah All`, `Rekap Result All MD`, atau `Sheet9`.
- Kalau ada **kode Main Dealer baru**, pastikan ditambahkan di **`Sheet9`** *dan* di **`database MD`**
  pada spreadsheet **Master** (asisten mengingatkan ini).

---

## 10. Kalau mentok

- Jalankan `/maintain` dan ikuti — sebagian besar masalah selesai di sini.
- Kalau asisten bilang butuh keputusan bisnis (mis. Region sebuah MD baru), tanyakan ke pihak terkait.
- Kalau masih bingung, eskalasi ke pengelola sistem (pemilik repo).

---

## 11. Istilah singkat

- **PIC**: penanggung jawab.
- **Health-check**: pemeriksaan kesehatan otomatis (tiap tgl 8) → sheet `Health` + email.
- **Agent / subagent**: "asisten AI" yang mendiagnosa & memperbaiki lewat `/maintain`.
- **IMPORTRANGE**: rumus yang menarik data dari spreadsheet lain (AHM → MD).
- **Rekap**: sheet `Rekap Result All MD`, riwayat achievement per bulan. Bulan yang **sudah ditutup** =
  angka **beku (statik)**; bulan yang **sedang berjalan** = **LIVE** (ikut Dashboard, belum final).
- **Bulan berjalan / frontier**: kolom bulan yang sedang aktif di Rekap — tampil otomatis dari
  Dashboard, berubah sampai bulan ditutup, lalu dibekukan.
- **Periode**: bulan & tahun yang sedang ditampilkan dashboard (sel B1 & C1 di `Data Mentah`).
