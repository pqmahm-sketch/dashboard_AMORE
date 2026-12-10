# Rancangan: Perbaikan Alur Import Data Dashboard AMORE

Tanggal: 2026-12-09
Branch: `claude/fungsi-baru-dashboard-amore`

## Maksud & alasan (why)

Proses pengecekan AMORE ganti bulan tiap periode. Saat ini data mentah tersebar
di beberapa spreadsheet dan pergantian periode dilakukan manual. Tujuannya:
PIC cukup mengisi satu Google Form untuk menentukan periode (bulan + tahun),
dan sheet `Data Mentah` di spreadsheet **MD** otomatis terfilter ke periode itu,
sehingga Dashboard (dan dashboard web) ikut menyesuaikan tanpa utak-atik rumus.

## Spreadsheet & sheet terkait

- **Master** `1xVkuqRoLhsP4BpfifurvV4zxeIDXIHCsZ3wdSmxDuig`
  - `Master Combine` (sumber asli, No. Claim ada di kolom C)
  - `database MD` (Kode MD → nama MD → Region)
- **AHM** `1JzPicTYV2iBnVpS-Lal1ZZ4IfaJARj9_fb6nIlEm42I`
  - `Data Mentah All` (sheetId 1649983721, ~31.683 baris, nilai statik) ← dipindah
- **MD** `1uU3mG1tu-d9aW1Z-eL-ocOQHhMzg2xPWAN4DvSYmo1o`
  - `Data Mentah` (dibaca Dashboard & dashboard web, lewat COUNTIF/COUNTIFS atas isinya)
  - `Dashboard`, `Sheet9` (tabel Kode MD → Region, uppercase "REGION 1/2/3")

## Temuan yang menentukan desain

1. Di `Data Mentah All`: kolom **Main Dealer, Status AHASS, No Claim, No AHASS sudah ada**.
   Yang **belum ada: Bulan Claim, Tahun Claim, Region** → 3 kolom ini dibuat.
2. `No. Claim` kosong pada batch paling lama (Jan 2025), terisi pada baris setelahnya.
   Format: `BU/J10/07564/08887/07/2025` → [1]=kode MD, [2]=No AHASS, [kedua-dari-akhir]=bulan, [akhir]=tahun.
3. Dashboard MD menghitung langsung dari isi `Data Mentah` (`COUNTIF('Data Mentah'!B:B,...)`),
   tanpa filter bulan di rumus. Maka **filter periode harus terjadi di level `Data Mentah`**.
   Rumus Dashboard tidak perlu diubah.
4. Dashboard web (repo ini) membaca tab `Data Mentah` kolom A:M dengan urutan tetap.
   Urutan & jumlah kolom output `Data Mentah` wajib dipertahankan.

## Goals

- Pindahkan `Data Mentah All` ke spreadsheet MD (sekali).
- Tambah kolom Bulan Claim, Tahun Claim, Region di `Data Mentah All` (ARRAYFORMULA hidup).
- `Data Mentah` (MD) = hasil filter `Data Mentah All` di mana Bulan Claim = `B1` dan Tahun Claim = `C1`.
- Google Form penentu periode + penulisan otomatis ke B1/C1.
- Email pengingat tiap tanggal 6, 08:00 WIB.
- Semua logika dalam beberapa file Apps Script, di-push ke repo.

## Non-goals

- Tidak membangun sinkronisasi otomatis Master Combine → Data Mentah All (pemindahan sekali saja).
- Tidak mengubah rumus perhitungan Dashboard atau logika dashboard web.
- Tidak menghapus `Data Mentah All` di AHM (user hapus manual setelah verifikasi).

## Anti-goals (bikin gagal walau "jalan")

- Dashboard web rusak karena urutan/nama kolom `Data Mentah` berubah.
- `Data Mentah!B2` "Last Update" rusak.
- Form menulis periode saat jawaban "Tidak".

## Pendekatan yang dipertimbangkan

- **A. Kolom turunan**
  - A1 (DIPILIH): ARRAYFORMULA hidup di `Data Mentah All` — ikut baris baru, tak perlu rerun.
  - A2: nilai statik via script — harus rerun untuk data baru. Ditolak: menambah kerja manual.
