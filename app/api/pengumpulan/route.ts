import { NextResponse } from 'next/server'
import prisma from '../../../lib/prisma'
import { getServerSession } from 'next-auth'
import authOptions from '../../../lib/auth'

export async function GET() {
  // Authenticate
  const session = (await getServerSession(authOptions as any)) as any
  if (!session || !session.user?.email) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const isDosen = user.role === 'DOSEN' || user.role === 'ADMIN'
  // If mahasiswa, only return their own submissions
  if (!isDosen) {
    const data = await prisma.pengumpulanTugas.findMany({ where: { studentId: user.id }, include: { tugas: { include: { mataKuliah: true } }, student: true, nilai: true } })
    return NextResponse.json(data)
  }

  // Dosen/admin: for Dosen, only return submissions for mata kuliah they teach
  if (user.role === 'DOSEN') {
    const data = await prisma.pengumpulanTugas.findMany({ where: { tugas: { mataKuliah: { dosenId: user.id } } }, include: { tugas: { include: { mataKuliah: true } }, student: true, nilai: true } })
    return NextResponse.json(data)
  }

  // Admin: return all submissions
  const data = await prisma.pengumpulanTugas.findMany({ include: { tugas: { include: { mataKuliah: true } }, student: true, nilai: true } })
  return NextResponse.json(data)
}

export async function POST(req: Request) {
  const session = (await getServerSession(authOptions as any)) as any
  if (!session || !session.user?.email) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  const body = await req.json()
  const { tugasId, fileKey } = body
  // check tugas deadline
  const tugas = await prisma.tugas.findUnique({ where: { id: tugasId } })
  if (!tugas) return NextResponse.json({ error: 'Tugas tidak ditemukan' }, { status: 404 })
  if (tugas.deadlineAt && new Date() > tugas.deadlineAt) {
    return NextResponse.json({ error: 'Batas waktu pengumpulan tugas telah berakhir.' }, { status: 400 })
  }

  const created = await prisma.pengumpulanTugas.create({ data: { tugasId, studentId: user.id, fileUrl: fileKey } })
  return NextResponse.json(created)
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = Number(searchParams.get('id'))
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  await prisma.pengumpulanTugas.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
