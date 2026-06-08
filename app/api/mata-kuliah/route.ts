import { NextResponse } from 'next/server'
import prisma from '../../../lib/prisma'

export async function GET() {
  const data = await prisma.mataKuliah.findMany({ include: { createdBy: true } })
  return NextResponse.json(data)
}

export async function POST(req: Request) {
  const body = await req.json()
  const { kode, nama, deskripsi, createdById } = body
  const created = await prisma.mataKuliah.create({ data: { kode, nama, deskripsi, createdById } })
  return NextResponse.json(created)
}

export async function PUT(req: Request) {
  const body = await req.json()
  const { id, kode, nama, deskripsi } = body
  const updated = await prisma.mataKuliah.update({ where: { id }, data: { kode, nama, deskripsi } })
  return NextResponse.json(updated)
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = Number(searchParams.get('id'))
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  await prisma.mataKuliah.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
