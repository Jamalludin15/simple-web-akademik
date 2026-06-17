"use client"

import { useEffect, useState } from 'react'
import UserForm from './Form'

export default function UsersList() {
  const [users, setUsers] = useState<any[]>([])
  const [filter, setFilter] = useState<'DOSEN' | 'MAHASISWA'>('DOSEN')
  const [showForm, setShowForm] = useState(false)
  const [editUser, setEditUser] = useState<any | null>(null)

  async function load() {
    try {
      const r = await fetch('/api/admin/users')
      const data = await r.json()
      // API returns { dosen, mahasiswa } — normalize to single array
      if (Array.isArray(data)) {
        setUsers(data)
      } else if (data && (data.dosen || data.mahasiswa)) {
        const d = Array.isArray(data.dosen) ? data.dosen : []
        const m = Array.isArray(data.mahasiswa) ? data.mahasiswa : []
        setUsers([...d, ...m])
      } else {
        setUsers([])
      }
    } catch (e) {
      setUsers([])
    }
  }

  useEffect(() => { load() }, [])

  async function handleDelete(id: number) {
    if (!confirm('Hapus pengguna ini?')) return
    const r = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' })
    if (!r.ok) return alert('Gagal menghapus')
    load()
  }

  function openCreate() {
    setEditUser(null)
    setShowForm(true)
  }

  function openEdit(u: any) {
    setEditUser(u)
    setShowForm(true)
  }

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex gap-2">
          <button onClick={() => setFilter('DOSEN')} className={`px-3 py-1 rounded ${filter === 'DOSEN' ? 'bg-indigo-600 text-white' : 'bg-gray-100'}`}>Dosen</button>
          <button onClick={() => setFilter('MAHASISWA')} className={`px-3 py-1 rounded ${filter === 'MAHASISWA' ? 'bg-indigo-600 text-white' : 'bg-gray-100'}`}>Mahasiswa</button>
        </div>
        <div>
          <button onClick={openCreate} className="px-3 py-1 bg-green-600 text-white rounded">Tambah {filter === 'DOSEN' ? 'Dosen' : 'Mahasiswa'}</button>
        </div>
      </div>

      {showForm && (
        <div className="mb-4">
          <UserForm mode={editUser ? 'edit' : 'create'} initial={editUser ?? undefined} onSaved={() => { setShowForm(false); load(); }} onCancel={() => setShowForm(false)} />
        </div>
      )}

      <div className="space-y-2">
        {users.filter(u => u.role === filter).map(u => (
          <div key={u.id} className="p-3 bg-white rounded shadow flex justify-between items-center">
            <div>
              <div className="font-medium">{u.name ?? '—'}</div>
              <div className="text-sm text-gray-600">{u.email}</div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => openEdit(u)} className="px-2 py-1 bg-gray-200 rounded">Edit</button>
              <button onClick={() => handleDelete(u.id)} className="px-2 py-1 bg-red-600 text-white rounded">Hapus</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
