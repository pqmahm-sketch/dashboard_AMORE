# Apps Script — Otomasi Import Data Dashboard AMORE

Kumpulan script untuk membuat alur import data lebih *seamless*: periode (bulan & tahun)
yang ditampilkan dashboard ditentukan lewat sebuah Google Form, dan ada email pengingat
bulanan untuk PIC.

Rancangan lengkap ada di `../docs/superpowers/specs/2026-12-09-import-data-amore-design.md`.

## Alur data

```
Form "Tinjau Ulang Video LCR"  --syncAppealLCR.gs (update in-place)-->  FMA & GKA
                                                      |  QUERY
                                                      v
                                        Master "Master Combine"
                                                      |  syncMasterToDataMentahAll.gs (UPSERT: append + update)
                                                      v
AHM 'Data Mentah All'  --IMPORTRANGE A:L-->  MD 'Data Mentah All'  (+ kolom turunan M/N/O/P)
                                                      |
                                   FILTER: Bulan Claim = B1  &  Tahun Claim = C1
                                                      v
                                             MD 'Data Mentah'  -->  Dashboard + dashboard web
                                                      ^
                                   Google Form (Ya/Tidak -> Bulan, Tahun) menulis B1 & C1
```

- **Kolom turunan** di `Data Mentah All` (sisi MD):
  - `M Region` — dari 3 huruf kode Main Dealer, lookup ke `Sheet9`, dirapikan jadi `Region 1/2/3`.
  - `N Bulan Claim` — angka bulan dari `No. Claim` (`.../MM/YYYY`); kalau No. Claim kosong, diambil dari `Timestamp`.
  - `O Tahun Claim` — 4 digit tahun dari `No. Claim`; fallback dari `Timestamp`.
  - `P No AHASS Fix` — No. AHASS (field ke-3 `No. Claim`) sebagai teks (0 di depan utuh); kalau No. Claim kosong, pakai kolom `L` asli. Kolom ini yang dipakai jadi kolom **No AHASS** di `Data Mentah`.

## Status

- **Struktur sheet di spreadsheet MD sudah dipasang** (sheet `Data Mentah All` + IMPORTRANGE +
  kolom turunan, dan rumus FILTER di `Data Mentah`). File `01_SetupSheetStruktur.gs` hanya
  cadangan/dokumentasi bila perlu membangun ulang.
- Yang **masih perlu kamu jalankan**: pembuatan Google Form, trigger submit, dan trigger email
  (wajib lewat Apps Script — tidak bisa via API biasa).

## Isi file

| File | Fungsi |
|---|---|
| `appsscript.json` | Manifest: zona waktu `Asia/Jakarta` + scope izin. |
| `00_Config.gs` | Semua konstanta (ID spreadsheet, nama sheet, sel B1/C1, email PIC, rentang tahun). |
| `01_SetupSheetStruktur.gs` | (cadangan) membangun ulang sheet `Data Mentah All` & filter `Data Mentah`. |
| `02_BuatForm.gs` | Membuat Google Form (Ya/Tidak → Bulan, Tahun). |
| `03_OnFormSubmit.gs` | Saat submit "Ya": **arsip dulu** (langkah 1) lalu tulis Bulan→B1, Tahun→C1 (langkah 2). "Tidak": tidak menulis. |
| `04_EmailPengingat.gs` | Email pengingat tiap tgl 6, 08:00 WIB + fungsi `setupSemua()`. |
| `05_ArsipRekap.gs` | `arsipkanDashboardKeRekap()`: bekukan achievement bulan berjalan dari `Dashboard` → `Rekap Result All MD` (per section & MD) sebagai angka statik. |
| `06_HealthCheck.gs` | **Guard otomatis.** `jalankanHealthCheck()` memeriksa IMPORTRANGE, kolom turunan, Region, FILTER, Dashboard, Rekap, & trigger → tulis sheet `Health` + email alert bila WARN/FAIL. Trigger bulanan tiap **tgl 8** via `pasangTriggerHealthCheck()`. |
| `for-AHM/syncMasterToDataMentahAll.gs` | **Berjalan di project _For AHM_, bukan MD.** `syncMasterCombineToDataMentahAll()`: sinkron `Master Combine` → AHM `Data Mentah All` secara **UPSERT** (append baris baru + **update** baris lama yang nilai prosesnya berubah, mis. karena hasil banding LCR). Trigger tiap 5 menit via `createSyncMasterTrigger()`. |

