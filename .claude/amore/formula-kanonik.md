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

### Model kolom bulan (PENTING)
- Bulan yang **sedang berjalan** = **KOSONG**. Tidak ada formula hidup.
- Saat bulan **ditutup** (form "Ya"), `arsipkanDashboardKeRekap()` menyalin % dari `Dashboard`
  ke kolom bulan itu sebagai **angka statik**, tepat sebelum `B1/C1` maju.
- Kolom growth = blank-safe (sel kosong TIDAK dihitung 0). Pola untuk 2026 (kolom N, baris r):
  ```
  =IF(OR(L{r}="",M{r}=""),"",M{r}-L{r})
  ```
  Untuk 2027 (kolom AA): `=IF(OR(Y{r}="",Z{r}=""),"",Z{r}-Y{r})`.

### Menambah kolom tahun baru (mis. 2028)
1. `appendDimension` kolom secukupnya (butuh 1 kolom growth ekstra tiap tahun: 12 bulan + 1 growth).
2. `copyPaste` **PASTE_FORMAT** dari blok 12-bulan+growth tahun sebelumnya ke kolom tahun baru
   (per section, baris judul header s/d baris data terakhir) → menyalin format %, warna, border.
3. Tulis header bulan sebagai **tanggal ISO** (`2028-01-01` … `2028-12-01`) — JANGAN string
   `"Jan-28"` (Sheets salah parse jadi tanggal 2026). Growth header = `Gr M vs M-1`.
4. Biarkan sel data kosong. Isi growth dgn pola blank-safe (seed baris pertama + PASTE_FORMULA ke bawah).
5. `arsipkanDashboardKeRekap()` membaca sampai kolom terakhir (`getLastColumn`), jadi kolom baru
   otomatis ketemu saat bulannya ditutup.

## Aturan jangan-disentuh
- Kolom `A` (IMPORTRANGE) & `M/N/O/P` (ARRAYFORMULA) di `Data Mentah All`, dan `Data Mentah!A4`
  (FILTER): JANGAN diisi manual — memicu `#REF!`.
- Kode MD baru → tambahkan baris di `Sheet9` (B:C) **dan** `database MD` di spreadsheet Master.
- Semua tiga spreadsheet ini **LIVE/produksi** — perubahan sel berisi data butuh konfirmasi user.
