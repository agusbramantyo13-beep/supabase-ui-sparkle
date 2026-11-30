# Pembatalan Belanja Toko dan Setoran yang Terlanjur Disetujui

## Hasil yang dibuat
- Pemilik toko dapat membatalkan belanja atau setoran yang berstatus disetujui, langsung dari daftar masing-masing.
- Pembatalan meminta alasan dan konfirmasi; catatan lama tidak dihapus atau dikembalikan ke status menunggu.
- Riwayat tetap menampilkan persetujuan asal serta siapa, kapan, dan alasan pembatalan.
- Catatan yang dibatalkan tidak lagi masuk total belanja disetujui, total setoran disetujui, saldo kas belum disetor, maupun riwayat transaksi belanja.

## Keamanan dan data
- Gunakan izin pemilik toko yang sudah berlaku pada kedua tabel; tidak menambah atau memperluas hak akses.
- Migrasi menambah kolom pelaku/waktu/alasan pembatalan, memperbolehkan status `cancelled` pada setoran, dan menjaga validasi metadata pembatalan.
- Status persetujuan dan waktu/pelaku persetujuan asli tetap tersimpan; tidak ada penghapusan atau perubahan data lama.
- Ringkasan yang sudah hanya menghitung status `approved` tetap menjadi sumber perhitungan; tidak mengubah penjualan atau rumus saldo.

## Perubahan teknis
- Tambahkan aksi “Batalkan” untuk baris disetujui pada `StoreExpenses.tsx` dan `CashDeposits.tsx`, dengan dialog alasan wajib dan keterangan hasil.
- Tambahkan satu migrasi additive pada `store_expenses` dan `cash_deposits`; pertahankan kebijakan RLS dan fungsi ringkasan yang ada.
- Catat keputusan arsitektur di `AGENTS.md` dan status pengerjaan di `roadmap.md`.
- Verifikasi hasil migrasi, build otomatis, tampilan status/alasan, dan ringkasan agar status yang dibatalkan tidak terhitung.

## Batasan
- Tidak mengubah login, hak akses, pemilihan toko, penjualan, kasir, atau rumus keuangan selain mengecualikan catatan berstatus `cancelled` dari ringkasan yang memang menghitung `approved` saja.