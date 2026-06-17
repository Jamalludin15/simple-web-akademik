import { NextResponse } from 'next/server'
import { getUploadSignedUrl } from '../../../../lib/s3'
import prisma from '../../../../lib/prisma'

export async function POST(req: Request) {
  try {
    const { key, contentType, tugasId } = await req.json()
    if (!key) return NextResponse.json({ error: 'key is required' }, { status: 400 })

    // if tugasId provided, check deadline first
    if (tugasId) {
      const tugas = await prisma.tugas.findUnique({ where: { id: Number(tugasId) } })
      if (!tugas) return NextResponse.json({ error: 'Tugas tidak ditemukan' }, { status: 404 })
      if (tugas.deadlineAt && new Date() > tugas.deadlineAt) {
        return NextResponse.json({ error: 'Batas waktu pengumpulan tugas telah berakhir.' }, { status: 400 })
      }
    }

    const url = await getUploadSignedUrl(key, contentType)
    return NextResponse.json({ url })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