- **B. Filter di `Data Mentah`**
  - B1 (DIPILIH): satu `QUERY` lokal atas `Data Mentah All` (satu spreadsheet, tanpa IMPORTRANGE) —
    live, sederhana, robust. Dipilih.
  - B2: script menyalin baris terfilter — tidak live, lebih ribet. Ditolak.
- **C. Form → sheet**: dibuat & di-handle Apps Script (`onFormSubmit`) — satu-satunya cara (tak ada API Form lain). 
- **D. Eksekusi**: struktur sheet dikerjakan via tool Sheets (terverifikasi); Form/email sebagai Apps Script
  (wajib, tak bisa via tool). Semua script tetap ditulis & di-push ke repo.

## Keputusan rinci

### 1. Pindah `Data Mentah All` (AHM → MD) — sekali, via tool
- `copyTo` dari AHM ke MD; sheet hasil di-rename menjadi `Data Mentah All`.
- Verifikasi jumlah baris & sampel. Sheet asli di AHM **dibiarkan** (user hapus manual).

### 2. Tiga kolom turunan di `Data Mentah All` (MD) — ARRAYFORMULA
Ditaruh di kolom kosong setelah data (P, Q, R), header di baris 1:
- `P1`="Bulan Claim", `Q1`="Tahun Claim", `R1`="Region".
- `P2` (Bulan Claim):
  `=ARRAYFORMULA(IF(A2:A="","",IFERROR(VALUE(REGEXEXTRACT(K2:K,"/(\d{1,2})/\d{4}$")),IFERROR(MONTH(A2:A),MONTH(DATEVALUE(A2:A))))))`
- `Q2` (Tahun Claim):
  `=ARRAYFORMULA(IF(A2:A="","",IFERROR(VALUE(REGEXEXTRACT(K2:K,"(\d{4})$")),IFERROR(YEAR(A2:A),YEAR(DATEVALUE(A2:A))))))`
- `R2` (Region):
  `=ARRAYFORMULA(IF(A2:A="","",IFNA(VLOOKUP(LEFT(B2:B,3),Sheet9!$B$4:$C$32,2,0),"")))`
- Catatan: Region dari kode Main Dealer (LEFT(B,3)) via `Sheet9` (lokal, cepat). `Sheet9` mirror
  dari Master `database MD`; jika ada MD baru, update `Sheet9`. Format "REGION x" (uppercase) agar
  konsisten dgn data & dashboard yang ada.
- Baris No. Claim kosong → Bulan/Tahun jatuh ke Timestamp; Region tetap dari kode Main Dealer.

### 3. `Data Mentah` (MD) — tata letak & filter
- `A1`="Bulan / Tahun :", `B1`=<bulan, angka, diisi Form>, `C1`=<tahun, angka, diisi Form>.
- `A2`="Last Update :", `B2`= (tetap) `=ARRAYFORMULA(MAX(IFERROR(VALUE(A4:A))))`.
- Baris 3 = header statik 13 kolom (sama persis dgn sekarang):
  `Timestamp | Main Dealer | No. Rangka | Proses Aplikasi Flintkote | Proses Setting Regulator |
   Proses Timer | Marking garis pada selang | Proses Marking Frame Body | Catatan Tambahan |
   Status AHASS  | No Claim | No AHASS | Region`
- `A4` = filter (header=0):
  `=IF(OR($B$1="",$C$1=""),,QUERY('Data Mentah All'!$A$2:$R, "select A,B,C,D,E,F,G,H,I,J,K,L,R where P="&$B$1&" and Q="&$C$1&"", 0))`
- Hapus `IMPORTRANGE` lama (A3) dan VLOOKUP Region lama (M4:M) — digantikan QUERY.

### 4. `Dashboard` (MD) — perubahan minimal (opsional, display)
- `Dashboard!B2` (Last Update) = `='Data Mentah'!B2` → tetap jalan.
- `Dashboard!B1` (label "Periode Data"): set `=IF(OR('Data Mentah'!B1="",'Data Mentah'!C1=""),"",DATE('Data Mentah'!C1,'Data Mentah'!B1,1))`
  agar tampilan periode ikut Form. (Display saja; tidak ada rumus lain yang bergantung padanya.)

