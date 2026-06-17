import { NextResponse } from 'next/server'
import prisma from '../../../../../lib/prisma'
import { getServerSession } from 'next-auth'
import authOptions from '../../../../../lib/auth'

export async function GET(req: Request) {
  try {
    const session = (await getServerSession(authOptions as any)) as any
    if (!session || !session.user?.email) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const user = await prisma.user.findUnique({ where: { email: session.user.email } })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
    if (!(user.role === 'DOSEN' || user.role === 'ADMIN')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const url = new URL(req.url)
    const id = Number(url.pathname.split('/').pop())
    if (!id) return NextResponse.json({ error: 'mataKuliah id required' }, { status: 400 })

    // find tasks for the mata kuliah
    const tugasList = await prisma.tugas.findMany({ where: { mataKuliahId: id } })
    const tugasIds = tugasList.map((t) => t.id)

    // get submissions for those tugas
    const subs = await prisma.pengumpulanTugas.findMany({ where: { tugasId: { in: tugasIds } }, include: { tugas: true, nilai: true } })

    const totalSubmissions = subs.length
    let onTime = 0
    subs.forEach((s) => {
      if (s.submittedAt && s.tugas && s.tugas.deadlineAt && s.submittedAt <= s.tugas.deadlineAt) onTime++
    })
    const onTimeRate = totalSubmissions === 0 ? 0 : (onTime / totalSubmissions)

    // average grade
    const scores = subs.map((s) => s.nilai?.score).filter((v) => typeof v === 'number') as number[]
    const avgGrade = scores.length === 0 ? null : scores.reduce((a, b) => a + b, 0) / scores.length

    return NextResponse.json({ totalSubmissions, onTime, onTimeRate, avgGrade })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
