# EduClass

![Live Demo - Sedang Disiapkan](https://img.shields.io/badge/Live%20Demo-Sedang%20Disiapkan-eab308?style=for-the-badge)

> **Catatan Live Demo:** Live demo sementara belum bisa diakses karena ada kendala di Cloudflare Quick Tunnel ([cloudflare/cloudflared#1835](https://github.com/cloudflare/cloudflared/issues/1835)).

Aplikasi web untuk mengelola kelas, mengumpulkan tugas PDF, dan memberi nilai pakai rubrik.

## Tentang Proyek

**EduClass** dipakai oleh **Dosen** dan **Mahasiswa** untuk urusan kelas dan tugas. Dosen bisa membuat kelas dengan kode gabung 6 karakter, membuat tugas lengkap dengan rubrik penilaian dan link pengingat Google Calendar, lalu membuka file PDF dan memberi nilai langsung di aplikasi. Mahasiswa cukup masuk kelas pakai kode, upload tugas PDF, lalu melihat nilai dan catatan dari dosen.

## Fitur Utama

### Dosen

- **Kelola Kelas & Kode Gabung:** Buat mata kuliah baru dengan kode gabung unik 6 karakter. Kode bisa disalin, dinonaktifkan, atau diganti dengan kode baru.
- **Buat Tugas & Rubrik:** Isi judul, instruksi, batas waktu, nilai maksimal, dan daftar kriteria penilaian dengan bobot yang sama.
- **Pantau Pengumpulan:** Lihat daftar semua mahasiswa yang terdaftar beserta status tugasnya: _Sudah Dinilai_, _Terlambat_, _Sudah Mengumpulkan_, atau _Belum Mengumpulkan_.
- **Preview PDF & Penilaian:** Buka file PDF mahasiswa langsung di panel penilaian atau di tab baru.

### Mahasiswa

- **Gabung Kelas:** Masukkan kode 6 karakter dari dosen untuk langsung terdaftar di mata kuliah.
- **Pengingat Google Calendar:** Klik link di kartu atau halaman detail tugas untuk menyimpan jadwal deadline ke Google Calendar.
- **Upload & Revisi Tugas PDF:** Upload file PDF maksimal `10 MB`beserta catatan tambahan kalau perlu. Selama belum dinilai dosen, file masih bisa diupload ulang dan file lama di Supabase Storage otomatis terhapus.
- **Lihat Nilai & Catatan:** Lihat nilai akhir, skor per kriteria rubrik, dan catatan dari dosen setelah tugas dinilai.

## Tech stack

- **Framework & UI:** Next.js 16 (App Router + Turbopack), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Database & ORM:** MySQL 8+ dengan Prisma ORM 7
- **Auth & Storage:** Supabase Auth dan Supabase Storage privat
- **Validasi:** Zod v4
- **Toolchain & Testing:** Vite+, Vitest 5, Testing Library, Oxlint, Oxfmt

## Database & ERD

Skema database ada di `prisma/schema.prisma` dan memakai 5 tabel utama di MySQL:

- **`User`**: Data pengguna (`id` diambil dari UUID Supabase Auth, `email`, `fullName`, dan `role`: `LECTURER` atau `STUDENT`).
- **`Course`**: Data mata kuliah dan `joinCode` unik 6 karakter (`nullable`).
- **`Enrollment`**: Daftar mahasiswa yang terdaftar di suatu kelas (`@@unique([courseId, studentId])`).
- **`Assignment`**: Detail tugas, `maxScore`, daftar kriteria di `rubricJson`, dan `dueDate`.
- **`Submission`**: Info file PDF (`fileUrl`, `fileName`), catatan mahasiswa, skor, `rubricScoresJson`, catatan dosen (`feedback`), `submittedAt`, dan `gradedAt` (`@@unique([assignmentId, studentId])`).

```mermaid
erDiagram
  User ||--o{ Course : teaches
  User ||--o{ Enrollment : enrolls
  Course ||--o{ Enrollment : has
  Course ||--o{ Assignment : contains
  Assignment ||--o{ Submission : receives
  User ||--o{ Submission : submits

  User {
    string id PK
    string email UK
    string fullName
    enum role "LECTURER or STUDENT"
    datetime createdAt
  }

  Course {
    string id PK
    string title
    string code
    string joinCode UK "nullable"
    text description "nullable"
    string lecturerId FK
    datetime createdAt
  }

  Enrollment {
    string id PK
    string courseId FK
    string studentId FK
    datetime enrolledAt
  }

  Assignment {
    string id PK
    string courseId FK
    string title
    text instructions
    int maxScore
    json rubricJson
    datetime dueDate
    datetime createdAt
  }

  Submission {
    string id PK
    string assignmentId FK
    string studentId FK
    string fileUrl
    string fileName
    text notes "nullable"
    int score "nullable"
    json rubricScoresJson "nullable"
    text feedback "nullable"
    datetime submittedAt
    datetime gradedAt "nullable"
  }
```

<details>
<summary>Ekspor DBML untuk dbdiagram.io</summary>

```dbml
Enum UserRole {
  LECTURER
  STUDENT
}

Table User {
  id varchar(36) [pk]
  email varchar(255) [unique, not null]
  fullName varchar(255) [not null]
  role UserRole [not null]
  createdAt datetime [not null, default: `now()`]
}

Table Course {
  id varchar(36) [pk]
  title varchar(255) [not null]
  code varchar(50) [not null]
  joinCode varchar(6) [unique]
  description text
  lecturerId varchar(36) [not null, ref: > User.id]
  createdAt datetime [not null, default: `now()`]
}

Table Enrollment {
  id varchar(36) [pk]
  courseId varchar(36) [not null, ref: > Course.id]
  studentId varchar(36) [not null, ref: > User.id]
  enrolledAt datetime [not null, default: `now()`]

  Indexes {
    (courseId, studentId) [unique]
  }
}

Table Assignment {
  id varchar(36) [pk]
  courseId varchar(36) [not null, ref: > Course.id]
  title varchar(255) [not null]
  instructions text [not null]
  maxScore int [not null, default: 100]
  rubricJson json [not null]
  dueDate datetime [not null]
  createdAt datetime [not null, default: `now()`]
}

Table Submission {
  id varchar(36) [pk]
  assignmentId varchar(36) [not null, ref: > Assignment.id]
  studentId varchar(36) [not null, ref: > User.id]
  fileUrl varchar(500) [not null]
  fileName varchar(255) [not null]
  notes text
  score int
  rubricScoresJson json
  feedback text
  submittedAt datetime [not null, default: `now()`]
  gradedAt datetime

  Indexes {
    (assignmentId, studentId) [unique]
  }
}
```

</details>

## Cara Menjalankan di Lokal

### Yang Dibutuhkan

- [Vite+ CLI (`vp`)](https://viteplus.dev/guide/)
- Server MySQL 8+ yang sudah aktif
- Proyek Supabase (untuk Auth dan Storage)

### 1. Install Dependensi

```bash
vp install
```

### 2. Atur Environment Variables

Salin `.env.example` menjadi `.env`, lalu isi konfigurasi MySQL dan Supabase:

```bash
cp .env.example .env
```

Variabel yang perlu diisi:

- `DATABASE_URL`: Connection string MySQL (contoh: `mysql://USER:PASSWORD@127.0.0.1:3306/educlass?allowPublicKeyRetrieval=true`)
- `NEXT_PUBLIC_SUPABASE_URL`: URL proyek Supabase
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Publishable / anon key Supabase
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key Supabase (dipakai di server saja untuk seed data dan kelola file di bucket privat `submissions`)
- `APP_URL`: URL aplikasi lokal (`http://localhost:3000`)

### 3. Buat Bucket di Supabase Storage

Buat bucket privat bernama **`submissions`** lewat Dashboard Supabase atau Storage API:

- **Nama / ID bucket:** `submissions`
- **Public access:** `false` (privat)
- **File size limit:** `10485760` (`10 MB`)
- **Allowed MIME types:** `application/pdf`

> Tidak perlu membuat policy RLS terbuka di `storage.objects`, karena semua proses upload, hapus file lama, dan buat signed URL dijalankan di server lewat `createAdminClient()` setelah akses dicek di MySQL.

### 4. Generate Prisma, Sinkronkan Skema & Seed Data

```bash
vp exec prisma generate
vp exec prisma db push
# Atau pakai migrate kalau ingin mencatat file migrasi SQL:
# vp exec prisma migrate dev
vp run db:seed
```

Skrip seed (`prisma/seed.ts`, otomatis ditolak jika `NODE_ENV=production`) akan membuat 4 akun contoh di Supabase Auth dan MySQL dengan password `password`:

| Peran       | Email                       |
| :---------- | :-------------------------- |
| Dosen       | `lecturer@example.com`      |
| Mahasiswa 1 | `student.one@example.com`   |
| Mahasiswa 2 | `student.two@example.com`   |
| Mahasiswa 3 | `student.three@example.com` |

### 5. Jalankan Server, Test & Build

```bash
# Jalankan server development (http://localhost:3000)
vp run dev

# Jalankan semua unit & component test (Vitest)
vp test

# Cek linter
vp lint

# Cek build produksi
vp run build
```