> **Catatan hulu (sisi For AHM):** `Data Mentah All` di AHM diisi dari `Master Combine` (hasil query
> sheet **FMA** & **GKA**), yang nilainya di-update oleh `syncAppealLCR.gs` (repo `appscript`) saat ada
> banding. Karena banding menimpa baris lama **tanpa mengubah Timestamp/No. Rangka**, sinkron ke AHM
> harus **UPSERT** — kalau hanya *append*, revisi banding tidak pernah turun ke dashboard. File
> `for-AHM/syncMasterToDataMentahAll.gs` ini ditempel di project Apps Script spreadsheet **For AHM**
> (bukan MD).

## Cara pasang (sekali)

1. Buka spreadsheet **MD** → menu **Extensions → Apps Script**.
2. Salin semua file `.gs` di folder ini ke dalam project (dan samakan isi `appsscript.json`
   lewat Project Settings → centang "Show appsscript.json", atau biarkan zona waktu = Jakarta).
3. Simpan. Jalankan fungsi **`setupSemua`** (ada di `04_EmailPengingat.gs`).
   - Saat pertama kali akan diminta **Authorize** — izinkan (akses Spreadsheet, Forms, kirim email).
   - Fungsi ini: membuat Form, memasang trigger submit, trigger email, **dan trigger health-check (tgl 8)**.
4. Lihat **Executions / Logs** untuk mengambil **URL Form** (atau jalankan `getUrlForm`).
   Bagikan URL itu ke PIC.

> Kalau mau jalan bertahap: `buatFormPengecekan` → `pasangTriggerFormSubmit` → `pasangTriggerEmailPengingat` → `pasangTriggerHealthCheck`.

## Guard otomatis & pemeliharaan (agentic)

Dua lapis menjaga data tetap sehat:

1. **Guard Apps Script (di dalam Google):** `06_HealthCheck.gs` jalan tiap **tgl 8** — menulis status
   ke sheet `Health` dan mengirim **email alert** ke PIC bila ada WARN/FAIL. Plus, `onFormSubmitHandler`
   & arsip kini dibungkus `try/catch` yang mengirim email bila proses ganti-periode gagal.
   Uji manual kapan saja: jalankan `jalankanHealthCheck`.
2. **Agent Claude (di repo, folder `.claude/`):** perintah **`/maintain`** menjalankan diagnosa →
   auto-fix error aman (pasang ulang formula kanonik) → minta konfirmasi untuk perbaikan berisiko.
   Subagent: `amore-diagnosa` (read-only), `amore-perbaikan`, `amore-masterdata`, `amore-periode-rekap`,
   `amore-appsscript`. Sumber kebenaran formula: `.claude/amore/formula-kanonik.md`.
   Alur biasa: email alert tgl 8 masuk → buka sesi → ketik `/maintain` → ikuti.

## Uji cepat

- **Form "Tidak"** → submit → `Data Mentah!B1/C1` tidak berubah.
- **Form "Ya", Bulan=10, Tahun=2025** → submit → `B1=10`, `C1=2025`, `Data Mentah` & Dashboard berganti ke Okt 2025.
- **Email**: jalankan `kirimEmailPengingat` manual sekali → cek inbox PIC.
- **Health check**: jalankan `jalankanHealthCheck` manual → cek sheet `Health` muncul & terisi status; bila ada WARN/FAIL, cek email alert masuk.

## Catatan

- IMPORTRANGE dari AHM ke MD sudah terotorisasi (spreadsheet MD memang sudah pernah
  meng-import dari AHM), jadi tidak perlu klik "Allow access" lagi.
- Jangan mengetik manual di dalam kolom A (IMPORTRANGE) dan kolom M/N/O (ARRAYFORMULA)
  pada `Data Mentah All`, maupun di `Data Mentah!A4` (FILTER) — bisa memicu `#REF!`.
- Kalau ada **Main Dealer / kode baru**, tambahkan barisnya di `Sheet9` (dan `database MD`
  di spreadsheet Master) supaya kolom Region ikut terisi.
- Timer trigger Apps Script berjalan dalam rentang ±1 jam dari jam yang diset (08:00–09:00).
- Di `Rekap Result All MD`, **bulan yang sedang berjalan tampil LIVE** (formula "frontier"
  mengikuti `Dashboard` secara real-time) — angkanya **belum final** dan wajar bila masih berubah.
  Saat bulan itu **ditutup** lewat form, nilainya **dibekukan** jadi angka statik (disalin dari
  `Dashboard`) tepat sebelum periode maju, lalu kolom bulan berikutnya menyala sendiri. Kolom bulan
  sudah disiapkan s/d **Dec-27** (semua memakai formula frontier; bulan masa depan tampil kosong
  sampai tiba waktunya). Untuk tahun berikutnya, tambahkan 12 kolom bulan + 1 kolom growth per
  section lalu isi formula frontier (lihat `.claude/amore/formula-kanonik.md`).
