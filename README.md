<div align="center">

<img src="public/favicon.svg" width="64" alt="Logo Resep Anak Kos" />

<h1>Resep Anak Kos</h1>

<p>
  Perbandingan biaya beli makanan dan masak sendiri untuk anak kos di 9 wilayah, lengkap dengan 115 resep dua bahasa, timer memasak, dan dukungan luring.
</p>

<p>
  <a href="package.json"><img src="https://img.shields.io/badge/Versi-1.0.0-D2142A?style=flat-square" alt="Versi 1.0.0" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19.2-00893A?style=flat-square&logo=react&logoColor=white" alt="React 19.2" /></a>
  <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-8.0-FBCF0A?style=flat-square&logo=vite&logoColor=1E293B" alt="Vite 8.0" /></a>
  <a href="#pengujian"><img src="https://img.shields.io/badge/Tes-65_unit_%2B_smoke-16A34A?style=flat-square" alt="65 unit test dan smoke lulus" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Lisensi-MIT-1E293B?style=flat-square" alt="Lisensi MIT" /></a>
</p>

<p>
  <a href="#menjalankan-aplikasi">Instalasi</a> &middot;
  <a href="#fitur">Fitur</a> &middot;
  <a href="#aturan-harga">Aturan Harga</a> &middot;
  <a href="#privasi-dan-gemini">Privasi &amp; Gemini</a> &middot;
  <a href="#arsitektur">Arsitektur</a> &middot;
  <a href="#pengujian">Pengujian</a> &middot;
  <a href="#lisensi">Lisensi</a>
</p>

</div>

Bandingkan biaya beli makanan dengan biaya memasak untuk sekali makan. Pilih daerah, ketuk nominal anggaran, lalu centang bahan yang sudah tersedia. Aplikasi menghitung sisa uang, menampilkan rincian belanja, dan menyediakan panduan memasak dengan timer.

Contoh di Jogja/Solo dengan anggaran **Rp5.000** dan harga yang tersimpan di aplikasi

| Bahan di kos | Beli jadi | Masak sendiri |
| --- | --- | --- |
| Belum ada | Kurang Rp2.000 | Kurang Rp1.000 |
| 1 telur | Kurang Rp2.000 | Mi dok-dok Rp4.000, sisa Rp1.000 |
| Mi instan, telur dan cabai untuk satu resep | Kurang Rp2.000 | Tidak perlu belanja |

Harga adalah perkiraan per paket atau takaran dalam data. Harga warung, ukuran kemasan, biaya energi dan ketersediaan bahan bisa berbeda. Periksa rincian sebelum berbelanja.

## Menjalankan aplikasi

Gunakan Node.js 22.13 atau lebih baru. Node.js 24 LTS disarankan. Contoh perintah berikut memakai PowerShell di Windows. Di macOS atau Linux, gunakan `npm` sebagai pengganti `npm.cmd`.

```powershell
npm.cmd ci
npm.cmd run dev
```

Buka alamat lokal yang ditampilkan Vite. Aplikasi bisa digunakan tanpa akun dan tanpa kunci API. Untuk mencoba versi produksi dengan penyimpanan luring, jalankan kedua perintah berikut dari direktori proyek.

```powershell
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1
```

Kunjungi halaman sekali saat terhubung ke internet. Setelah service worker selesai memasang cache, muat ulang dengan koneksi dimatikan. Fitur luring perlu HTTPS atau localhost. Mode pengembangan tidak memasang service worker. Tutup seluruh tab aplikasi untuk mengaktifkan versi baru jika masih ada versi lama yang berjalan.

## Fitur

- **Anggaran** menghitung pilihan untuk sembilan wilayah. Buka baris beli atau masak untuk memeriksa harga setiap item. Jika dana kurang, aplikasi menghitung selisih dari pilihan termurah.
- **Resep** memuat 115 resep bawaan dengan bahan, alat, waktu dan langkah dalam bahasa Indonesia dan Inggris. Cari beberapa bahan sekaligus, misalnya `telur, nasi`. Saring menurut daerah, anggaran atau resep sendiri. Resep buatan pengguna disimpan sesuai bahasa saat ditulis.
- **Memasak** menyediakan daftar bahan, panduan per langkah dan timer. Timer tetap berjalan saat pindah tab di aplikasi. Muat ulang halaman akan menghentikannya. Browser yang menangguhkan halaman atau membatasi audio dapat menunda bunyi alarm.
- **Tanya** mencari resep dan menghitung nominal dari data lokal. Pertanyaan bahan mengikuti batas anggaran aktif. Nominal eksplisit di pesan berlaku untuk jawaban itu saja. Centang stok lewat Anggaran untuk hasil yang paling konsisten.
- **Pengaturan** menyediakan pilihan bahasa dan akses opsional ke Gemini untuk tips memasak.

## Aturan harga

Data paket berada di [regionalData.json](src/data/regionalData.json). Setiap item memiliki ID, nama dalam dua bahasa dan harga bilangan bulat. IDR dihitung dalam rupiah, USD dalam sen dan GBP dalam penny. Nominal dan harga tidak diambil dari teks jawaban model.

1. Jumlahkan harga setiap item. Untuk masakan, abaikan bahan yang tersedia dalam jumlah cukup. Aplikasi tidak membagi harga kemasan jika jumlahnya kurang.
2. Singkirkan setiap paket yang melampaui anggaran. Nilai nol sah, termasuk untuk masakan yang bahannya sudah lengkap.
3. Utamakan masakan tanpa belanja, lalu yang menggunakan paling banyak bahan yang dimiliki. Jika jumlahnya sama, pilih paket dengan harga tertinggi yang masih terjangkau. Aturan harga yang sama berlaku untuk pilihan beli.
4. Bandingkan biaya dan hitung sisa uang. Jika satu kategori tidak punya pilihan, tampilkan kekurangannya.

