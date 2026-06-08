const bcrypt = require('bcrypt')
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const password = await bcrypt.hash('password123', 10)

  const users = [
    { name: 'Admin', email: 'admin@example.com', password, role: 'ADMIN' },
    { name: 'Dosen', email: 'dosen@example.com', password, role: 'DOSEN' },
    { name: 'Mahasiswa', email: 'mhs@example.com', password, role: 'MAHASISWA' }
  ]

  for (const u of users) {
    const exists = await prisma.user.findUnique({ where: { email: u.email } })
    if (!exists) {
      await prisma.user.create({ data: u })
      console.log('Created', u.email)
    } else {
      console.log('Exists', u.email)
    }
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