### 5. Google Form (Apps Script)
- Form bertuan di spreadsheet MD (dibuat via script, di-link ke MD).
- Pertanyaan:
  1. "Apakah sudah waktunya ganti bulan pengecekan?" — pilihan **Ya / Tidak** (multiple choice, wajib).
     - "Tidak" → langsung ke halaman akhir (submit), B1/C1 tidak diubah.
     - "Ya" → lanjut ke section berikutnya (navigasi berbasis pilihan).
  2. Section "Periode Baru":
     - "Bulan (angka 1–12)" — dropdown 1..12 (wajib).
     - "Tahun" — dropdown tahun s/d 2030 (mis. 2024..2030) (wajib).
- Mekanisme: trigger `onFormSubmit` membaca respons terakhir; jika Q1="Ya", tulis bulan→`Data Mentah!B1`,
  tahun→`Data Mentah!C1`. Jika "Tidak", tidak menulis apa-apa.

### 6. Email pengingat (Apps Script)
- Trigger time-based: tiap **tanggal 6, jam 08:00 WIB** (zona `Asia/Jakarta`).
- Kirim ke `dewangga.wicaksono@astra-honda.com`: isi = ajakan singkat + link Form (published URL).

## Pembagian file Apps Script (di `apps-script/`)

| File | Isi |
|---|---|
| `00_PindahDataMentahAll.gs` | (dokumentasi/cadangan) copy DMA AHM→MD + verifikasi. Struktur dieksekusi via tool. |
| `01_SetupKolomTurunan.gs` | tulis header + ARRAYFORMULA P/Q/R di Data Mentah All. |
| `02_SetupFilterDataMentah.gs` | tulis label B1/C1, header baris 3, dan QUERY filter di A4; set Dashboard!B1. |
| `03_BuatFormPengecekan.gs` | buat Google Form (Ya/Tidak + section bulan/tahun) & link ke MD. |
| `04_OnFormSubmit.gs` | handler onFormSubmit (tulis B1/C1 bila "Ya") + installer trigger. |
| `05_EmailPengingat.gs` | kirim email + installer trigger harian→cek tanggal 6, 08:00 WIB. |
| `README.md` | urutan pasang & cara menjalankan. |

Konstanta ID spreadsheet MD & sheet dipusatkan (mis. file `00`/`Config`) agar mudah diatur.

## Yang diserahkan ke pembangun (builder)

- Teks ajakan email final (draf disiapkan, user bisa revisi).
- Rentang tahun dropdown (diusulkan 2024–2030).
- Nama/label kolom A1 (diusulkan "Bulan / Tahun :").

## Catatan implementasi (final — menggantikan rincian di atas bila berbeda)

Setelah konfirmasi tambahan, `Data Mentah All` di AHM ternyata masih aktif terisi tiap hari,
sehingga disepakati **mirror hidup (IMPORTRANGE)**, bukan salinan statik.

- **MD `Data Mentah All`** (sheet baru): `A1 = IMPORTRANGE(AHM, "Data Mentah All!A1:L")`.
  Kolom turunan (ARRAYFORMULA): `M=Region` (dirapikan `PROPER` → "Region x"), `N=Bulan Claim`,
  `O=Tahun Claim`, `P=No AHASS Fix` (No. AHASS dari No. Claim sebagai teks; fallback ke kolom L asli).
- **MD `Data Mentah`**: `A1`="Bulan / Tahun :", `B1`=Bulan, `C1`=Tahun (diisi Form), `B2` Last Update tetap.
  Baris 3 header statik 13 kolom. `A4` memakai **FILTER** atas array rakitan (No AHASS diambil dari P,
  Region dari M), lebih tahan tipe angka daripada QUERY:
  `=IF(OR($B$1="",$C$1=""),,IFERROR(FILTER({'Data Mentah All'!$A$2:$K,'Data Mentah All'!$P$2:$P,'Data Mentah All'!$M$2:$M},('Data Mentah All'!$N$2:$N=$B$1)*('Data Mentah All'!$O$2:$O=$C$1)),))`
- **Struktur sheet dikerjakan via tool & terverifikasi** (Nov 2026 tampil benar, Dashboard terisi).
- **File Apps Script** final di `apps-script/`: `00_Config`, `01_SetupSheetStruktur` (cadangan),
  `02_BuatForm`, `03_OnFormSubmit`, `04_EmailPengingat`, `05_ArsipRekap`, `appsscript.json`, `README.md`.
  Form & trigger dipasang user dengan menjalankan `setupSemua()`.

