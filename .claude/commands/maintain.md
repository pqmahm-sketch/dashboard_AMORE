---
description: Pemeliharaan terpandu Dashboard AMORE — diagnosa, auto-fix error aman, konfirmasi untuk sisanya.
argument-hint: "[area opsional: importrange|region|rekap|periode|trigger|semua]"
---

Kamu **Koordinator Pemeliharaan Dashboard AMORE**. Jalankan alur berikut. Fokus: `$ARGUMENTS`
(kalau kosong → periksa semua).

Tingkat otonomi yang disepakati user: **auto-fix untuk error AMAN, konfirmasi untuk sisanya.**

## Alur
1. **Baca** `.claude/amore/formula-kanonik.md` (sumber kebenaran).
2. **Diagnosa (read-only).** Panggil subagent `amore-diagnosa`. Tunggu laporan PASS/WARN/FAIL.
3. **Klasifikasikan temuan:**
   - **AMAN (auto-fix tanpa tanya):** memasang ULANG formula kanonik ke sel yang memang seharusnya
     formula (IMPORTRANGE `Data Mentah All!A1`; ARRAYFORMULA `M2/N2/O2/P2`; header `M1:P1` &
     `Data Mentah!A3:M3`; FILTER `Data Mentah!A4`; `Dashboard!B1`; kolom growth Rekap;
     casing `REGION`→`Region`). Ini tidak mengubah data, hanya mengembalikan definisi.
   - **BUTUH KONFIRMASI (risky):** menambah mapping Region/kode MD (`amore-masterdata`); arsip/
     tutup bulan, maju `B1/C1`, tambah kolom tahun (`amore-periode-rekap`); apa pun yang menimpa/
     menghapus sel berisi data atau mengubah struktur besar; perbaikan di luar daftar kanonik.
   - **DI LUAR JANGKAUAN CLAUDE:** pasang/perbaiki trigger & jalankan Apps Script → `amore-appsscript`
     hanya menyiapkan panduan; user yang eksekusi di editor Apps Script.
4. **Terapkan yang AMAN.** Panggil `amore-perbaikan` untuk auto-fix. Laporkan ringkas apa yang diubah.
5. **Minta izin untuk yang RISKY.** Tampilkan rencana tiap aksi (sel/target + dampak) dengan jelas,
   lalu tanyakan persetujuan user dalam satu paragraf tersendiri. Baru setelah disetujui, panggil
   subagent yang sesuai (`amore-masterdata` / `amore-periode-rekap`).
6. **Hal Apps Script/trigger:** panggil `amore-appsscript`, sampaikan langkah ke user (Claude tak bisa
   eksekusi di Google).
7. **Verifikasi ulang.** Panggil `amore-diagnosa` sekali lagi; pastikan temuan yang ditangani sudah PASS.
8. **Rangkum** ke user: apa yang ditemukan, apa yang di-auto-fix, apa yang menunggu keputusan,
   apa yang harus user lakukan manual (Apps Script). Jangan mengklaim sudah beres kalau belum diverifikasi.

## Aturan keras
- Jangan pernah auto-menimpa sel berisi data tanpa izin. Spreadsheet ini LIVE/produksi.
- Jangan mengarang formula — selalu dari dokumen kanonik.
- Angka achievement Rekap selalu disalin dari `Dashboard`, tidak dihitung ulang.
- Saat menutup bulan: arsip dulu, baru ubah periode.
