import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';
import bcrypt from 'bcrypt';

function emailFromName(name: string) {
  return `${name.replace(/\s+/g, '').toLowerCase()}@gmail.com`;
}

export async function GET() {
  // list dosen and mahasiswa
  try {
    const dosen = await prisma.user.findMany({ where: { role: 'DOSEN' } });
    const mahasiswa = await prisma.user.findMany({ where: { role: 'MAHASISWA' } });
    return NextResponse.json({ dosen, mahasiswa });
  } catch (err) {
    return NextResponse.json({ error: 'Gagal mengambil daftar pengguna' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  // create user (dosen or mahasiswa)
  try {
    const body = await req.json();
    const { name, role } = body;
    if (!name || !role) return NextResponse.json({ error: 'name and role required' }, { status: 400 });

    const email = emailFromName(name);
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return NextResponse.json({ error: 'Email sudah ada' }, { status: 409 });

    const defaultPassword = 'password123';
    const hashed = await bcrypt.hash(defaultPassword, 10);

    const created = await prisma.user.create({ data: { name, email, password: hashed, role } });
    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Gagal membuat pengguna' }, { status: 500 });
  }
}
