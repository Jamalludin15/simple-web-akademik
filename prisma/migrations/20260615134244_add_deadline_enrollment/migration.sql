/*
  Warnings:

  - You are about to drop the column `dueDate` on the `Tugas` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "MataKuliah" ADD COLUMN     "dosenId" INTEGER;

-- Add `deadlineAt` as nullable so existing rows are preserved. We'll backfill from `dueDate` if present.
-- Do NOT drop `dueDate` here to avoid data loss; drop later in a separate migration after backfill.
ALTER TABLE "Tugas" ADD COLUMN "deadlineAt" TIMESTAMP(3);

-- Backfill `deadlineAt` from existing `dueDate` values where available.
-- If your database uses a different timezone or format, adjust accordingly.
UPDATE "Tugas" SET "deadlineAt" = "dueDate" WHERE "deadlineAt" IS NULL AND "dueDate" IS NOT NULL;

-- CreateTable
CREATE TABLE "Enrollment" (
    "id" SERIAL NOT NULL,
    "mataKuliahId" INTEGER NOT NULL,
    "mahasiswaId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Enrollment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Enrollment_mataKuliahId_mahasiswaId_key" ON "Enrollment"("mataKuliahId", "mahasiswaId");

-- AddForeignKey
ALTER TABLE "MataKuliah" ADD CONSTRAINT "MataKuliah_dosenId_fkey" FOREIGN KEY ("dosenId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enrollment" ADD CONSTRAINT "Enrollment_mataKuliahId_fkey" FOREIGN KEY ("mataKuliahId") REFERENCES "MataKuliah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enrollment" ADD CONSTRAINT "Enrollment_mahasiswaId_fkey" FOREIGN KEY ("mahasiswaId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
