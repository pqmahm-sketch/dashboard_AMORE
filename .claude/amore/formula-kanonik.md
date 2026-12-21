# Formula Kanonik AMORE — Sumber Kebenaran

> Dokumen ini adalah **satu-satunya sumber kebenaran** untuk struktur & formula sistem
> Dashboard AMORE. Agent pemeliharaan **wajib** memasang ulang formula **persis** seperti di
> sini (jangan mengarang). Kalau realita berbeda dari dokumen ini karena perubahan yang
> disengaja, perbarui dokumen ini dulu lewat proses biasa (brainstorming + persetujuan user),
> baru ubah sheet.

## Spreadsheet & sheet

| | ID | Keterangan |
|---|---|---|
| MD (utama) | `1uU3mG1tu-d9aW1Z-eL-ocOQHhMzg2xPWAN4DvSYmo1o` | Tempat semua sheet di bawah berada |
| AHM (sumber) | `1JzPicTYV2iBnVpS-Lal1ZZ4IfaJARj9_fb6nIlEm42I` | Sumber `Data Mentah All` (IMPORTRANGE) |

Sheet di MD (nama persis, perhatikan spasi): `Data Mentah All`, `Data Mentah`, `Dashboard`,
`Rekap Result All MD`, `Sheet9` (lookup Kode MD→Region), `Health` (dibuat oleh health-check).

`Rekap Result All MD` sheetId = **131252896**.

## Alur data

```
AHM 'Data Mentah All' --IMPORTRANGE A:L--> MD 'Data Mentah All' (+ turunan M/N/O/P)
                                                   | FILTER: Bulan=B1 & Tahun=C1
                                                   v
                                          MD 'Data Mentah' --> Dashboard --> web (data-loader.js)
                                                   ^  Google Form (Ya/Tidak->Bulan,Tahun) tulis B1/C1
                          saat ganti periode: Dashboard --arsip statik--> 'Rekap Result All MD'
```

## Formula kanonik — `Data Mentah All` (sisi MD)

- `A1` (mirror hidup, JANGAN ketik manual di kolom A):
  ```
  =IMPORTRANGE("1JzPicTYV2iBnVpS-Lal1ZZ4IfaJARj9_fb6nIlEm42I","Data Mentah All!A1:L")
  ```
- `M1:P1` header: `Region` | `Bulan Claim` | `Tahun Claim` | `No AHASS Fix`
- `M2` (Region, "Region x"):
  ```
  =ARRAYFORMULA(IF($A$2:$A="","",IFNA(PROPER(VLOOKUP(LEFT($B$2:$B,3),Sheet9!$B$4:$C$32,2,0)),"")))
  ```
- `N2` (Bulan Claim dari No.Claim `.../MM/YYYY`, fallback Timestamp):
  ```
  =ARRAYFORMULA(IF($A$2:$A="","",IFERROR(VALUE(REGEXEXTRACT($K$2:$K,"/(\d{1,2})/\d{4}$")),IFERROR(MONTH($A$2:$A),IFERROR(MONTH(DATEVALUE($A$2:$A)),"")))))
  ```
- `O2` (Tahun Claim, 4 digit akhir No.Claim, fallback Timestamp):
  ```
  =ARRAYFORMULA(IF($A$2:$A="","",IFERROR(VALUE(REGEXEXTRACT($K$2:$K,"(\d{4})$")),IFERROR(YEAR($A$2:$A),IFERROR(YEAR(DATEVALUE($A$2:$A)),"")))))
  ```
- `P2` (No AHASS Fix, field ke-3 No.Claim sbg teks; fallback kolom L):
  ```
  =ARRAYFORMULA(IF($A$2:$A="","",IFERROR(REGEXEXTRACT($K$2:$K,"^[^/]*/[^/]*/([^/]+)/"),$L$2:$L)))
  ```

Contoh parse `BU/J10/05165/08177/07/2025`: No.AHASS=`05165`, Bulan=`7`, Tahun=`2025`,
kode MD=`J10` → Region via Sheet9.

## Formula kanonik — `Data Mentah`

