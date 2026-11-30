# Investigasi stok Hanna Lychee (read-only, tidak ada perubahan)

## Temuan utama
Stok yang tidak terpotong ada di **nota PERTAMA (RCP-1795764380033)**, bukan nota kedua. Retur lalu "mengembalikan" 1 unit yang sebenarnya tidak pernah dipotong, jadi stok sekarang kelebihan 1.

Urutan waktu sebenarnya (UTC): nota kedua dibuat **sebelum** retur nota pertama.

| Waktu (UTC) | Kejadian | Stok Hanna Lychee (variant 453) |
|---|---|---|
| 07 Nov 07:03 | Pembelian +1 (Bram) | 0 -> 1 |
| 27 Nov 07:26:22 | Nota 1 dibuat oleh ALIEF (kasir), 4 item | tidak ada baris 'sale' -> tetap 1 |
| 07:26:23-26 | 'sale' tercatat untuk OXVA, CT AIRIS, HANNA MANGGO (3 item) | - |
| 11:44:35 | Nota 2 dibuat oleh ASEP (kasir), 4 item yang sama | 1 -> 0 (terpotong benar) |
| 11:46:20 | Retur nota 1 oleh Bram (owner/developer), 4 baris 'product_return' | 0 -> 1 |
| 28 Nov 06:44 | Pembelian +1 (Bram) | 1 -> 2 (saat ini) |

## Jawaban per poin
1. Nota 1: store 2a57e905..., user ALIEF (e3fa496e), status returned, dibuat 27 Nov 07:26:22, returned_at 11:46:20 oleh Bram (e77110d3). Nota 2: store sama, user ASEP (e5d4a64a), completed, dibuat 11:44:35. Keduanya online (bukan offline).
2. Kedua nota: variant 164 x1, 277 x2, 361 x1, 453 x1 (HANNA LYCHEE / NORMAL, product 360). Semua variant milik store yang sama. Hanya ada satu produk "HANNA LYCHEE"; nama mirip (HANNA PUDDING LYCHEE, HANNA SALT SERIES di toko lain) adalah produk berbeda dan tidak dipakai nota ini.
3. Inventory variant 453: satu baris (id 429), store sama, quantity sekarang 2.
4. stock_history: nota 1 hanya punya 'sale' untuk 3 dari 4 item (Hanna Lychee hilang). Nota 2 punya 'sale' untuk keempat item, termasuk Hanna Lychee 1 -> 0. Retur nota 1 punya 'product_return' untuk keempat item, termasuk Hanna Lychee 0 -> 1.
5. Tiga user berbeda: ALIEF (kasir), ASEP (kasir), Bram (owner, role developer). Ketiganya anggota toko tersebut.
6. Pola sistemik (30 hari, nota online, tanpa 'sale' dalam jendela -5 dtk s/d +2 menit): **hanya 1 item dari 1 nota** di seluruh database, yaitu Hanna Lychee di RCP-1795764380033 (ALIEF memiliki 314 item lain, semuanya tercatat). Bukan masalah sistemik.
7. Tidak ada variant_id dengan lebih dari satu baris inventory di seluruh database.
8. Log database sekitar 07:25-07:30 tidak tersedia / kosong (kemungkinan sudah lewat masa simpan), jadi pesan error pastinya tidak bisa dibuktikan.

## Penilaian hipotesis
- (a) **Paling cocok dengan data.** Pemotongan stok berjalan satu per satu dari HP kasir setelah nota tersimpan (setiap item ~1,4 detik). Item ke-4 tidak pernah sampai ke database; kemungkinan koneksi putus, aplikasi ditutup/berpindah, atau error yang ditelan diam-diam. Nota tetap tersimpan tanpa peringatan. Bagian "baris inventory ganda" tidak terbukti (tidak ada duplikat).
- (b) **Tidak menjadi penyebab kasus ini.** Retur terjadi setelah kedua nota, dan nota 2 memotong stok dengan benar. Tetap merupakan risiko nyata untuk transaksi sesudah retur di perangkat yang sama, sehingga layak diperbaiki terpisah.

## Usulan perbaikan permanen (belum dieksekusi, perlu persetujuan)
1. **Koreksi data Hanna Lychee:** owner melakukan penyesuaian stok -1 lewat menu Inventori (2 -> 1) setelah hitung fisik. Tidak ada perubahan oleh sistem.
2. **Checkout atomik (utama):** fungsi database baru (additive) yang menyimpan nota, item, potong stok dan riwayat stok dalam satu transaksi, seperti `sync_offline_sale` yang sudah ada. Jika satu bagian gagal, semuanya batal dan kasir mendapat pesan jelas. Checkout online lama diganti hanya setelah diuji. Ini mengubah alur checkout, jadi butuh persetujuan khusus.
3. **Jika belum mau mengubah checkout:** perbaikan kecil di layar penjualan: kumpulkan item yang gagal dipotong dan tampilkan peringatan jelas ("Stok X gagal dipotong, laporkan ke owner"), tanpa mengubah perhitungan.
4. **Retur:** verifikasi password owner tanpa mengganti sesi kasir (pakai klien terpisah tanpa simpan sesi, atau fungsi server), supaya transaksi berikutnya tetap atas nama kasir.
5. **Pemantauan:** laporan harian read-only "nota tanpa riwayat stok" berbasis query poin 6.

## Detail teknis
- Query cek pola: sale_items dari sales online 30 hari, NOT EXISTS stock_history movement_type='sale' dengan variant_id sama dan created_at antara sale.created_at - 5s dan + 2 menit.
- Semua pemeriksaan murni SELECT; tidak ada migration, kode, atau data yang diubah.
