const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Menjalankan query untuk memeriksa deadlineAt pada tabel Tugas...');

    const total = await prisma.$queryRawUnsafe(`SELECT COUNT(*)::int as count FROM "Tugas";`);
    const nullCount = await prisma.$queryRawUnsafe(`SELECT COUNT(*)::int as count FROM "Tugas" WHERE "deadlineAt" IS NULL;`);
    console.log(`Total baris di Tugas: ${total[0].count}`);
    console.log(`Baris dengan deadlineAt NULL: ${nullCount[0].count}`);

    const samples = await prisma.$queryRawUnsafe(`SELECT id, "deadlineAt", "createdAt" FROM "Tugas" ORDER BY id LIMIT 20;`);
    if (!samples || samples.length === 0) {
      console.log('Tidak ada baris ditemukan di tabel Tugas.');
      return;
    }
    console.table(samples);
  } catch (err) {
    console.error('Terjadi error saat menjalankan query:', err.message || err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