- `A1` = `Bulan / Tahun :` · `B1` = bulan (angka 1–12) · `C1` = tahun. **B2 "Last Update" jangan diutak-atik.**
- `A3:M3` header statik 13 kolom: `Timestamp, Main Dealer, No. Rangka, Proses Aplikasi Flintkote,
  Proses Setting Regulator, Proses Timer, Marking garis pada selang, Proses Marking Frame Body,
  Catatan Tambahan, Status AHASS ` (ADA spasi di akhir), `No Claim, No AHASS, Region`.
- `A4` (FILTER; No AHASS dari P, Region dari M — JANGAN ketik manual di A4):
  ```
  =IF(OR($B$1="",$C$1=""),,IFERROR(FILTER({'Data Mentah All'!$A$2:$K,'Data Mentah All'!$P$2:$P,'Data Mentah All'!$M$2:$M},('Data Mentah All'!$N$2:$N=$B$1)*('Data Mentah All'!$O$2:$O=$C$1)),))
  ```

## Formula kanonik — `Dashboard`

- `B1` (tampilan periode):
  ```
  =IF(OR('Data Mentah'!B1="",'Data Mentah'!C1=""),"",DATE('Data Mentah'!C1,'Data Mentah'!B1,1))
  ```
- Angka achievement per MD ada di kolom: **E** (Overall), **H** (Flinkote), **K** (Regulator),
  **N** (Timer), **Q** (Marking Selang), **T** (Marking FB). Baris MD/Region/Nasional mulai `A5`.

## Struktur `Rekap Result All MD`

6 section bertumpuk. Tiap section: baris judul, baris header `MD`, lalu 33 baris data
(29 MD + Region 1/2/3 + Nasional).

| Section | Judul (baris) | Header `MD` (baris) | Data (baris) | Kolom % di Dashboard |
|---|---|---|---|---|
| OVERALL PROCESS | 2 | 3 | 4–36 | E |
| FLINKOTE | 38 | 39 | 40–72 | H |
| REGULATOR | 74 | 75 | 76–108 | K |
| TIMER | 110 | 111 | 112–144 | N |
| MARKING SELANG | 146 | 147 | 148–180 | Q |
| MARKING FB | 182 | 183 | 184–216 | T |

Kolom bulan (header di baris `MD` tiap section), nilai = **persen statik**:

| Tahun | Kolom bulan | Growth "Gr M vs M-1" |
|---|---|---|
| 2026 | `B`..`M` (Jan-26..Dec-26) | `N` |
| 2027 | `O`..`Z` (Jan-27..Dec-27) | `AA` |

Header kolom bulan = nilai **tanggal** (tgl 1 bln ybs.) dgn format `mmm-yy` → tampil `Jan-27` dst.

### Model kolom bulan (PENTING) — LIVE "frontier"
- Bulan yang **sedang berjalan** (dan semua bulan **masa depan**) memakai **formula frontier hidup**
  yang mengikuti `Dashboard` secara real-time. Nilainya **provisional / belum final** — wajar bila
  masih berubah sampai bulan ditutup.
- Saat bulan **ditutup** (form "Ya"), `arsipkanDashboardKeRekap()` **menimpa** kolom bulan itu dgn
  **angka statik** dari `Dashboard`, tepat sebelum `B1/C1` maju → nilai akhir **dibekukan**. Setelah
  itu kolom bulan **berikutnya** otomatis menyala (header-nya mulai cocok dgn `Dashboard!$B$1`).
- Bulan **lampau yang sudah ditutup** = **angka statik** (hasil arsip). Jangan ditimpa formula.

**Formula frontier (per sel bulan, baris data `r`):**
```
=IF(<kolomBulan>$<barisHeaderSection>=Dashboard!$B$1, Dashboard!$<kolDash><barisDash>, "")
```
- Header bulan (`M$3`, `M$39`, … / `O$3` dst.) → baris header section **absolut**.
- `Dashboard!$B$1` = periode aktif, nilai **DATE** (tampil "Dec 2026"); header Rekap juga DATE →
  perbandingan DATE=DATE valid. Kalau tidak cocok, formula mengembalikan `""` (kosong).
