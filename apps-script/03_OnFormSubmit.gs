/**
 * 03_OnFormSubmit.gs
 * ------------------------------------------------------------------
 * Saat Form disubmit:
 *   - jika Q1 = "Ya"    -> tulis Bulan ke 'Data Mentah'!B1 dan Tahun ke C1
 *   - jika Q1 = "Tidak" -> tidak melakukan apa-apa (periode tetap)
 *
 * Pasang trigger sekali: pasangTriggerFormSubmit()
 * ------------------------------------------------------------------
 */

function onFormSubmitHandler(e) {
  try {
    var items = e.response.getItemResponses();
    var jawabGanti = '';
    var bulan = '';
    var tahun = '';

    for (var i = 0; i < items.length; i++) {
      var title = String(items[i].getItem().getTitle());
      var ans = items[i].getResponse();
      if (title.toLowerCase().indexOf('ganti bulan') > -1) {
        jawabGanti = String(ans).trim();
      } else if (title.toLowerCase().indexOf('bulan') === 0) {   // "Bulan (angka)"
        bulan = ans;
      } else if (title.toLowerCase().indexOf('tahun') === 0) {   // "Tahun"
        tahun = ans;
      }
    }

    // Hanya lanjut kalau jawaban "Ya" dan bulan+tahun terisi
    if (jawabGanti.toLowerCase() !== 'ya') return;
    if (bulan === '' || tahun === '') return;

    // LANGKAH 1: arsipkan dulu achievement bulan yang sedang berjalan
    //            (Dashboard -> Rekap Result All MD) SEBELUM periode diganti.
    var arsip = arsipkanDashboardKeRekap();

    // LANGKAH 2: baru update periode di 'Data Mentah'
    var sh = _md().getSheetByName(SHEET_DATA_MENTAH);
    sh.getRange(SEL_BULAN).setValue(Number(bulan));
    sh.getRange(SEL_TAHUN).setValue(Number(tahun));

    Logger.log('Periode diperbarui -> Bulan ' + bulan + ', Tahun ' + tahun +
               (arsip ? ' | arsip ' + arsip.label + ': ' + arsip.written + ' sel' : ''));

    // Peringatan halus bila arsip tidak menulis apa pun (mis. kolom bulan tak ketemu)
    if (arsip && arsip.sections === 0) {
      _alertPesan('[AMORE] Arsip Rekap: kolom bulan tidak ditemukan',
        'Saat menutup periode, kolom bulan "' + arsip.label + '" tidak ditemukan di ' +
        SHEET_REKAP + '. Achievement bulan itu TIDAK terarsip. ' +
        'Kemungkinan perlu menambahkan kolom tahun baru. Jalankan /maintain.');
    }
  } catch (err) {
    // Periode change itu kritikal — kalau gagal, PIC harus tahu.
    _alertPesan('[AMORE] GAGAL memproses submit form',
      'onFormSubmitHandler error: ' + err.message +
      '\nPeriode mungkin TIDAK ter-update atau arsip TIDAK tersimpan. Mohon cek manual / jalankan /maintain.');
    throw err; // tetap dilempar agar tercatat di Executions log
  }
}

/** Pasang (atau pasang ulang) trigger onFormSubmit untuk form yang sudah dibuat. */
function pasangTriggerFormSubmit() {
  var formId = _props().getProperty(PROP_FORM_ID);
  if (!formId) throw new Error('FORM_ID belum ada. Jalankan buatFormPengecekan() dulu.');

  // hapus trigger lama dengan handler yang sama agar tidak dobel
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'onFormSubmitHandler') ScriptApp.deleteTrigger(t);
  });

  ScriptApp.newTrigger('onFormSubmitHandler')
    .forForm(FormApp.openById(formId))
    .onFormSubmit()
    .create();

  Logger.log('Trigger onFormSubmit terpasang.');
}
