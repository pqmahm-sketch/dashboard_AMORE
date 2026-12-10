/**
 * 01_SetupSheetStruktur.gs
 * ------------------------------------------------------------------
 * CADANGAN / REPRODUCIBLE.
 * Struktur sheet di spreadsheet MD SUDAH dipasang (lewat tool) saat setup awal.
 * File ini hanya untuk membangun ulang bila sewaktu-waktu perlu, atau sebagai
 * dokumentasi persis rumus yang dipakai.
 *
 * Jalankan `setupSemuaSheet()` untuk memasang ulang dua sheet sekaligus.
 * ------------------------------------------------------------------
 *
 * Alur data:
 *   AHM 'Data Mentah All'  --IMPORTRANGE-->  MD 'Data Mentah All' (+ kolom turunan)
 *                                                     |
 *                                        FILTER by Bulan Claim = B1 & Tahun Claim = C1
 *                                                     v
 *                                            MD 'Data Mentah'  --> Dashboard
 */

function setupSemuaSheet() {
  setupSheetDataMentahAll();
  setupSheetDataMentahFilter();
}

/**
 * Sheet 'Data Mentah All' di MD:
 *  - A1 : IMPORTRANGE A:L dari AHM (mirror hidup, data baru otomatis ikut)
 *  - M  : Region        (dari kode Main Dealer lewat Sheet9, format "Region x")
 *  - N  : Bulan Claim   (dari No. Claim; fallback ke bulan Timestamp)
 *  - O  : Tahun Claim   (dari No. Claim; fallback ke tahun Timestamp)
 *  - P  : No AHASS Fix  (No. AHASS dari No. Claim; fallback ke kolom L asli)
 */
function setupSheetDataMentahAll() {
  var ss = _md();
  var sh = ss.getSheetByName(SHEET_DATA_MENTAH_ALL) || ss.insertSheet(SHEET_DATA_MENTAH_ALL);

  // pastikan cukup tinggi untuk seluruh histori
  if (sh.getMaxRows() < 32000) sh.insertRowsAfter(sh.getMaxRows(), 32000 - sh.getMaxRows());

  sh.getRange('A1').setFormula(
    '=IMPORTRANGE("' + SPREADSHEET_AHM_ID + '","' + SHEET_DATA_MENTAH_ALL + '!A1:L")'
  );

  sh.getRange('M1:P1').setValues([['Region', 'Bulan Claim', 'Tahun Claim', 'No AHASS Fix']]);

  // Region: kode 3 huruf di depan Main Dealer -> VLOOKUP ke Sheet9, dirapikan jadi "Region x"
  sh.getRange('M2').setFormula(
    '=ARRAYFORMULA(IF($A$2:$A="","",IFNA(PROPER(VLOOKUP(LEFT($B$2:$B,3),' +
    SHEET_REGION_LOOKUP + '!$B$4:$C$32,2,0)),"")))'
  );

  // Bulan Claim: angka bulan dari No. Claim (.../MM/YYYY). Kosong -> dari Timestamp.
  sh.getRange('N2').setFormula(
    '=ARRAYFORMULA(IF($A$2:$A="","",IFERROR(VALUE(REGEXEXTRACT($K$2:$K,"/(\\d{1,2})/\\d{4}$")),' +
    'IFERROR(MONTH($A$2:$A),IFERROR(MONTH(DATEVALUE($A$2:$A)),"")))))'
  );

  // Tahun Claim: 4 digit terakhir No. Claim. Kosong -> dari Timestamp.
  sh.getRange('O2').setFormula(
    '=ARRAYFORMULA(IF($A$2:$A="","",IFERROR(VALUE(REGEXEXTRACT($K$2:$K,"(\\d{4})$")),' +
    'IFERROR(YEAR($A$2:$A),IFERROR(YEAR(DATEVALUE($A$2:$A)),"")))))'
  );

  // No AHASS dari No. Claim (field ke-3: BU/<MD>/<AHASS>/...). Teks, agar 0 di depan utuh.
  // Kalau No. Claim kosong/tak cocok -> pakai kolom L asli hasil import.
  sh.getRange('P2').setFormula(
    '=ARRAYFORMULA(IF($A$2:$A="","",IFERROR(REGEXEXTRACT($K$2:$K,"^[^/]*/[^/]*/([^/]+)/"),$L$2:$L)))'
  );
}

/**
 * Sheet 'Data Mentah' di MD:
 *  - A1 label, B1 = Bulan, C1 = Tahun (diisi Form)
 *  - A2/B2 "Last Update" dibiarkan
 *  - Baris 3 header statik 13 kolom
 *  - A4 = FILTER dari 'Data Mentah All' sesuai B1 & C1
 */
function setupSheetDataMentahFilter() {
  var ss = _md();
  var sh = ss.getSheetByName(SHEET_DATA_MENTAH);

  // bersihkan isi lama dari baris 3 ke bawah (IMPORTRANGE lama + VLOOKUP Region lama)
  sh.getRange('A3:M' + sh.getMaxRows()).clearContent();

  sh.getRange('A1').setValue('Bulan / Tahun :');
  // nilai awal periode (boleh diubah Form nanti)
  if (sh.getRange(SEL_BULAN).getValue() === '') sh.getRange(SEL_BULAN).setValue(11);
  if (sh.getRange(SEL_TAHUN).getValue() === '') sh.getRange(SEL_TAHUN).setValue(2026);

  sh.getRange('A3:M3').setValues([[
    'Timestamp', 'Main Dealer', 'No. Rangka', 'Proses Aplikasi Flintkote',
    'Proses Setting Regulator', 'Proses Timer', 'Marking garis pada selang',
    'Proses Marking Frame Body', 'Catatan Tambahan', 'Status AHASS ',
    'No Claim', 'No AHASS', 'Region'
  ]]);

  // Output 13 kolom: A:K (Timestamp..No Claim) + P (No AHASS dari No. Claim) + M (Region)
  sh.getRange('A4').setFormula(
    "=IF(OR($B$1=\"\",$C$1=\"\"),,IFERROR(FILTER({'" + SHEET_DATA_MENTAH_ALL + "'!$A$2:$K,'" +
    SHEET_DATA_MENTAH_ALL + "'!$P$2:$P,'" + SHEET_DATA_MENTAH_ALL + "'!$M$2:$M}," +
    "('" + SHEET_DATA_MENTAH_ALL + "'!$N$2:$N=$B$1)*('" + SHEET_DATA_MENTAH_ALL + "'!$O$2:$O=$C$1)),))"
  );

  // Dashboard!B1 ikut menampilkan periode terpilih
  var dash = ss.getSheetByName('Dashboard');
  if (dash) {
    dash.getRange('B1').setFormula(
      "=IF(OR('" + SHEET_DATA_MENTAH + "'!B1=\"\",'" + SHEET_DATA_MENTAH + "'!C1=\"\")," +
      "\"\",DATE('" + SHEET_DATA_MENTAH + "'!C1,'" + SHEET_DATA_MENTAH + "'!B1,1))"
    );
  }
}
