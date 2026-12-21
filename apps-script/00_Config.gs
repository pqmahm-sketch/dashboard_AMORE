/**
 * 00_Config.gs
 * ------------------------------------------------------------------
 * Konfigurasi bersama untuk semua script AMORE.
 * Ubah nilai di sini saja kalau ada ID/alamat yang berganti.
 * ------------------------------------------------------------------
 */

// ===== ID SPREADSHEET =====
var SPREADSHEET_MD_ID  = '1uU3mG1tu-d9aW1Z-eL-ocOQHhMzg2xPWAN4DvSYmo1o'; // [LIVE] Dashboard AMORE - For MD
var SPREADSHEET_AHM_ID = '1JzPicTYV2iBnVpS-Lal1ZZ4IfaJARj9_fb6nIlEm42I'; // [LIVE] Dashboard AMORE - For AHM

// ===== NAMA SHEET (di spreadsheet MD) =====
var SHEET_DATA_MENTAH     = 'Data Mentah';
var SHEET_DATA_MENTAH_ALL = 'Data Mentah All';
var SHEET_REGION_LOOKUP   = 'Sheet9';          // tabel Kode MD -> Region (B4:C...)

// ===== SEL FILTER di 'Data Mentah' =====
var SEL_BULAN = 'B1';   // bulan (angka 1-12) -> diisi oleh Form
var SEL_TAHUN = 'C1';   // tahun (angka)      -> diisi oleh Form

// ===== EMAIL PENGINGAT =====
var EMAIL_PIC   = 'dewangga.wicaksono@astra-honda.com';
var JAM_KIRIM   = 8;    // 08:00 waktu proyek (set timeZone = Asia/Jakarta di appsscript.json)
var TANGGAL_KIRIM = 6;  // tiap tanggal 6

// ===== HEALTH CHECK (guard otomatis) =====
var SHEET_HEALTH       = 'Health';   // sheet laporan status (dibuat otomatis bila belum ada)
var TANGGAL_HEALTHCHECK = 8;         // audit tiap tanggal 8
var JAM_HEALTHCHECK     = 7;         // sekitar 07:00 WIB (2 hari setelah email reminder tgl 6)
var EMAIL_ALERT         = EMAIL_PIC; // tujuan email alert bila ada masalah (bisa diganti)
var SHEET_REKAP         = 'Rekap Result All MD';
var SHEET_DASHBOARD     = 'Dashboard';

// ===== FORM =====
var JUDUL_FORM = 'Pengecekan Periode Dashboard AMORE';
var TAHUN_MIN  = 2024;
var TAHUN_MAX  = 2030;

// Key penyimpanan ID & URL form (Script Properties)
var PROP_FORM_ID  = 'FORM_ID';
var PROP_FORM_URL = 'FORM_URL';

// Helper kecil
function _md() { return SpreadsheetApp.openById(SPREADSHEET_MD_ID); }
function _props() { return PropertiesService.getScriptProperties(); }
