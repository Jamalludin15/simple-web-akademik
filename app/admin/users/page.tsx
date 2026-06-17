"use client"

import React, { useEffect, useState } from 'react'

type User = { id: number; name?: string; email: string; role: string }

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState({ name: '', role: 'DOSEN' })

  async function load() {
    setLoading(true)
    try {
      const r = await fetch('/api/admin/users')
      const data = await r.json()
      setUsers(data || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  function resetForm() {
    setForm({ name: '', role: 'DOSEN' })
    setEditingId(null)
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name) return alert('Isi nama')
    const r = await fetch('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: form.name, role: form.role }) })
    const data = await r.json()
    if (data?.error) return alert(data.error)
    resetForm()
    load()
  }

  async function startEdit(u: User) {
    setEditingId(u.id)
    setForm({ name: u.name || '', role: u.role })
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault()
    if (!editingId) return
    const r = await fetch(`/api/admin/users/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: form.name, role: form.role }) })
    const data = await r.json()
    if (data?.error) return alert(data.error)
    resetForm()
    load()
  }

  async function handleDelete(id: number) {
    if (!confirm('Hapus user ini?')) return
    const r = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' })
    const data = await r.json()
    if (data?.error) return alert(data.error)
    load()
  }

  return (
    <div className="container-max p-6">
      <h1 className="text-2xl font-bold mb-4">Manajemen Pengguna (Dosen & Mahasiswa)</h1>

      <section className="mb-6">
        <form onSubmit={editingId ? handleUpdate : handleCreate} className="flex gap-2 items-end">
          <div>
            <label className="block text-sm">Nama</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border px-2 py-1 rounded" />
          </div>
          <div>
            <label className="block text-sm">Role</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="border px-2 py-1 rounded">
              <option value="DOSEN">Dosen</option>
              <option value="MAHASISWA">Mahasiswa</option>
            </select>
          </div>
          <div>
            <button type="submit" className="px-3 py-1 bg-blue-600 text-white rounded">{editingId ? 'Simpan' : 'Tambah'}</button>
            {editingId && <button type="button" onClick={resetForm} className="ml-2 px-3 py-1 bg-gray-200 rounded">Batal</button>}
          </div>
        </form>
      </section>

      <section>
        {loading ? <div>Loading...</div> : (
          <div className="grid gap-3">
            {users.map((u) => (
              <div key={u.id} className="p-3 border rounded flex items-center justify-between">
                <div>
                  <div className="font-medium">{u.name || '—'}</div>
                  <div className="text-sm muted">{u.email} • {u.role}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => startEdit(u)} className="px-3 py-1 bg-yellow-400 text-white rounded">Edit</button>
                  <button onClick={() => handleDelete(u.id)} className="px-3 py-1 bg-red-600 text-white rounded">Hapus</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
