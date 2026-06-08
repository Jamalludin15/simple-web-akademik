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
    const data = await prisma.pengumpulanTugas.findMany({ where: { studentId: user.id }, include: { tugas: true, student: true, nilai: true } })
    return NextResponse.json(data)
  }

  // Dosen/admin: return all submissions (can filter by query params on the client later)
  const data = await prisma.pengumpulanTugas.findMany({ include: { tugas: true, student: true, nilai: true } })
  return NextResponse.json(data)
}

export async function POST(req: Request) {
  const session = (await getServerSession(authOptions as any)) as any
  if (!session || !session.user?.email) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  const body = await req.json()
  const { tugasId, fileKey } = body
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
