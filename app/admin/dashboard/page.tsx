"use client"

import { useEffect, useState } from 'react'
import UsersList from '../users/List'

function MataKuliahForm({ onSaved }: { onSaved: () => void }) {
  const [kode, setKode] = useState('')
  const [nama, setNama] = useState('')
  const [deskripsi, setDeskripsi] = useState('')
  const [dosenId, setDosenId] = useState<number | null>(null)
  const [pesertaIds, setPesertaIds] = useState<number[]>([])
  const [dosenList, setDosenList] = useState<any[]>([])
  const [mhsList, setMhsList] = useState<any[]>([])

  useEffect(() => {
    // load dosen & mahasiswa options
    fetch('/api/admin/users').then((r) => r.json()).then((data) => {
      const dosen = Array.isArray(data.dosen) ? data.dosen : []
      const mhs = Array.isArray(data.mahasiswa) ? data.mahasiswa : []
      setDosenList(dosen)
      setMhsList(mhs)
    }).catch(() => { setDosenList([]); setMhsList([]) })
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/mata-kuliah', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kode, nama, deskripsi, dosenId, pesertaIds })
    })
    setKode('')
    setNama('')
    setDeskripsi('')
    setDosenId(null)
    setPesertaIds([])
    onSaved()
  }

  return (
    <form onSubmit={handleCreate} className="space-y-2 p-4 bg-white rounded shadow">
      <h3 className="font-semibold">Tambah Mata Kuliah</h3>
      <input value={kode} onChange={(e) => setKode(e.target.value)} placeholder="Kode" className="w-full p-2 border rounded" />
      <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama" className="w-full p-2 border rounded" />
      <textarea value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} placeholder="Deskripsi" className="w-full p-2 border rounded" />
      <div>
        <label className="text-sm">Dosen Pengampu</label>
        <select value={dosenId ?? ''} onChange={(e) => setDosenId(e.target.value ? Number(e.target.value) : null)} className="w-full p-2 border rounded">
          <option value="">-- Pilih Dosen --</option>
          {dosenList.map(d => <option key={d.id} value={d.id}>{d.name ?? d.email}</option>)}
        </select>
      </div>
      <div>
        <label className="text-sm">Mahasiswa Peserta (Ctrl/Cmd+klik untuk pilih banyak)</label>
        <select multiple value={pesertaIds.map(String)} onChange={(e) => setPesertaIds(Array.from(e.target.selectedOptions).map(o => Number(o.value)))} className="w-full p-2 border rounded h-32">
          {mhsList.map(m => <option key={m.id} value={m.id}>{m.name ?? m.email}</option>)}
        </select>
      </div>
      <div>
        <button className="px-3 py-1 bg-indigo-600 text-white rounded">Buat</button>
      </div>
    </form>
  )
}

// Tugas management moved to Dosen dashboard

export default function AdminDashboard() {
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

  async function handleDeleteMata(id: number) {
    if (!confirm('Hapus mata kuliah ini?')) return
    await fetch('/api/mata-kuliah?id=' + id, { method: 'DELETE' })
    load()
  }

  async function handleDeleteTugas(id: number) {
    if (!confirm('Hapus tugas ini?')) return
    await fetch('/api/tugas?id=' + id, { method: 'DELETE' })
    load()
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Admin Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <MataKuliahForm onSaved={load} />
          <UsersList />
          <div className="mt-4 space-y-2">
            <h3 className="font-semibold">Daftar Mata Kuliah</h3>
            {mata.map((m) => (
              <div key={m.id} className="p-3 bg-white rounded shadow flex justify-between items-center">
                <div>
                  <div className="font-medium">{m.nama} ({m.kode})</div>
                  <div className="text-sm text-gray-600">{m.deskripsi}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => navigator.clipboard.writeText(String(m.id))} className="px-2 py-1 bg-gray-200 rounded">Copy ID</button>
                  <button onClick={() => handleDeleteMata(m.id)} className="px-2 py-1 bg-red-600 text-white rounded">Hapus</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="p-4 bg-white rounded shadow">
            <h3 className="font-semibold">Manajemen Tugas</h3>
            <p className="text-sm text-gray-600">Manajemen pembuatan dan penghapusan tugas kini dilakukan oleh <strong>Dosen</strong>. Silakan gunakan <a href="/dosen/dashboard" className="text-blue-600">Dashboard Dosen</a> untuk membuat atau mengubah tugas.</p>
          </div>
          <div className="mt-4 space-y-2">
            <h3 className="font-semibold">Daftar Tugas (informasi)</h3>
            {tugas.map((t) => (
              <div key={t.id} className="p-3 bg-white rounded shadow">
                <div>
                  <div className="font-medium">{t.judul}</div>
                  <div className="text-sm text-gray-600">{t.deskripsi}</div>
                  <div className="text-sm text-gray-500">Mata Kuliah: {t.mataKuliah?.nama}</div>
                  <div className="text-sm text-gray-500">Deadline: {t.deadlineAt ? new Date(t.deadlineAt).toLocaleString() : '—'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

