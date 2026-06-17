const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

function emailFromName(name) {
  return `${name.replace(/\s+/g, '').toLowerCase()}@gmail.com`;
}

async function main() {
  const defaultPassword = 'password123';
  const hashed = await bcrypt.hash(defaultPassword, 10);

  // Admin
  const adminEmail = 'admin@gmail.com';
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: 'Admin' , password: hashed, role: 'ADMIN' },
    create: { name: 'Admin', email: adminEmail, password: hashed, role: 'ADMIN' }
  });

  // Example Dosen
  const dosenNames = ['Budi', 'Siti'];
  for (const name of dosenNames) {
    const email = emailFromName(name);
    await prisma.user.upsert({
      where: { email },
      update: { name, password: hashed, role: 'DOSEN' },
      create: { name, email, password: hashed, role: 'DOSEN' }
    });
  }

  // Example Mahasiswa
  const mhsNames = ['Jamal', 'Rina', 'Andi'];
  for (const name of mhsNames) {
    const email = emailFromName(name);
    await prisma.user.upsert({
      where: { email },
      update: { name, password: hashed, role: 'MAHASISWA' },
      create: { name, email, password: hashed, role: 'MAHASISWA' }
    });
  }

  // Example MataKuliah created by Admin and assigned to a Dosen
  const dosen = await prisma.user.findFirst({ where: { role: 'DOSEN' } });
  const admin = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (dosen && admin) {
    const mk = await prisma.mataKuliah.upsert({
      where: { kode: 'MK001' },
      update: { nama: 'Pemrograman Dasar', deskripsi: 'Intro to programming', dosenId: dosen.id, createdById: admin.id },
      create: { kode: 'MK001', nama: 'Pemrograman Dasar', deskripsi: 'Intro to programming', dosenId: dosen.id, createdById: admin.id }
    });

    // enroll two mahasiswa
    const mahasiswaList = await prisma.user.findMany({ where: { role: 'MAHASISWA' }, take: 2 });
    for (const m of mahasiswaList) {
      await prisma.enrollment.upsert({
        where: { mataKuliahId_mahasiswaId: { mataKuliahId: mk.id, mahasiswaId: m.id } },
        update: {},
        create: { mataKuliahId: mk.id, mahasiswaId: m.id }
      }).catch(()=>{});
    }
  }

  console.log('Seed data created/updated.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
