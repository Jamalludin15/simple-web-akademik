"use client"

import { useState, useEffect } from 'react'

export default function UserForm({ mode = 'create', initial, onSaved, onCancel }: { mode?: 'create' | 'edit'; initial?: any; onSaved?: () => void; onCancel?: () => void }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [role, setRole] = useState(initial?.role ?? 'MAHASISWA')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setName(initial?.name ?? '')
    setRole(initial?.role ?? 'MAHASISWA')
  }, [initial])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      if (mode === 'create') {
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, role })
        })
        if (!res.ok) throw new Error('Gagal membuat pengguna')
      } else if (mode === 'edit' && initial?.id) {
        const res = await fetch(`/api/admin/users/${initial.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, role })
        })
        if (!res.ok) throw new Error('Gagal memperbarui pengguna')
      }
      onSaved && onSaved()
    } catch (err) {
      alert((err as any).message || 'Terjadi kesalahan')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 bg-white rounded shadow space-y-2">
      <h3 className="font-semibold">{mode === 'create' ? 'Tambah Pengguna' : 'Edit Pengguna'}</h3>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama" className="w-full p-2 border rounded" />
      <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full p-2 border rounded">
        <option value="DOSEN">Dosen</option>
        <option value="MAHASISWA">Mahasiswa</option>
      </select>
      <div className="flex gap-2">
        <button type="submit" className="px-3 py-1 bg-indigo-600 text-white rounded" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
        <button type="button" onClick={() => onCancel && onCancel()} className="px-3 py-1 bg-gray-200 rounded">Batal</button>
      </div>
    </form>
  )
}
