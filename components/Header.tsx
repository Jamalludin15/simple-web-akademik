"use client"

import Link from 'next/link'
import { signOut, useSession } from 'next-auth/react'

export default function Header() {
  const { data: session } = useSession()

  return (
    <header className="bg-white shadow-sm">
      <div className="container-max">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-xl font-bold text-gray-800">Sistem Pengumpulan Tugas</Link>
            <nav className="hidden sm:flex gap-4 items-center">
              {session && (session.user as any)?.role === 'MAHASISWA' && (
                <Link href="/mahasiswa/dashboard" className="text-sm muted hover:text-gray-900">Dashboard Mahasiswa</Link>
              )}
              {session && (session.user as any)?.role === 'DOSEN' && (
                <Link href="/dosen/dashboard" className="text-sm muted hover:text-gray-900">Dashboard Dosen</Link>
              )}
              {session && (session.user as any)?.role === 'ADMIN' && (
                <Link href="/admin/dashboard" className="text-sm muted hover:text-gray-900">Dashboard Admin</Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {!session && (
              <Link href="/login" className="btn btn-primary">Masuk</Link>
            )}
            {session && (
              <>
                <span className="text-sm muted">{session.user?.email}</span>
                <button onClick={() => signOut()} className="btn btn-ghost">Keluar</button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