- `Dashboard!$<kolDash><barisDash>` = kolom Dashboard **absolut** per section, baris **relatif**.
  Baris data pertama tiap section → `Dashboard` baris **5**, turun 1-1 sampai baris **37** (Nasional).

| Section | Baris data Rekap | Kolom Dashboard | Seed sel pertama (kolom Des-26 `M`) |
|---|---|---|---|
| Overall | 4–36 | E | `=IF(M$3=Dashboard!$B$1,Dashboard!$E5,"")` |
| Flinkote | 40–72 | H | `=IF(M$39=Dashboard!$B$1,Dashboard!$H5,"")` |
| Regulator | 76–108 | K | `=IF(M$75=Dashboard!$B$1,Dashboard!$K5,"")` |
| Timer | 112–144 | N | `=IF(M$111=Dashboard!$B$1,Dashboard!$N5,"")` |
| Marking Selang | 148–180 | Q | `=IF(M$147=Dashboard!$B$1,Dashboard!$Q5,"")` |
| Marking FB | 184–216 | T | `=IF(M$183=Dashboard!$B$1,Dashboard!$T5,"")` |

**Pasang ulang (maintenance):** tulis seed di sel bulan-pertama tiap section, lalu `copyPaste`
**PASTE_FORMULA** (a) turun sepanjang kolom bulan itu, dan (b) dari seed ke blok seluruh kolom tahun
(mis. `O:Z` untuk 2027). Referensi header & baris Dashboard menyesuaikan otomatis (kolom Dashboard
tetap karena absolut); PASTE_FORMULA tidak mengubah format %. Urutan nama baris Rekap == Dashboard
`A5:A37` (sudah diverifikasi) sehingga pemetaan berbasis posisi aman.

- Kolom growth = blank-safe (sel kosong TIDAK dihitung 0). Pola untuk 2026 (kolom N, baris r):
  ```
  =IF(OR(L{r}="",M{r}=""),"",M{r}-L{r})
  ```
  Untuk 2027 (kolom AA): `=IF(OR(Y{r}="",Z{r}=""),"",Z{r}-Y{r})`.
  Growth ikut live: begitu bulan berjalan punya angka, growth-nya terhitung otomatis.

### Menambah kolom tahun baru (mis. 2028)
1. `appendDimension` kolom secukupnya (butuh 1 kolom growth ekstra tiap tahun: 12 bulan + 1 growth).
2. `copyPaste` **PASTE_FORMAT** dari blok 12-bulan+growth tahun sebelumnya ke kolom tahun baru
   (per section, baris judul header s/d baris data terakhir) → menyalin format %, warna, border.
3. Tulis header bulan sebagai **tanggal ISO** (`2028-01-01` … `2028-12-01`) — JANGAN string
   `"Jan-28"` (Sheets salah parse jadi tanggal 2026). Growth header = `Gr M vs M-1`.
4. Isi tiap sel bulan dgn **formula frontier** (lihat tabel seed di atas; seed sel bulan-pertama
   tahun baru lalu `copyPaste` PASTE_FORMULA ke seluruh blok 12-kolom). Bulan masa depan otomatis
   tampil kosong sampai jadi bulan berjalan (header belum cocok `Dashboard!$B$1`). Isi growth dgn
   pola blank-safe (seed baris pertama + PASTE_FORMULA ke bawah).
5. `arsipkanDashboardKeRekap()` membaca sampai kolom terakhir (`getLastColumn`), jadi kolom baru
   otomatis ketemu & dibekukan jadi statik saat bulannya ditutup.

## Aturan jangan-disentuh
- Kolom `A` (IMPORTRANGE) & `M/N/O/P` (ARRAYFORMULA) di `Data Mentah All`, dan `Data Mentah!A4`
  (FILTER): JANGAN diisi manual — memicu `#REF!`.
- Kode MD baru → tambahkan baris di `Sheet9` (B:C) **dan** `database MD` di spreadsheet Master.
- Semua tiga spreadsheet ini **LIVE/produksi** — perubahan sel berisi data butuh konfirmasi user.
