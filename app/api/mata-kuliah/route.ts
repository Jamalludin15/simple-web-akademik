import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import authOptions from '../../../lib/auth'
import prisma from '../../../lib/prisma'

export async function GET(req: Request) {
  const session = (await getServerSession(authOptions as any)) as any
  // If no session, return all mata kuliah (public)
  try {
    if (!session || !session.user) {
      const data = await prisma.mataKuliah.findMany({ include: { dosen: true, peserta: { include: { mahasiswa: true } } } })
      return NextResponse.json(data)
    }

    const role = session.user.role
    const userEmail = session.user.email
    const user = await prisma.user.findUnique({ where: { email: userEmail } })
    if (!user) return NextResponse.json([], { status: 200 })

    if (role === 'DOSEN') {
      const data = await prisma.mataKuliah.findMany({ where: { dosenId: user.id }, include: { dosen: true, peserta: { include: { mahasiswa: true } } } })
      return NextResponse.json(data)
    }

    if (role === 'MAHASISWA') {
      const data = await prisma.mataKuliah.findMany({ where: { peserta: { some: { mahasiswaId: user.id } } }, include: { dosen: true, peserta: { include: { mahasiswa: true } } } })
      return NextResponse.json(data)
    }

    // ADMIN or others
    const data = await prisma.mataKuliah.findMany({ include: { dosen: true, peserta: { include: { mahasiswa: true } } } })
    return NextResponse.json(data)
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Gagal mengambil mata kuliah' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const session = (await getServerSession(authOptions as any)) as any
    if (!session || !session.user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const body = await req.json()
    const { kode, nama, deskripsi, dosenId, pesertaIds } = body

    const created = await prisma.mataKuliah.create({ data: { kode, nama, deskripsi, dosenId: dosenId ?? null, createdById: Number(session.user.id) } })

    if (Array.isArray(pesertaIds) && pesertaIds.length > 0) {
      const rows = pesertaIds.map((mid: any) => ({ mataKuliahId: created.id, mahasiswaId: Number(mid) }))
      await prisma.enrollment.createMany({ data: rows, skipDuplicates: true })
    }

    const result = await prisma.mataKuliah.findUnique({ where: { id: created.id }, include: { dosen: true, peserta: { include: { mahasiswa: true } } } })
    return NextResponse.json(result)
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Gagal membuat mata kuliah' }, { status: 500 })
  }
}

export async function PUT(req: Request) {
  try {
    const session = (await getServerSession(authOptions as any)) as any
    if (!session || !session.user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const body = await req.json()
    const { id, kode, nama, deskripsi, dosenId, pesertaIds } = body
    const updated = await prisma.mataKuliah.update({ where: { id }, data: { kode, nama, deskripsi, dosenId: dosenId ?? null } })

    if (Array.isArray(pesertaIds)) {
      // replace enrollments
      await prisma.enrollment.deleteMany({ where: { mataKuliahId: id } })
      if (pesertaIds.length > 0) {
        const rows = pesertaIds.map((mid: any) => ({ mataKuliahId: id, mahasiswaId: Number(mid) }))
        await prisma.enrollment.createMany({ data: rows, skipDuplicates: true })
      }
    }

    const result = await prisma.mataKuliah.findUnique({ where: { id }, include: { dosen: true, peserta: { include: { mahasiswa: true } } } })
    return NextResponse.json(result)
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Gagal memperbarui mata kuliah' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = Number(searchParams.get('id'))
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    await prisma.mataKuliah.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Gagal menghapus mata kuliah' }, { status: 500 })
  }
}
