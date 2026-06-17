"use client"

import React, { useEffect, useState } from "react"

type Pengumpulan = {
  id: number
  fileUrl: string
  originalName?: string | null
  submittedAt?: string | null
  student?: { id: string; name?: string | null; email?: string | null }
  nilai?: { id: number; score: number; feedback?: string | null } | null
  tugas?: { id: number; judul?: string | null; mataKuliah?: { id: number; nama?: string | null } }
}

export default function DosenRiwayatPage() {
  const [items, setItems] = useState<Pengumpulan[]>([])
  const [loading, setLoading] = useState(false)
  const [grading, setGrading] = useState<{ open: boolean; item?: Pengumpulan }>({ open: false })
  const [score, setScore] = useState<number | "">("")
  const [feedback, setFeedback] = useState("")
  const [showRaw, setShowRaw] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch("/api/pengumpulan", { cache: "no-store" })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setItems(data)
    } catch (err) {
      console.error(err)
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handleDownload(key: string) {
    try {
      const r = await fetch("/api/s3/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      })
      if (!r.ok) throw new Error(`download request failed ${r.status}`)
      const j = await r.json()
      if (j.url) {
        // open in new tab to trigger browser download
        window.open(j.url, "_blank")
      } else {
        alert("No URL returned from server")
      }
    } catch (err: any) {
      console.error(err)
      alert("Gagal mengambil presigned URL: " + (err.message || err))
    }
  }

  function getFilenameFromKey(key: string) {
    try {
      const parts = key.split('/')
      const last = parts[parts.length - 1] || key
      return decodeURIComponent(last)
    } catch (e) {
      return key
    }
  }

  function openGradeModal(item: Pengumpulan) {
    setGrading({ open: true, item })
    setScore(item.nilai?.score ?? "")
    setFeedback(item.nilai?.feedback ?? "")
  }

  function closeGradeModal() {
    setGrading({ open: false })
    setScore("")
    setFeedback("")
  }

  async function submitGrade() {
    if (!grading.item) return
    const body = {
      pengumpulanId: grading.item.id,
      score: Number(score),
      feedback,
    }
    try {
      const res = await fetch("/api/nilai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error(`failed ${res.status}`)
      await load()
      closeGradeModal()
    } catch (err: any) {
      console.error(err)
      alert("Gagal menyimpan nilai: " + (err.message || err))
    }
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Riwayat Pengumpulan</h1>

      <div className="mb-4 flex items-center gap-3">
        <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={() => load()}>
          Refresh
        </button>
        <a href="/dosen/dashboard" className="px-3 py-1 bg-gray-200 rounded">Back to Dashboard</a>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3">Mata Kuliah</th>
              <th className="p-3">Mahasiswa</th>
              <th className="p-3">File</th>
              <th className="p-3">Waktu</th>
              <th className="p-3">Nilai</th>
              <th className="p-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="p-4" colSpan={5}>Loading...</td></tr>
            ) : items.length === 0 ? (
              <tr><td className="p-4" colSpan={5}>Belum ada pengumpulan.</td></tr>
            ) : (
              items.map((it) => (
                <tr key={it.id} className="border-t">
                  <td className="p-3 align-top">{(it.tugas && it.tugas.mataKuliah) ? it.tugas.mataKuliah.nama : '—'}</td>
                  <td className="p-3 align-top">{it.student?.name ?? it.student?.email ?? '—'}</td>
                  <td className="p-3 align-top">{it.originalName ?? getFilenameFromKey(it.fileUrl)}</td>
                  <td className="p-3 align-top">{it.submittedAt ? new Date(it.submittedAt).toLocaleString() : '—'}</td>
                  <td className="p-3 align-top">{it.nilai ? `${it.nilai.score}` : '—'}</td>
                  <td className="p-3 align-top">
                    <div className="flex gap-2">
                      <button className="px-2 py-1 bg-green-600 text-white rounded" onClick={() => handleDownload(it.fileUrl)}>Download</button>
                      <button className="px-2 py-1 bg-yellow-500 text-white rounded" onClick={() => openGradeModal(it)}>Nilai</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {grading.open && grading.item && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded p-6 w-full max-w-lg">
            <h3 className="text-lg font-semibold mb-2">Nilai: {grading.item.student?.name ?? grading.item.student?.email}</h3>
            <div className="mb-3">
              <div className="flex gap-2">
                <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={() => load()}>
                  Refresh
                </button>
                <button className="px-3 py-1 bg-gray-200 rounded" onClick={() => setShowRaw((s) => !s)}>
                  {showRaw ? 'Sembunyikan JSON' : 'Tampilkan raw JSON'}
                </button>
              </div>
            </div>
            <div className="mb-3">
              <div className="text-sm text-gray-700 mb-2">File: {getFilenameFromKey(grading.item.fileUrl)}</div>
              <label className="block text-sm">Nilai</label>
              <input type="number" className="border rounded p-2 w-full mb-2" value={score as any} onChange={(e) => setScore(e.target.value === '' ? '' : Number(e.target.value))} />
              <label className="block text-sm">Feedback</label>
              <textarea className="border rounded p-2 w-full" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <button className="px-3 py-1 bg-gray-200 rounded" onClick={closeGradeModal}>Batal</button>
              <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={submitGrade}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {showRaw && (
        <div className="mt-6 p-4 bg-white rounded shadow">
          <h4 className="font-semibold mb-2">Raw JSON (debug)</h4>
          <pre className="text-xs max-h-96 overflow-auto">{JSON.stringify(items, null, 2)}</pre>
        </div>
      )}
    </div>
  )
}
