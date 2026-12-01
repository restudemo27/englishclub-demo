# Demo English Club Hub

Ini **versi demo** English Club Hub untuk dicoba atau ditunjukkan kepada orang lain: kepala sekolah, guru, atau calon anggota.

- Tampilan dan fitur sama persis dengan aplikasi asli versi 1.1.
- Demo **tidak terhubung** ke Google Sheets, Google Drive, Apps Script, atau server sekolah.
- Semua nama siswa, nilai, foto, dan prestasi adalah **contoh**.
- Setiap orang yang membuka demo memakai salinan datanya sendiri di browser masing-masing. Satu pengunjung tidak bisa mengubah data pengunjung lain.

---

## Akun demo

Kata sandi semua akun: **`Belajar2026`**

| Peran | Username | Nama contoh |
|---|---|---|
| Siswa | `demo.siswa` | Raka Aditya, kelas XI-A |
| Pembina | `demo.pembina` | Rina Kartika, S.Pd. |
| Admin | `demo.admin` | Admin Demo |

Ada 17 siswa contoh lain dengan kata sandi yang sama, misalnya `nadia.putri` dan `fajar.nugraha`.

Tidak perlu mengetik apa pun. Klik tombol **DEMO · Akun demo** di pojok kiri bawah, lalu klik **Masuk** pada akun yang ingin dicoba. Tombol yang sama dipakai untuk berganti akun.

---

## Yang bisa dicoba

**Sebagai Siswa (`demo.siswa`)**
- Tandai kosakata hari ini sebagai sudah dipelajari dan dapatkan +5 XP.
- Kerjakan kuis **Present Perfect Challenge**.
- Kirim tantangan speaking hari ini **Say It in English: Giving Directions**. Rekam suara langsung atau unggah berkas audio.
- Perbaiki tugas **My Dream Job** sesuai catatan Pembina.
- Lihat Leaderboard, Badge, dan Digital Library. Leo si bunglon ikut bereaksi saat Anda mendapat XP.

**Sebagai Pembina (`demo.pembina`)**
- Buka **Pemeriksaan Tugas**: ada belasan tugas menunggu nilai, termasuk rekaman suara yang bisa diputar.
- Beri nilai dengan rubrik, tulis feedback, lalu lihat XP siswa bertambah.
- Buat tantangan, kuis, materi, atau pengumuman baru.
- Buka **Laporan**, lalu cetak atau unduh CSV.

**Sebagai Admin (`demo.admin`)**
- Ubah warna, logo, slide foto, dan video di **Pengaturan Aplikasi**.
- Buat akun baru atau impor daftar anggota dari CSV.
- Lihat **Log Aktivitas**.

Bila ingin mengulang dari awal, klik **DEMO · Akun demo → Reset data demo**.

---

## Cara memasang demo di GitHub Pages

Demo ini sebaiknya dipasang di **repository terpisah** dari aplikasi asli, misalnya `english-club-demo`.

1. Buat akun di https://github.com bila belum punya, lalu verifikasi email.
2. Buka https://github.com/new. Isi nama repository (contoh: `english-club-demo`), pilih **Public**, **jangan** centang "Add a README file", lalu klik **Create repository**.
3. Ekstrak `english-club-hub-demo.zip` di komputer. Buka folder hasil ekstraksi sampai terlihat `index.html`, folder `css`, `js`, dan `demo`.
4. Di halaman repository yang baru, klik tautan **uploading an existing file**.
5. Pilih **semua isi** folder tersebut (bukan folder induknya), lalu **seret** ke area unggah di GitHub. Pastikan folder `css`, `js`, dan `demo` ikut terseret sebagai folder. Klik **Commit changes**.
   > Seret foldernya langsung. Jangan memakai tombol "choose your files", karena berkas di dalam folder akan tercampur jadi satu dan tampilan demo rusak.
6. Berkas `.nojekyll` sering tidak terlihat di Windows karena termasuk berkas tersembunyi. Bila di GitHub tidak ada, klik **Add file → Create new file**, beri nama `.nojekyll`, biarkan isinya kosong, lalu klik **Commit changes**.
7. Buka **Settings → Pages**. Pada **Source** pilih **Deploy from a branch**, branch **main**, folder **/ (root)**, lalu klik **Save**. Centang juga **Enforce HTTPS** agar fitur rekam suara bisa dipakai.
8. Tunggu 1–2 menit. Alamat demo menjadi:
   `https://<username-github>.github.io/<nama-repository>/`

**Cek hasilnya.** Halaman utama harus menampilkan slide ilustrasi, video contoh, dan tombol **DEMO** di pojok kiri bawah. Bila tampilan polos tanpa warna, berarti folder `css`/`js` tidak ikut terunggah sebagai folder. Ulangi langkah 5.

### Menjalankan di komputer sendiri (opsional)

Demo tidak bisa dibuka dengan klik dua kali `index.html`. Jalankan server kecil dari folder demo:

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000` di Chrome atau Edge.

---

## Batasan demo

- **Data hanya tersimpan di browser tempat demo dibuka.** Perangkat atau browser lain akan menampilkan data awal.
- **Tidak terhubung ke database atau layanan asli.** Tidak ada data yang dikirim ke Google maupun ke sekolah.
- **Rekaman suara dan berkas** hanya disimpan di browser ini. Rekaman suara di data contoh dibuat dengan suara sintetis.
- **Foto slide dan foto Pembina** berupa ilustrasi. Video profil sekolah juga hanya contoh.
- **Laporan PDF** dibuka lewat dialog cetak browser. Pilih "Simpan sebagai PDF".
- **Impor dari Google Sheets** tidak tersedia di demo. Impor CSV tetap bisa dicoba.
- **Data otomatis kembali ke awal** bila demo tidak dibuka lebih dari 7 hari di browser yang sama. Tanggal di data contoh selalu menyesuaikan hari ini.
- **Jangan memasukkan data asli** seperti nama lengkap siswa sungguhan atau nomor WhatsApp.

Demo aman dipasang di akun GitHub yang sama dengan aplikasi asli. Penyimpanan browser demo dipisahkan dari aplikasi asli, jadi data keduanya tidak tercampur. Halaman demo juga ditandai agar tidak muncul di hasil pencarian Google.

---

## Isi folder

| Berkas | Fungsi |
|---|---|
| `index.html`, `css/`, `js/` | Tampilan aplikasi, sama dengan versi asli |
| `js/config.js` | Penanda mode demo. Alamatnya sengaja palsu dan tidak menuju ke server mana pun. |
| `js/demo.js` | Mesin demo: menjalankan logika aplikasi di browser, menyimpan data contoh, menampilkan panel akun |
| `demo/backend.txt` | Salinan logika server aplikasi (dijalankan di browser) |
| `demo/data-awal.json` | Data contoh: 18 siswa, ±4 minggu kegiatan, tugas, kuis, XP, badge |
| `demo/media/` | Ilustrasi slide, video contoh, dan audio contoh |
| `.nojekyll` | Agar GitHub Pages menyajikan semua berkas apa adanya |