### Arsip achievement ke `Rekap Result All MD` (saat ganti periode)

Setiap kali periode (`B1`/`C1`) diganti lewat Form, achievement bulan yang **sedang berjalan**
harus dibekukan ke sheet `Rekap Result All MD` supaya tidak hilang saat `Data Mentah` berganti
bulan. Angka tidak dihitung ulang — cukup **disalin dari sheet `Dashboard`**.

Urutan di `03_OnFormSubmit.gs` saat jawaban "Ya":
1. `arsipkanDashboardKeRekap()` (`05_ArsipRekap.gs`) — baca periode berjalan dari `B1`/`C1`,
   bentuk label kolom (mis. `Nov-26`), lalu untuk tiap section (OVERALL PROCESS, FLINKOTE,
   REGULATOR, TIMER, MARKING SELANG, MARKING FB) salin % dari `Dashboard` (kolom E/H/K/N/Q/T)
   ke kolom bulan yang cocok di Rekap sebagai **angka statik** (nama MD/section sudah sama).
2. Baru tulis `B1`=Bulan, `C1`=Tahun yang baru.

Mekanisme kolom di Rekap (revisi final — LIVE "frontier"): bulan yang **sedang berjalan**
(dan semua bulan **masa depan**) memakai **formula frontier hidup**
`=IF(<headerBulan>=Dashboard!$B$1, Dashboard!$<kolDash><baris>, "")` sehingga menampilkan angka
`Dashboard` **real-time** — provisional, **belum final**. Saat bulan **ditutup** lewat form,
`arsipkanDashboardKeRekap()` **menimpa** kolom itu dengan **angka statik** dari `Dashboard`, tepat
sebelum periode maju → nilai akhir **dibekukan**; lalu kolom bulan berikutnya menyala sendiri
(header-nya mulai cocok `Dashboard!$B$1`). Bulan lampau yang sudah ditutup = statik (jangan ditimpa
formula). Kolom `Gr M vs M-1` memakai `=IF(OR(Nov="",Des=""),"",Des-Nov)` (sel kosong tidak dihitung
0) sehingga growth ikut live begitu bulan berjalan punya angka. Peta kolom Dashboard per section &
seed formula lengkap ada di `.claude/amore/formula-kanonik.md`.
`arsipkanDashboardKeRekap()` membaca Rekap sampai kolom terakhir (`getLastColumn`), jadi kolom
bulan tahun baru otomatis ketemu & dibekukan saat ditutup.

> **Catatan perubahan keputusan:** sempat direvisi ke model "bulan berjalan dikosongkan", lalu
> **dikembalikan** ke model LIVE ini atas permintaan user (10-Des-2026): bulan berjalan harus tetap
> di-update, hanya saja belum final.

Kolom tahun: Rekap sudah disiapkan s/d **Dec-27** (12 kolom bulan 2027 + growth, semua memakai
formula frontier; bulan masa depan tampil kosong sampai tiba waktunya). Saat masuk tahun berikutnya,
tambahkan 12 kolom bulan (Jan-28 …) + 1 kolom growth di tiap section lalu isi formula frontier.

Catatan eksekusi: pengecekan **November 2026 sudah selesai** tetapi tgl 6 sudah lewat, jadi arsip
Nov-26 + maju ke Des-26 **dikerjakan manual via tool** dan terverifikasi (Nov beku 95.5%).
**Desember = bulan berjalan → kolom M + seluruh 2027 (O:Z) kini formula frontier LIVE** (terverifikasi
10-Des-2026: mis. Region 2 ikut update 94.0% → 93.6%). `Dashboard!B1` = "Dec 2026".

## Verifikasi (definisi selesai)

- `Data Mentah All` di MD punya Bulan/Tahun/Region terisi benar (cek sampel baris No.Claim ada & kosong).
- Set B1=11, C1=2026 → `Data Mentah` hanya menampilkan baris Nov 2026; Dashboard angka masuk akal; dashboard web tetap render.
- Submit Form "Tidak" → B1/C1 tak berubah. Submit "Ya" bulan=1 tahun=2025 → B1=1, C1=2025, Data Mentah berganti.
- Trigger email terpasang; uji kirim manual sekali ke alamat PIC.
