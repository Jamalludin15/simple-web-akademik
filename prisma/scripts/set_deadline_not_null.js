const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Menetapkan kolom deadlineAt menjadi NOT NULL...');
    await prisma.$executeRawUnsafe(`ALTER TABLE "Tugas" ALTER COLUMN "deadlineAt" SET NOT NULL;`);
    console.log('Berhasil menjalankan ALTER TABLE SET NOT NULL. Memverifikasi...');
    const nullCount = await prisma.$queryRawUnsafe(`SELECT COUNT(*)::int as count FROM "Tugas" WHERE "deadlineAt" IS NULL;`);
    console.log(`Baris dengan deadlineAt NULL setelah perubahan: ${nullCount[0].count}`);
  } catch (err) {
    console.error('Gagal menjalankan ALTER TABLE:', err.message || err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
