const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Mengetahui jumlah baris dengan deadlineAt NULL...');
    const nullCount = await prisma.$queryRawUnsafe(`SELECT COUNT(*)::int as count FROM "Tugas" WHERE "deadlineAt" IS NULL;`);
    const toFix = nullCount[0].count;
    console.log(`Baris dengan deadlineAt NULL: ${toFix}`);

    if (toFix === 0) {
      console.log('Tidak ada yang perlu di-backfill.');
      return;
    }

    console.log('Melakukan backfill: set deadlineAt = createdAt + 7 days untuk baris yang NULL...');
    const res = await prisma.$executeRawUnsafe(`UPDATE "Tugas" SET "deadlineAt" = "createdAt" + interval '7 days' WHERE "deadlineAt" IS NULL;`);
    console.log(`Baris yang diupdate: ${res}`);

    const afterNull = await prisma.$queryRawUnsafe(`SELECT COUNT(*)::int as count FROM "Tugas" WHERE "deadlineAt" IS NULL;`);
    console.log(`Baris dengan deadlineAt NULL setelah backfill: ${afterNull[0].count}`);

    const samples = await prisma.$queryRawUnsafe(`SELECT id, "deadlineAt", "createdAt" FROM "Tugas" ORDER BY id LIMIT 20;`);
    console.table(samples);
  } catch (err) {
    console.error('Error saat backfill:', err.message || err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
