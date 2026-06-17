const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main(){
  try{
    console.log('Mencoba menghapus kolom dueDate dari tabel Tugas (jika ada)...');
    await prisma.$executeRawUnsafe(`ALTER TABLE "Tugas" DROP COLUMN IF EXISTS "dueDate";`);
    console.log('Selesai.');
  }catch(e){
    console.error('Gagal menghapus dueDate:', e.message || e);
  }finally{await prisma.$disconnect();}
}

main();
