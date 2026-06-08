import { NextResponse } from 'next/server'
import prisma from '../../../lib/prisma'
import { getServerSession } from 'next-auth'
import authOptions from '../../../lib/auth'

export async function POST(req: Request) {
  try {
    const session = (await getServerSession(authOptions as any)) as any
    if (!session || !session.user?.email) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const user = await prisma.user.findUnique({ where: { email: session.user.email } })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    if (!(user.role === 'DOSEN' || user.role === 'ADMIN')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json()
    const { pengumpulanId, score, feedback } = body
    if (!pengumpulanId || typeof score !== 'number') return NextResponse.json({ error: 'pengumpulanId and numeric score required' }, { status: 400 })

    // Upsert nilai (pengumpulanId is unique in Nilai model)
    const existing = await prisma.nilai.findUnique({ where: { pengumpulanId } })
    if (existing) {
      const updated = await prisma.nilai.update({ where: { pengumpulanId }, data: { score, feedback, dosenId: user.id, gradedAt: new Date() } })
      return NextResponse.json(updated)
    }

    const created = await prisma.nilai.create({ data: { pengumpulanId, score, feedback, dosenId: user.id } })
    return NextResponse.json(created)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function GET(req: Request) {
  // optional: list nilai, support query pengumpulanId
  const { searchParams } = new URL(req.url)
  const pengumpulanId = searchParams.get('pengumpulanId')
  if (pengumpulanId) {
    const n = await prisma.nilai.findUnique({ where: { pengumpulanId: Number(pengumpulanId) } })
    return NextResponse.json(n)
  }
  const all = await prisma.nilai.findMany({ include: { pengumpulan: { include: { student: true, tugas: true } }, dosen: true } })
  return NextResponse.json(all)
}

