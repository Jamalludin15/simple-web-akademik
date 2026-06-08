import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

// RBAC middleware using NextAuth JWT token
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Allow public paths and static asset requests
  if (
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname === '/' ||
    pathname === '/login' ||
    pathname.includes('.') // file requests
  ) {
    return NextResponse.next()
  }

  // Use getToken to read the session token and role
  // Only enforce authentication/roles for dashboard routes
  if (pathname.startsWith('/admin') || pathname.startsWith('/dosen') || pathname.startsWith('/mahasiswa')) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })

    // If no valid token, redirect to sign-in
    if (!token) {
      const url = req.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }

    // Enforce role-based access to dashboard routes
    const role = (token as any).role || (token as any).user?.role

    if (pathname.startsWith('/admin') && role !== 'ADMIN') {
      const url = req.nextUrl.clone()
      url.pathname = '/'
      return NextResponse.redirect(url)
    }

    if (pathname.startsWith('/dosen') && role !== 'DOSEN') {
      const url = req.nextUrl.clone()
      url.pathname = '/'
      return NextResponse.redirect(url)
    }

    if (pathname.startsWith('/mahasiswa') && role !== 'MAHASISWA') {
      const url = req.nextUrl.clone()
      url.pathname = '/'
      return NextResponse.redirect(url)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)']
}
