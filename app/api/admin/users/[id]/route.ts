import { NextResponse } from 'next/server';
import { prisma } from '../../../../../lib/prisma';
import bcrypt from 'bcrypt';

export async function PUT(req: Request, ctx: any) {
  try {
    const id = Number(ctx.params.id);
    const body = await req.json();
    const { name, role, resetPassword } = body;

    const data: any = {};
    if (name) {
      data.name = name;
      data.email = `${name.replace(/\s+/g, '').toLowerCase()}@gmail.com`;
    }
    if (role) data.role = role;
    if (resetPassword) {
      data.password = await bcrypt.hash('password123', 10);
    }

    const updated = await prisma.user.update({ where: { id }, data });
    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Gagal memperbarui pengguna' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: any) {
  try {
    const id = Number(ctx.params.id);
    await prisma.enrollment.deleteMany({ where: { mahasiswaId: id } });
    await prisma.nilai.deleteMany({ where: { dosenId: id } });
    await prisma.pengumpulanTugas.deleteMany({ where: { studentId: id } });
    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Gagal menghapus pengguna' }, { status: 500 });
  }
}
