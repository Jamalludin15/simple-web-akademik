"use client"

import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function Home() {
  const { data: session } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (!session) return
    const role = (session as any).user?.role
    if (role === 'ADMIN') router.push('/admin/dashboard')
    else if (role === 'DOSEN') router.push('/dosen/dashboard')
    else if (role === 'MAHASISWA') router.push('/mahasiswa/dashboard')
  }, [session, router])

  return (
    <main className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-4">Sistem Pengumpulan Tugas</h1>
      <p className="text-gray-600 mb-4">Platform sederhana untuk pengumpulan dan penilaian tugas.</p>

      {!session && (
        <div className="space-y-2">
          <p>Silakan <Link href="/login" className="text-indigo-600">masuk</Link> untuk mengakses fitur.</p>
        </div>
      )}

      {session && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-white rounded shadow text-center">Anda akan diarahkan ke dashboard sesuai peran.</div>
        </div>
      )}
    </main>
  )
}
