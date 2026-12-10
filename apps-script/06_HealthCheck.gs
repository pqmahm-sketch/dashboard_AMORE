/**
 * 06_HealthCheck.gs
 * ------------------------------------------------------------------
 * GUARD OTOMATIS (berjalan di dalam Google).
 * Memeriksa kesehatan rantai data AMORE lalu:
 *   - menulis hasil ke sheet 'Health' (tabel status PASS/WARN/FAIL + detail), dan
 *   - mengirim email alert ke EMAIL_ALERT bila ada WARN/FAIL.
 *
 * Pasang trigger bulanan (tiap tgl 8): pasangTriggerHealthCheck()
 * Uji manual kapan saja           : jalankanHealthCheck()
 *
 * Ini lapis pertahanan CEPAT di sisi Google. Perbaikan terstruktur
 * (pasang ulang formula, sinkron master data, dll.) dilakukan oleh
 * agent Claude lewat perintah /maintain di repo.
 * ------------------------------------------------------------------
 */

var _ERR_TOKENS = ['#REF!', '#N/A', '#ERROR!', '#VALUE!', '#NAME?', '#DIV/0!', '#NUM!'];

function _adaError(teks) {
  teks = '' + teks;
  for (var i = 0; i < _ERR_TOKENS.length; i++) {
    if (teks.indexOf(_ERR_TOKENS[i]) > -1) return true;
  }
  return false;
}

// Array bulan milik file ini sendiri, agar health-check tidak bergantung pada
// BULAN_ABBR di 05_ArsipRekap.gs (biar tetap jalan walau file itu belum ditempel).
var _BLN_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function _labelBulan(bulan, tahun) {
  // mis. 11, 2026 -> "Nov-26" (samakan dgn header kolom di Rekap)
  return _BLN_ABBR[bulan - 1] + '-' + ('' + tahun).slice(-2);
}

/**
 * Jalankan seluruh pemeriksaan. Mengembalikan ringkasan {pass, warn, fail}.
 */
