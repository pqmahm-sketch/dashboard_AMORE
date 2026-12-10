/**
 * 05_ArsipRekap.gs
 * ------------------------------------------------------------------
 * Membekukan (arsip) achievement bulan yang sedang berjalan dari sheet
 * 'Dashboard' ke sheet 'Rekap Result All MD', SEBELUM periode diganti.
 *
 * Dipanggil otomatis oleh onFormSubmitHandler saat jawaban "Ya"
 * (lihat 03_OnFormSubmit.gs), tepat sebelum B1/C1 diubah.
 *
 * Cara kerja:
 *  - Periode yang sedang berjalan dibaca dari 'Data Mentah'!B1 (bulan) & C1 (tahun)
 *    -> dibentuk label kolom, mis. "Nov-26".
 *  - 'Rekap Result All MD' terdiri dari beberapa section (OVERALL PROCESS,
 *    FLINKOTE, REGULATOR, TIMER, MARKING SELANG, MARKING FB). Tiap section
 *    punya baris per MD/Region/Nasional dan kolom per bulan (Jan-26..Dec-27, dst.).
 *  - Untuk tiap section, nilai % dari 'Dashboard' (kolom E/H/K/N/Q/T) ditulis
 *    sebagai ANGKA STATIK ke kolom bulan yang cocok. Nama MD & nama section
 *    sudah sama di kedua sheet, jadi dicocokkan langsung.
 *
 * Model kolom bulan (LIVE "frontier"): bulan yang SEDANG BERJALAN tampil LIVE
 * lewat formula frontier (mengikuti 'Dashboard' real-time, belum final). Fungsi
 * ini MENIMPA kolom itu dgn angka STATIK saat bulan ditutup (form "Ya"), tepat
 * sebelum periode maju → nilai akhir dibekukan; kolom bulan berikutnya lalu
 * menyala sendiri. Kolom "Gr M vs M-1" ikut live begitu bulan berjalan berangka.
 *
 * Catatan: Rekap saat ini punya kolom s/d Dec-27. Untuk tahun berikutnya,
 * tambahkan 12 kolom bulan baru (Jan-28 ...) + 1 kolom growth di tiap section
 * (tiru pola 2026/2027); fungsi ini membaca sampai kolom terakhir, jadi kolom
 * bulan baru otomatis ketemu. Kalau kolom target tak ada, dilewati & dicatat di log.
 */

// Nama section (huruf besar) -> index kolom % pada baris Dashboard (0-based).
// Dashboard: A=0(MD) ... E=4(Overall %), H=7(Flinkote %), K=10(Regulator %),
//            N=13(Timer %), Q=16(Marking Selang %), T=19(Marking FB %).
var REKAP_SECTION_COL = {
  'OVERALL PROCESS': 4,
  'FLINKOTE': 7,
  'REGULATOR': 10,
  'TIMER': 13,
  'MARKING SELANG': 16,
  'MARKING FB': 19
};

var BULAN_ABBR = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function arsipkanDashboardKeRekap() {
  var ss = _md();
  var dm = ss.getSheetByName(SHEET_DATA_MENTAH);
  var bulan = Number(dm.getRange(SEL_BULAN).getValue());
  var tahun = Number(dm.getRange(SEL_TAHUN).getValue());
  if (!bulan || !tahun) { Logger.log('Arsip dilewati: B1/C1 kosong.'); return; }

  var targetLabel = BULAN_ABBR[bulan - 1] + '-' + ('' + tahun).slice(-2); // "Nov-26"

  // Peta nama (MD/Region/Nasional) -> baris nilai Dashboard
  var dash = ss.getSheetByName('Dashboard');
  var nDash = Math.max(dash.getLastRow() - 4, 1);
  var dvals = dash.getRange(5, 1, nDash, 20).getValues(); // A5:T...
  var dashMap = {};
  dvals.forEach(function (r) {
    var n = ('' + r[0]).trim();
    if (n) dashMap[n] = r;
  });

  var rekap = ss.getSheetByName('Rekap Result All MD');
  var lastRow = rekap.getLastRow();
  var lastCol = rekap.getLastColumn(); // ikut melebar tiap tambah kolom tahun baru (Jan-27 dst.)
  var disp = rekap.getRange(1, 1, lastRow, lastCol).getDisplayValues();

  var section = null, monthCol = -1, written = 0, cols = 0, missing = [];
  for (var i = 0; i < disp.length; i++) {
    var a = (disp[i][0] || '').trim();
    var up = a.toUpperCase();

    if (REKAP_SECTION_COL.hasOwnProperty(up)) { section = up; monthCol = -1; continue; }

    if (a === 'MD') { // baris header -> cari kolom bulan target
      monthCol = -1;
      for (var c = 1; c < lastCol; c++) {
        if ((disp[i][c] || '').trim() === targetLabel) { monthCol = c; break; }
      }
      if (monthCol >= 0) cols++;
      continue;
    }

    if (section && monthCol >= 0 && a) {
      if (dashMap[a]) {
        var v = dashMap[a][REKAP_SECTION_COL[section]];
        if (v !== '' && v !== '-' && v !== null) {
          rekap.getRange(i + 1, monthCol + 1).setValue(v); // beku jadi angka statik
          written++;
        }
      } else {
        missing.push(section + ':' + a);
      }
    }
  }

  Logger.log('Arsip "' + targetLabel + '": ' + written + ' sel di ' + cols +
             ' section. Nama tak cocok: ' + (missing.join(', ') || '-'));
  if (cols === 0) {
    Logger.log('PERINGATAN: kolom "' + targetLabel + '" tidak ditemukan di Rekap. ' +
               'Tambahkan kolom bulan tsb. di tiap section bila sudah ganti tahun.');
  }
  return { label: targetLabel, written: written, sections: cols };
}
