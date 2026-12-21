/**
 * 02_BuatForm.gs
 * ------------------------------------------------------------------
 * Membuat Google Form penentu periode pengecekan.
 *
 * Struktur Form:
 *   Halaman 1:
 *     Q1 (pilihan): "Apakah sudah waktunya ganti bulan pengecekan?"  -> Ya / Tidak
 *        - "Tidak" -> langsung SUBMIT (periode tidak diubah)
 *        - "Ya"    -> lanjut ke halaman "Periode Baru"
 *   Halaman 2 "Periode Baru":
 *     - Bulan (angka)  : dropdown 1..12
 *     - Tahun          : dropdown TAHUN_MIN..TAHUN_MAX (s/d 2030)
 *
 * Jalankan: buatFormPengecekan()  (sekali). ID & URL form disimpan di Script Properties.
 * ------------------------------------------------------------------
 */

function buatFormPengecekan() {
  var form = FormApp.create(JUDUL_FORM);
  form.setDescription(
    'Form untuk menentukan periode (bulan & tahun) data yang ditampilkan di Dashboard AMORE. ' +
    'Isi hanya bila sudah waktunya ganti bulan pengecekan.'
  );
  form.setCollectEmail(false);
  form.setAllowResponseEdits(false);

  // --- Halaman 1: pertanyaan Ya/Tidak ---
  var q1 = form.addMultipleChoiceItem()
    .setTitle('Apakah sudah waktunya ganti bulan pengecekan?')
    .setRequired(true);

  // --- Halaman 2: section "Periode Baru" ---
  var sectionPeriode = form.addPageBreakItem()
    .setTitle('Periode Baru')
    .setHelpText('Masukkan bulan dan tahun periode pengecekan yang baru.');

  var bulanItem = form.addListItem().setTitle('Bulan (angka)').setRequired(true);
  var bulanChoices = [];
  for (var m = 1; m <= 12; m++) bulanChoices.push(bulanItem.createChoice(String(m)));
  bulanItem.setChoices(bulanChoices);

  var tahunItem = form.addListItem().setTitle('Tahun').setRequired(true);
  var tahunChoices = [];
  for (var y = TAHUN_MIN; y <= TAHUN_MAX; y++) tahunChoices.push(tahunItem.createChoice(String(y)));
  tahunItem.setChoices(tahunChoices);

  // Navigasi Q1 (dibuat setelah section ada):
  //   Ya    -> ke section Periode Baru
  //   Tidak -> langsung submit
  q1.setChoices([
    q1.createChoice('Ya', sectionPeriode),
    q1.createChoice('Tidak', FormApp.PageNavigationType.SUBMIT)
  ]);

  // Simpan ID & URL
  _props().setProperty(PROP_FORM_ID, form.getId());
  _props().setProperty(PROP_FORM_URL, form.getPublishedUrl());

  Logger.log('Form dibuat.');
  Logger.log('URL isi  : ' + form.getPublishedUrl());
  Logger.log('URL edit : ' + form.getEditUrl());
  return form;
}

/** Ambil URL form yang sudah dibuat (untuk dibagikan / email). */
function getUrlForm() {
  var url = _props().getProperty(PROP_FORM_URL);
  Logger.log(url || 'Form belum dibuat. Jalankan buatFormPengecekan() dulu.');
  return url;
}
