# Sistem Pengumpulan Tugas (Next.js + Prisma + MySQL + S3)

Project scaffold for a student assignment submission system using:
- Next.js 15 (App Router)
- Prisma ORM (MySQL)
- NextAuth for authentication
- AWS S3 for file storage (presigned uploads/downloads)
- Tailwind CSS

Quick setup

1. Copy `.env.example` to `.env` and fill values for `DATABASE_URL`, AWS keys and `NEXTAUTH_SECRET`.
2. Install dependencies:

```powershell
cd c:\PengumpulanTugas
npm install
```

3. Generate Prisma client and run migration:

```powershell
npx prisma generate
npx prisma migrate dev --name init
```

4. Run dev server:

```powershell
npm run dev
```

Notes
- The `prisma/schema.prisma` contains models: `User`, `MataKuliah`, `Tugas`, `PengumpulanTugas`, `Nilai`.
- Authentication uses `next-auth` with a credentials provider and Prisma adapter. Passwords are hashed with `bcrypt`.
- File uploads are intended to use S3 presigned URLs – the server provides presigned PUT URLs and presigned GET for downloads.

Next steps after scaffold:
- Flesh out UI components in `app/` for Admin / Dosen / Mahasiswa workflows.
- Configure AWS S3 bucket CORS and permissions.
- Run tests and adapt any provider versions if NextAuth v5 APIs differ.
