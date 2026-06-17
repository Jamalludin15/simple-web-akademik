"use client"

import { useEffect, useState } from 'react'

function TugasForm({ mataKuliahList, onSaved }: { mataKuliahList: any[]; onSaved: () => void }) {
  const [judul, setJudul] = useState('')
  const [deskripsi, setDeskripsi] = useState('')
  const [deadlineAt, setDeadlineAt] = useState('')
  const [mataKuliahId, setMataKuliahId] = useState<number | ''>('')

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!mataKuliahId) return alert('Pilih mata kuliah')
    const res = await fetch('/api/tugas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ judul, deskripsi, deadlineAt, mataKuliahId })
    })
    if (!res.ok) {
      const j = await res.json().catch(() => ({}))
      return alert('Gagal membuat tugas: ' + (j?.error || res.status))
    }
    setJudul('')
    setDeskripsi('')
    setDeadlineAt('')
    setMataKuliahId('')
    onSaved()
  }

  return (
    <form onSubmit={handleCreate} className="space-y-2 p-4 bg-white rounded shadow">
      <h3 className="font-semibold">Buat Tugas</h3>
      <input value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Judul" className="w-full p-2 border rounded" />
      <textarea value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} placeholder="Deskripsi" className="w-full p-2 border rounded" />
      <input value={deadlineAt} onChange={(e) => setDeadlineAt(e.target.value)} type="datetime-local" className="w-full p-2 border rounded" />
      <select value={mataKuliahId as any} onChange={(e) => setMataKuliahId(Number(e.target.value) || '')} className="w-full p-2 border rounded">
        <option value="">Pilih Mata Kuliah</option>
        {mataKuliahList.map((m) => (
          <option key={m.id} value={m.id}>{m.nama} ({m.kode})</option>
        ))}
      </select>
      <div>
        <button className="px-3 py-1 bg-indigo-600 text-white rounded">Buat Tugas</button>
      </div>
    </form>
  )
}

export default function DosenDashboard() {
  const [mata, setMata] = useState<any[]>([])
  const [tugas, setTugas] = useState<any[]>([])

  async function load() {
    const resM = await fetch('/api/mata-kuliah')
    const dataM = await resM.json()
    setMata(dataM)
    const resT = await fetch('/api/tugas')
    const dataT = await resT.json()
    setTugas(dataT)
  }

  useEffect(() => { load() }, [])

  async function handleDeleteTugas(id: number) {
    if (!confirm('Hapus tugas ini?')) return
    const res = await fetch('/api/tugas?id=' + id, { method: 'DELETE' })
    if (!res.ok) {
      const j = await res.json().catch(() => ({}))
      return alert('Gagal menghapus: ' + (j?.error || res.status))
    }
    load()
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Dashboard Dosen</h1>
      <p className="text-gray-600">Di sini Dosen dapat membuat tugas, melihat pengumpulan, dan memberi nilai.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        <div>
          <TugasForm mataKuliahList={mata} onSaved={load} />
          <div className="mt-4 space-y-2">
            <h3 className="font-semibold">Daftar Tugas</h3>
            {tugas.map((t) => (
              <div key={t.id} className="p-3 bg-white rounded shadow flex justify-between items-center">
                <div>
                  <div className="font-medium">{t.judul}</div>
                  <div className="text-sm text-gray-600">{t.deskripsi}</div>
                  <div className="text-sm text-gray-500">Mata Kuliah: {t.mataKuliah?.nama}</div>
                  <div className="text-sm text-gray-500">Deadline: {t.deadlineAt ? new Date(t.deadlineAt).toLocaleString() : '—'}</div>
                </div>
                <div className="flex gap-2">
                  <a href={t.fileUrl || '#'} target="_blank" rel="noreferrer" className="px-2 py-1 bg-gray-200 rounded">File</a>
                  <button onClick={() => handleDeleteTugas(t.id)} className="px-2 py-1 bg-red-600 text-white rounded">Hapus</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="p-4 bg-white rounded shadow">
            <h3 className="font-semibold">Pengumpulan Terbaru</h3>
            <p className="text-sm text-gray-500">Daftar pengumpulan tersedia di halaman Riwayat.</p>
            <div className="mt-4">
              <a href="/dosen/riwayat" className="inline-block px-3 py-2 bg-blue-600 text-white rounded">Lihat Riwayat Pengumpulan</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
