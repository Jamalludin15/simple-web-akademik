import { NextResponse } from 'next/server'
import prisma from '../../../lib/prisma'
import { getServerSession } from 'next-auth'
import authOptions from '../../../lib/auth'

export async function GET(req: Request) {
  // Prefer using req.url for query params (available in App Router routes)
  try {
    const url = req?.url ? new URL(req.url) : null
    if (url) {
      const id = url.searchParams.get('id')
      if (id) {
        const tugas = await prisma.tugas.findUnique({ where: { id: Number(id) }, include: { mataKuliah: true, createdBy: true } })
        return NextResponse.json(tugas)
      }
    }
  } catch (e) {
    // ignore and fall back to listing
  }

  // Role-based listing: Dosen only sees tugas for mata kuliah they teach; Mahasiswa sees tugas for mata kuliah they are enrolled in; Admin sees all
  try {
    const session = (await getServerSession(authOptions as any)) as any
    if (!session || !session.user) {
      const data = await prisma.tugas.findMany({ include: { mataKuliah: true, createdBy: true } })
      return NextResponse.json(data)
    }

    const role = session.user.role
    const userEmail = session.user.email
    const user = await prisma.user.findUnique({ where: { email: userEmail } })
    if (!user) return NextResponse.json([], { status: 200 })

    if (role === 'DOSEN') {
      const data = await prisma.tugas.findMany({ where: { mataKuliah: { dosenId: user.id } }, include: { mataKuliah: true, createdBy: true } })
      return NextResponse.json(data)
    }

    if (role === 'MAHASISWA') {
      const data = await prisma.tugas.findMany({ where: { mataKuliah: { peserta: { some: { mahasiswaId: user.id } } } }, include: { mataKuliah: true, createdBy: true } })
      return NextResponse.json(data)
    }

    const data = await prisma.tugas.findMany({ include: { mataKuliah: true, createdBy: true } })
    return NextResponse.json(data)
  } catch (err) {
    console.error(err)
    const data = await prisma.tugas.findMany({ include: { mataKuliah: true, createdBy: true } })
    return NextResponse.json(data)
  }
}

export async function POST(req: Request) {
  const session = (await getServerSession(authOptions as any)) as any
  if (!session || !session.user?.email) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  if (user.role !== 'DOSEN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { judul, deskripsi, deadlineAt, mataKuliahId, fileUrl } = body
  // ensure the dosen is assigned to the mataKuliah
  const mk = await prisma.mataKuliah.findUnique({ where: { id: Number(mataKuliahId) } })
  if (!mk) return NextResponse.json({ error: 'Mata kuliah tidak ditemukan' }, { status: 404 })
  if (mk.dosenId !== user.id) return NextResponse.json({ error: 'Anda tidak memiliki akses untuk membuat tugas pada mata kuliah ini' }, { status: 403 })

  const created = await prisma.tugas.create({ data: { judul, deskripsi, deadlineAt: new Date(deadlineAt), mataKuliahId, fileUrl, createdById: user.id } })
  return NextResponse.json(created)
}

export async function PUT(req: Request) {
  const session = (await getServerSession(authOptions as any)) as any
  if (!session || !session.user?.email) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  if (user.role !== 'DOSEN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { id, judul, deskripsi, deadlineAt, fileUrl } = body
  // ensure the tugas belongs to a mata kuliah the dosen is assigned to
  const tugasRow = await prisma.tugas.findUnique({ where: { id } , include: { mataKuliah: true } })
  if (!tugasRow) return NextResponse.json({ error: 'Tugas tidak ditemukan' }, { status: 404 })
  if (tugasRow.mataKuliah.dosenId !== user.id) return NextResponse.json({ error: 'Anda tidak memiliki akses untuk mengubah tugas ini' }, { status: 403 })

  const updated = await prisma.tugas.update({ where: { id }, data: { judul, deskripsi, deadlineAt: new Date(deadlineAt), fileUrl } })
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
  // ensure the tugas belongs to a mata kuliah the dosen is assigned to
  const tugasRow = await prisma.tugas.findUnique({ where: { id }, include: { mataKuliah: true } })
  if (!tugasRow) return NextResponse.json({ error: 'Tugas tidak ditemukan' }, { status: 404 })
  if (tugasRow.mataKuliah.dosenId !== user.id) return NextResponse.json({ error: 'Anda tidak memiliki akses untuk menghapus tugas ini' }, { status: 403 })
  await prisma.tugas.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
