import { NextResponse } from 'next/server'
import prisma from '../../../lib/prisma'
import { getServerSession } from 'next-auth'
import authOptions from '../../../lib/auth'

export async function GET() {
  const data = await prisma.tugas.findMany({ include: { mataKuliah: true, createdBy: true } })
  return NextResponse.json(data)
}

export async function POST(req: Request) {
  const session = (await getServerSession(authOptions as any)) as any
  if (!session || !session.user?.email) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  if (user.role !== 'DOSEN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { judul, deskripsi, dueDate, mataKuliahId, fileUrl } = body
  const created = await prisma.tugas.create({ data: { judul, deskripsi, dueDate: new Date(dueDate), mataKuliahId, fileUrl, createdById: user.id } })
  return NextResponse.json(created)
}

export async function PUT(req: Request) {
  const session = (await getServerSession(authOptions as any)) as any
  if (!session || !session.user?.email) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  if (user.role !== 'DOSEN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { id, judul, deskripsi, dueDate, fileUrl } = body
  const updated = await prisma.tugas.update({ where: { id }, data: { judul, deskripsi, dueDate: new Date(dueDate), fileUrl } })
  return NextResponse.json(updated)
}

export async function DELETE(req: Request) {
  const session = (await getServerSession(authOptions as any)) as any
  if (!session || !session.user?.email) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  if (user.role !== 'DOSEN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const id = Number(searchParams.get('id'))
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  await prisma.tugas.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