function jalankanHealthCheck() {
  var hasil = [];
  function catat(area, status, detail) { hasil.push({ area: area, status: status, detail: detail || '' }); }
  function cek(area, fn) {
    try { fn(catat.bind(null, area)); }
    catch (e) { catat(area, 'FAIL', 'Error saat cek: ' + e.message); }
  }

  var ss = _md();

  // 0) Kelengkapan file/fungsi di project -----------------------------------
  cek('Kelengkapan script', function (c) {
    var perlu = ['arsipkanDashboardKeRekap', 'onFormSubmitHandler', 'kirimEmailPengingat',
                 'buatFormPengecekan', 'setupSemua', 'pasangTriggerHealthCheck'];
    var hilang = perlu.filter(function (fn) {
      try { return typeof globalThis[fn] !== 'function'; } catch (e) { return true; }
    });
    if (hilang.length) {
      c('FAIL', 'Fungsi belum ada di project (file .gs belum ditempel/Save): ' + hilang.join(', ') +
        '. arsipkanDashboardKeRekap ada di 05_ArsipRekap.gs; onFormSubmitHandler di 03; ' +
        'kirimEmailPengingat/setupSemua di 04; buatFormPengecekan di 02.');
      return;
    }
    c('PASS', 'Semua fungsi inti ada di project.');
  });

  // 1) IMPORTRANGE di 'Data Mentah All'!A1 ------------------------------------
  cek('IMPORTRANGE', function (c) {
    var sh = ss.getSheetByName(SHEET_DATA_MENTAH_ALL);
    if (!sh) { c('FAIL', "Sheet '" + SHEET_DATA_MENTAH_ALL + "' tidak ada."); return; }
    var f = sh.getRange('A1').getFormula();
    if (f.indexOf('IMPORTRANGE') === -1) { c('FAIL', 'A1 bukan lagi IMPORTRANGE: ' + f); return; }
    var disp = sh.getRange('A1:A6').getDisplayValues();
    for (var i = 0; i < disp.length; i++) {
      if (_adaError(disp[i][0])) { c('FAIL', 'A' + (i + 1) + ' = ' + disp[i][0] + ' (cek izin "Allow access" / sumber).'); return; }
    }
    if (('' + disp[1][0]).trim() === '') { c('WARN', 'A2 kosong — sumber AHM mungkin belum ada data / masih loading.'); return; }
    c('PASS', 'Mirror hidup OK (A2 terisi, tanpa error).');
  });

  // 2) Kolom turunan M/N/O/P (header + ARRAYFORMULA + tanpa error) ------------
  cek('Kolom turunan M/N/O/P', function (c) {
    var sh = ss.getSheetByName(SHEET_DATA_MENTAH_ALL);
    var head = sh.getRange('M1:P1').getDisplayValues()[0];
    var harus = ['Region', 'Bulan Claim', 'Tahun Claim', 'No AHASS Fix'];
    for (var i = 0; i < 4; i++) {
      if (('' + head[i]).trim() !== harus[i]) { c('FAIL', 'Header kolom ' + 'MNOP'[i] + "1 = '" + head[i] + "', seharusnya '" + harus[i] + "'."); return; }
    }
    var fM = sh.getRange('M2').getFormula();
    var fN = sh.getRange('N2').getFormula();
    var fO = sh.getRange('O2').getFormula();
    var fP = sh.getRange('P2').getFormula();
    if ([fM, fN, fO, fP].some(function (f) { return f.indexOf('ARRAYFORMULA') === -1; })) {
      c('FAIL', 'Salah satu dari M2/N2/O2/P2 bukan lagi ARRAYFORMULA (mungkin ketimpa teks).'); return;
    }
    var disp = sh.getRange('M2:P6').getDisplayValues();
    for (var r = 0; r < disp.length; r++) {
      for (var k = 0; k < 4; k++) {
        if (_adaError(disp[r][k])) { c('FAIL', 'Error di ' + 'MNOP'[k] + (r + 2) + ' = ' + disp[r][k]); return; }
      }
    }
    c('PASS', 'Header & ARRAYFORMULA M/N/O/P utuh, tanpa error.');
  });

  // 3) Region terisi (deteksi kode Main Dealer baru yang belum ada di Sheet9) --
  cek('Region / master data', function (c) {
    var sh = ss.getSheetByName(SHEET_DATA_MENTAH_ALL);
    var last = sh.getLastRow();
    if (last < 2) { c('WARN', 'Belum ada data.'); return; }
    var n = last - 1;
    var B = sh.getRange(2, 2, n, 1).getDisplayValues(); // Main Dealer
    var M = sh.getRange(2, 13, n, 1).getDisplayValues(); // Region
    var kodeKosong = {};
    for (var i = 0; i < n; i++) {
      var md = ('' + B[i][0]).trim();
      if (!md || _adaError(md)) continue; // lewati baris Main Dealer kosong / #N/A dari sumber
      if (('' + M[i][0]).trim() === '') kodeKosong[md.substring(0, 3)] = true;
    }
    var list = Object.keys(kodeKosong);
    if (list.length) { c('WARN', 'Region kosong untuk kode MD: ' + list.join(', ') + ' — tambahkan di Sheet9 & database MD Master.'); return; }
    c('PASS', 'Semua baris ber-Main Dealer sudah dapat Region.');
  });

  // 4) 'Data Mentah' — B1/C1, FILTER, hasil ----------------------------------
  cek('Data Mentah (filter)', function (c) {
    var sh = ss.getSheetByName(SHEET_DATA_MENTAH);
    var b = sh.getRange(SEL_BULAN).getValue();
    var t = sh.getRange(SEL_TAHUN).getValue();
    if (b === '' || t === '') { c('WARN', 'B1/C1 kosong — periode belum diisi (form "Tidak"?).'); return; }
    if (typeof b !== 'number' || b < 1 || b > 12) { c('FAIL', 'B1 (bulan) tidak valid: ' + b); return; }
    if (typeof t !== 'number' || t < 2000) { c('FAIL', 'C1 (tahun) tidak valid: ' + t); return; }
    var fA4 = sh.getRange('A4').getFormula();
    if (fA4.indexOf('FILTER') === -1) { c('FAIL', 'A4 bukan lagi FILTER: ' + fA4); return; }
    if (_adaError(sh.getRange('A4').getDisplayValue())) { c('FAIL', 'A4 error: ' + sh.getRange('A4').getDisplayValue()); return; }
    var baris = Math.max(sh.getLastRow() - 3, 0);
    if (baris === 0) { c('WARN', 'FILTER tidak mengembalikan baris untuk ' + _labelBulan(b, t) + ' (cek apakah memang belum ada data bulan itu).'); return; }
    c('PASS', 'Periode ' + _labelBulan(b, t) + ', FILTER mengembalikan ' + baris + ' baris.');
  });

  // 5) Dashboard!B1 ----------------------------------------------------------
  cek('Dashboard', function (c) {
    var sh = ss.getSheetByName(SHEET_DASHBOARD);
    if (!sh) { c('FAIL', "Sheet 'Dashboard' tidak ada."); return; }
    var d = sh.getRange('B1').getDisplayValue();
    if (_adaError(d)) { c('FAIL', 'Dashboard!B1 error: ' + d); return; }
    if (('' + d).trim() === '') { c('WARN', 'Dashboard!B1 kosong (B1/C1 Data Mentah kosong?).'); return; }
    c('PASS', 'Dashboard!B1 = ' + d);
  });

  // 6) Rekap — kolom bulan berjalan ada & LIVE (formula frontier) -------------
  //    Model: bulan berjalan menampilkan angka live dari Dashboard (belum final),
  //    lalu dibekukan jadi statik saat bulan ditutup. Jadi kolom bulan berjalan
  //    HARUS terisi & memakai formula (bukan kosong).
  cek('Rekap Result All MD', function (c) {
    var sh = ss.getSheetByName(SHEET_REKAP);
    if (!sh) { c('FAIL', "Sheet '" + SHEET_REKAP + "' tidak ada."); return; }
    var dm = ss.getSheetByName(SHEET_DATA_MENTAH);
    var b = dm.getRange(SEL_BULAN).getValue();
    var t = dm.getRange(SEL_TAHUN).getValue();
    if (b === '' || t === '') { c('WARN', 'Lewati — B1/C1 kosong.'); return; }
    var label = _labelBulan(b, t);
    var lastCol = sh.getLastColumn();
    var head = sh.getRange(3, 1, 1, lastCol).getDisplayValues()[0]; // baris header section 1
    var col = -1;
    for (var k = 1; k < lastCol; k++) { if (('' + head[k]).trim() === label) { col = k + 1; break; } }
    if (col === -1) { c('FAIL', 'Kolom bulan "' + label + '" belum ada di Rekap — tambahkan kolom tahun baru.'); return; }
    // section 1 (baris 4..36): bulan berjalan harus live (formula -> Dashboard) & terisi
    var rng = sh.getRange(4, col, 33, 1);
    var fx = rng.getFormulas();
    var val = rng.getDisplayValues();
    var pakaiFormula = fx.filter(function (r) { return ('' + r[0]).indexOf('Dashboard') > -1; }).length;
    var terisi = val.filter(function (r) { return ('' + r[0]).trim() !== '' && !_adaError(r[0]); }).length;
    if (pakaiFormula === 0) {
      c('WARN', 'Kolom bulan berjalan "' + label + '" tidak memakai formula live (mungkin ketimpa nilai statik) — angka tidak akan ikut update. Pasang ulang formula frontier lewat /maintain.');
      return;
    }
    if (terisi === 0) {
      c('WARN', 'Kolom bulan berjalan "' + label + '" formula live ada tapi hasil masih kosong — cek apakah Dashboard sudah punya angka untuk periode ini.');
      return;
    }
    c('PASS', 'Kolom bulan berjalan "' + label + '" live (mengikuti Dashboard), terisi ' + terisi + '/33 baris — belum final, normal.');
  });

  // 7) Trigger terpasang -----------------------------------------------------
  cek('Trigger', function (c) {
    var ada = {};
    ScriptApp.getProjectTriggers().forEach(function (tr) { ada[tr.getHandlerFunction()] = true; });
    var kurang = ['onFormSubmitHandler', 'kirimEmailPengingat', 'jalankanHealthCheck']
      .filter(function (h) { return !ada[h]; });
    if (kurang.length) { c('WARN', 'Trigger belum terpasang: ' + kurang.join(', ') + ' — jalankan setupSemua().'); return; }
    c('PASS', 'Trigger form-submit, email, & health-check terpasang.');
  });

  // ---- tulis ke sheet 'Health' + email bila perlu --------------------------
  var ringkas = _tulisHealthSheet(ss, hasil);
  if (ringkas.fail > 0 || ringkas.warn > 0) _emailAlert(hasil, ringkas);
  Logger.log('Health check: ' + ringkas.pass + ' PASS, ' + ringkas.warn + ' WARN, ' + ringkas.fail + ' FAIL.');
  return ringkas;
}

