/**
 * 04_EmailPengingat.gs
 * ------------------------------------------------------------------
 * Kirim email pengingat ke PIC tiap tanggal 6, sekitar jam 08:00 WIB,
 * berisi ajakan + link Form.
 *
 * Pasang trigger sekali: pasangTriggerEmailPengingat()
 * Uji manual         : kirimEmailPengingat()
 * ------------------------------------------------------------------
 */

function kirimEmailPengingat() {
  var url = _props().getProperty(PROP_FORM_URL);
  if (!url) {
    Logger.log('URL form belum ada. Jalankan buatFormPengecekan() dulu.');
    return;
  }

  var subjek = 'Pengingat: Isi Form Pengecekan Periode Dashboard AMORE';

  var htmlBody =
    '<p>Halo,</p>' +
    '<p>Ini pengingat bulanan untuk mengisi <b>Form Pengecekan Periode Dashboard AMORE</b>.</p>' +
    '<p>Silakan buka form berikut dan isi apakah sudah waktunya ganti bulan pengecekan:</p>' +
    '<p><a href="' + url + '">' + url + '</a></p>' +
    '<p>Terima kasih.</p>';

  var plainBody =
    'Halo,\n\n' +
    'Ini pengingat bulanan untuk mengisi Form Pengecekan Periode Dashboard AMORE.\n' +
    'Silakan buka form berikut dan isi apakah sudah waktunya ganti bulan pengecekan:\n' +
    url + '\n\nTerima kasih.';

  MailApp.sendEmail({
    to: EMAIL_PIC,
    subject: subjek,
    body: plainBody,
    htmlBody: htmlBody
  });

  Logger.log('Email pengingat terkirim ke ' + EMAIL_PIC);
}

/** Pasang (atau pasang ulang) trigger bulanan tanggal 6, jam 08:00 (zona proyek). */
function pasangTriggerEmailPengingat() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'kirimEmailPengingat') ScriptApp.deleteTrigger(t);
  });

  ScriptApp.newTrigger('kirimEmailPengingat')
    .timeBased()
    .onMonthDay(TANGGAL_KIRIM)   // tanggal 6
    .atHour(JAM_KIRIM)           // 08:00 (pastikan timeZone = Asia/Jakarta)
    .create();

  Logger.log('Trigger email pengingat terpasang: tiap tanggal ' + TANGGAL_KIRIM + ', jam ' + JAM_KIRIM + ':00.');
}

/**
 * Jalankan SEKALI untuk memasang semuanya: buat form + pasang kedua trigger.
 * (Pastikan sudah authorize saat diminta.)
 */
function setupSemua() {
  buatFormPengecekan();
  pasangTriggerFormSubmit();
  pasangTriggerEmailPengingat();
  pasangTriggerHealthCheck();   // guard otomatis tiap tgl 8
  Logger.log('Setup selesai. URL form: ' + _props().getProperty(PROP_FORM_URL));
}
