import { NextResponse } from 'next/server'
import { getDownloadSignedUrl } from '../../../../lib/s3'
import prisma from '../../../../lib/prisma'
import { getServerSession } from 'next-auth'
import authOptions from '../../../../lib/auth'

async function authorizeAndCheckKey(userEmail: string | undefined, key: string) {
  if (!userEmail) return { ok: false, status: 401, message: 'Not authenticated' }
  const user = await prisma.user.findUnique({ where: { email: userEmail } })
  if (!user) return { ok: false, status: 404, message: 'User not found' }
  const isDosen = user.role === 'DOSEN' || user.role === 'ADMIN'
  if (!isDosen) {
    const record = await prisma.pengumpulanTugas.findFirst({ where: { fileUrl: key, studentId: user.id } })
    if (!record) return { ok: false, status: 403, message: 'Not authorized to download this file' }
  }
  return { ok: true }
}

export async function POST(req: Request) {
  try {
    const session = (await getServerSession(authOptions as any)) as any
    const body = await req.json()
    const key = body?.key
    if (!key) return NextResponse.json({ error: 'key is required' }, { status: 400 })

    const auth = await authorizeAndCheckKey(session?.user?.email, key)
    if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status })

    const url = await getDownloadSignedUrl(key)
    return NextResponse.json({ url })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function GET(req: Request) {
  try {
    const urlObj = new URL(req.url)
    const key = urlObj.searchParams.get('key')
    if (!key) return NextResponse.json({ error: 'key is required' }, { status: 400 })

    const session = (await getServerSession(authOptions as any)) as any
    const auth = await authorizeAndCheckKey(session?.user?.email, key)
    if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status })

    const url = await getDownloadSignedUrl(key)
    return NextResponse.json({ url })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
