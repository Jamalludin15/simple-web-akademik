const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main(){
  try{
    const cols = await prisma.$queryRawUnsafe(`SELECT column_name, is_nullable, data_type FROM information_schema.columns WHERE table_name='Tugas';`);
    console.table(cols);
  }catch(e){
    console.error(e);
  }finally{await prisma.$disconnect();}
}
main();