Biaya resep di [defaultRecipes.json](src/data/defaultRecipes.json) adalah estimasi untuk resep utuh. Nilai `costIdr`, `costUsd` dan `costGbp` disimpan dalam satuan mata uang utama untuk kompatibilitas, kemudian dinormalisasi oleh `recipePrice`. Filter anggaran melewati resep yang belum memiliki harga dalam mata uang yang dipilih. Aplikasi tidak mengonversi kurs secara otomatis.

## Privasi dan Gemini

Daerah dan bahasa disimpan melalui cookie dan penyimpanan browser. Data lama di `custom_recipes`, `my_recipes`, `dukun_chat` dan `dorm_chef_byok` tetap dikenali. Jika data daftar rusak, aplikasi membaca entri yang valid dan membuat cadangan lokal sebelum menulis ulang. Anggaran dan stok per daerah berlaku selama halaman terbuka. Menghapus data situs juga menghapus resep pribadi, riwayat dan cache luring.

Gemini mati saat halaman dibuka. Untuk memakai kunci server, salin [contoh konfigurasi](.env.example) ke `.env.local`, isi `GEMINI_API_KEY` dan jalankan ulang Vite. `GEMINI_MODEL` dapat disesuaikan dengan model yang tersedia di akun. Jangan gunakan awalan `VITE_` untuk rahasia. Di aplikasi, aktifkan tips Gemini melalui Pengaturan.

Pengguna juga dapat mengisi kunci pribadi. Secara bawaan kunci hanya berada di memori. Opsi simpan menaruhnya di localStorage tanpa enkripsi. Hindari pilihan ini di perangkat bersama. Kunci yang pernah disimpan perlu dipilih lagi setelah halaman dimuat ulang dan dapat dihapus di Pengaturan.

Saat fitur aktif, permintaan tips dapat meneruskan pertanyaan, potongan riwayat dan kunci yang dipakai melalui server aplikasi ke Google. Biaya penyedia bisa berlaku. Jangan masukkan rahasia ke dalam percakapan. Jika koneksi, kuota, kunci atau respons bermasalah, aplikasi menggunakan jawaban lokal. Service worker hanya menyimpan berkas statis aplikasi.

## Arsitektur

| Lokasi | Tanggung jawab |
| --- | --- |
| `src/features`, `src/ui`, `src/styles` | Layar React, kontrol bersama, tampilan responsif |
| `src/domain` | Perbandingan biaya, input, pencarian dan jawaban lokal |
| `src/hooks`, `src/storage` | Timer, preferensi, validasi dan penyimpanan |
| `src/services` | Permintaan HTTP dan validasi balasan |
| `server`, `api/chef.js`, `vite.config.js` | Handler bersama, adaptor produksi dan Vite, pembatas permintaan, Gemini |
| `scripts/offline.js` | Pembuatan service worker dan versi cache berdasarkan isi berkas setelah build |

`GET /api/chef` mengembalikan status layanan. `POST /api/chef` menerima JSON hingga 16 KiB. Mode `chat`, `gacha` dan `moderate` tetap tersedia. Klien lama mengirim `budget` dalam satuan utama, misalnya `2.85` untuk £2,85. Biaya numerik hasil perhitungan memakai satuan terkecil. Pilihan yang tidak terjangkau bernilai `null`. Contoh permintaan perbandingan lokal

```json
{ "mode": "gacha", "region": "jogja_solo", "lang": "id", "budget": 5000, "owned": ["egg-1"] }
```

Gemini memerlukan `allowAI: true` dan jenis permintaan yang sesuai. Pembatas bekerja per alamat dan proses selama 60 detik, dengan kuota terpisah untuk kunci server (5) dan pribadi (20). Permintaan yang melewati kuota tetap mendapat hasil lokal. Pada konfigurasi lintas instans, tambahkan pembatas bersama di gateway. Adaptor produksi menggunakan alamat dari Vercel jika tersedia dan valid. Alamat lain berbagi kelompok `unknown`.

Vite menjalankan adaptor lokal. Untuk hosting dengan API, sertakan fungsi di `api/chef.js` dan konfigurasi rahasia pada server. Dockerfile membangun situs statis Nginx di port 8080 dengan jawaban lokal. Jalur tersebut tidak menjalankan fungsi Gemini.

## Pengujian

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run test:smoke
```

ESLint gagal jika ada peringatan. Tes Node memeriksa batas harga seluruh daerah, dua bahasa, kompatibilitas data, timer, adaptor HTTP, kuota dan kegagalan penyedia. Tes browser membutuhkan Google Chrome lokal. Untuk Chromium bawaan Playwright, jalankan `npx.cmd playwright install chromium` lalu set `$env:CHROME_CHANNEL='chromium'`.

Smoke test membuka pratinjau produksi sementara, memeriksa lebar layar 320 hingga 1440 px, fokus keyboard, alur utama, konsol, audit otomatis axe dan pemuatan ulang saat luring. Jawaban penyedia disimulasikan agar tes tidak memerlukan kunci. Pemeriksaan visual dan uji pembaca layar tetap berguna. Skrip k6 opsional menguji beranda lokal pada port 4173 melalui `k6 run k6-test.js`.

## Lisensi

Kode menggunakan [MIT](LICENSE). Font Nunito, Caveat, DynaPuff dan Patrick Hand disajikan dari [public/fonts](public/fonts) bersama berkas lisensi masing-masing. Ikon menggunakan Lucide. Ilustrasi mangkuk mi berasal dari SVG proyek.
