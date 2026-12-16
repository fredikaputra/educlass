# EduClass

![Live Demo - Sedang Disiapkan](https://img.shields.io/badge/Live%20Demo-Sedang%20Disiapkan-eab308?style=for-the-badge)

> **Catatan Live Demo:** Live demo sementara belum dapat diakses karena ada kendala pada Cloudflare Quick Tunnel [cloudflare/cloudflared#1835](https://github.com/cloudflare/cloudflared/issues/1835).

*Aplikasi web untuk mengelola kelas, tugas kuliah, dan penilaian secara online.*

## Fitur Utama

### Untuk Dosen

* **Buat Kelas & Kode Gabung:** Dosen bisa membuat kelas baru dan otomatis mendapatkan kode unik 6 huruf/angka untuk dibagikan ke mahasiswa.

* **Buat Tugas & Kriteria Penilaian:** Dosen bisa membuat tugas lengkap dengan tenggat waktu (*deadline*), maksimal nilai poin, dan poin-poin penilaian (rubrik).

* **Pantau Pengumpulan Mahasiswa:** Dosen bisa langsung melihat siapa saja mahasiswa yang sudah mengumpulkan, terlambat, belum mengumpulkan, atau sudah dinilai.

* **Beri Nilai & Komentar:** Dosen bisa membuka file PDF mahasiswa langsung di aplikasi, memberi nilai untuk tiap poin kriteria (nilai akhir otomatis dihitung), dan menulis catatan masukan.

### Untuk Mahasiswa

* **Gabung Kelas dengan Cepat:** Mahasiswa cukup memasukkan kode 6 karakter dari dosen untuk masuk ke kelas.

* **Pengingat Google Calendar:** Ada tombol sekali klik untuk menyimpan jadwal *deadline* tugas langsung ke Google Calendar.

* **Kumpul Tugas PDF:** Mahasiswa bisa mengunggah tugas dalam format PDF. Selama belum dinilai dosen, mahasiswa masih bisa mengunggah ulang file revisi (file lama akan otomatis terhapus agar tidak memenuhi penyimpanan).

* **Lihat Rincian Nilai:** Mahasiswa bisa melihat nilai akhir, rincian nilai per poin kriteria, serta komentar dari dosen.

## Teknologi yang Digunakan

* **Tampilan & Aplikasi Utama:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS

* **Database:** MySQL dengan Prisma ORM

* **Login & Penyimpanan File:** Supabase Auth dan Supabase Storage

* **Pengujian (*Testing*):** Vitest

## Database

Aplikasi ini memakai 5 tabel utama di MySQL:

* **`User`**: Menyimpan data pengguna (nama, email, dan peran sebagai Dosen atau Mahasiswa).

* **`Course`**: Menyimpan data mata kuliah dan kode unik 6 karakter untuk bergabung.

* **`Enrollment`**: Mencatat mahasiswa mana saja yang tergabung di suatu kelas.

* **`Assignment`**: Menyimpan informasi tugas.

* **`Submission`**: Mencatat info file yang dikumpulkan mahasiswa, nilai, dan komentar dari dosen.