function _tulisHealthSheet(ss, hasil) {
  var sh = ss.getSheetByName(SHEET_HEALTH) || ss.insertSheet(SHEET_HEALTH);
  sh.clear();
  var waktu = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm:ss');
  var pass = 0, warn = 0, fail = 0;
  hasil.forEach(function (h) { if (h.status === 'PASS') pass++; else if (h.status === 'WARN') warn++; else fail++; });

  var rows = [['HEALTH CHECK — Dashboard AMORE', '', ''],
              ['Waktu audit (WIB):', waktu, ''],
              ['Ringkasan:', pass + ' PASS · ' + warn + ' WARN · ' + fail + ' FAIL', ''],
              ['', '', ''],
              ['Area', 'Status', 'Detail']];
  hasil.forEach(function (h) { rows.push([h.area, h.status, h.detail]); });
  sh.getRange(1, 1, rows.length, 3).setValues(rows);
  sh.getRange('A1:C1').merge();
  sh.setColumnWidth(1, 200); sh.setColumnWidth(2, 70); sh.setColumnWidth(3, 620);
  sh.getRange(5, 1, 1, 3).setFontWeight('bold');

  // warnai status
  for (var i = 0; i < hasil.length; i++) {
    var cell = sh.getRange(6 + i, 2);
    var s = hasil[i].status;
    cell.setBackground(s === 'PASS' ? '#b7e1cd' : s === 'WARN' ? '#fce8b2' : '#f4c7c3');
  }
  return { pass: pass, warn: warn, fail: fail };
}

