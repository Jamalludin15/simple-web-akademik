import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import authOptions from '../../../lib/auth'
import prisma from '../../../lib/prisma'

export async function GET(req: Request) {
  const session = (await getServerSession(authOptions as any)) as any
  if (!session || !session.user?.email) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  return NextResponse.json({ id: user.id, email: user.email, role: user.role })
}
