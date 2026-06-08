import { NextResponse } from 'next/server'
import { getUploadSignedUrl } from '../../../../lib/s3'

export async function POST(req: Request) {
  try {
    const { key, contentType } = await req.json()
    if (!key) return NextResponse.json({ error: 'key is required' }, { status: 400 })
    const url = await getUploadSignedUrl(key, contentType)
    return NextResponse.json({ url })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