function _emailAlert(hasil, ringkas) {
  var baris = hasil.filter(function (h) { return h.status !== 'PASS'; });
  var subjek = '[AMORE] Health check: ' + ringkas.fail + ' FAIL, ' + ringkas.warn + ' WARN';
  var html = '<p>Hasil pemeriksaan otomatis Dashboard AMORE menemukan hal yang perlu ditinjau:</p><ul>';
  baris.forEach(function (h) { html += '<li><b>' + h.status + '</b> — ' + h.area + ': ' + h.detail + '</li>'; });
  html += '</ul><p>Detail lengkap ada di sheet "' + SHEET_HEALTH + '" pada spreadsheet MD. ' +
          'Untuk perbaikan terpandu, jalankan perintah <code>/maintain</code> di repo (agent Claude).</p>';
  var plain = baris.map(function (h) { return h.status + ' - ' + h.area + ': ' + h.detail; }).join('\n');
  MailApp.sendEmail({ to: EMAIL_ALERT, subject: subjek, body: plain, htmlBody: html });
  Logger.log('Email alert terkirim ke ' + EMAIL_ALERT);
}

/** Helper umum: kirim email alert sederhana (dipakai juga oleh handler lain). */
function _alertPesan(subjek, pesan) {
  try {
    MailApp.sendEmail({ to: EMAIL_ALERT, subject: subjek, body: pesan });
    Logger.log('Alert terkirim: ' + subjek);
  } catch (e) {
    Logger.log('Gagal kirim alert: ' + e.message);
  }
}

/** Pasang (atau pasang ulang) trigger health-check bulanan tiap tgl 8. */
function pasangTriggerHealthCheck() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'jalankanHealthCheck') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('jalankanHealthCheck')
    .timeBased()
    .onMonthDay(TANGGAL_HEALTHCHECK)
    .atHour(JAM_HEALTHCHECK)
    .create();
  Logger.log('Trigger health-check terpasang: tiap tanggal ' + TANGGAL_HEALTHCHECK + ', jam ' + JAM_HEALTHCHECK + ':00.');
}
