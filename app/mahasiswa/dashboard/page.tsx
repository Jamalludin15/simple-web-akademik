"use client"

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'

function FileUpload({ tugas, onUploaded }: { tugas: any; onUploaded?: () => void }) {
  const { data: session } = useSession()
  const [file, setFile] = useState<File | null>(null)
  const [status, setStatus] = useState('')

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!file) return alert('Pilih file terlebih dahulu')
    // client-side deadline check
    if (tugas && tugas.deadlineAt) {
      const dl = new Date(tugas.deadlineAt)
      if (new Date() > dl) {
        return alert('Batas waktu pengumpulan tugas telah berakhir.')
      }
    }
    setStatus('Requesting upload URL...')

    // get current user id
    const meRes = await fetch('/api/me')
    const me = await meRes.json()
    if (!me?.id) return alert('Unable to determine user')

    const key = `submissions/${me.id}/tugas_${tugas.id}/${encodeURIComponent(file.name)}`

    const uploadRes = await fetch('/api/s3/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, contentType: file.type || 'application/pdf', tugasId: tugas.id })
    })
    const uploadData = await uploadRes.json()
    if (!uploadData?.url) return alert('Failed to get upload URL')

    setStatus('Uploading file to S3...')
    try {
      console.log('Presigned URL:', uploadData.url)
      const putRes = await fetch(uploadData.url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type || 'application/pdf' } })
      if (!putRes.ok) {
        console.error('S3 PUT returned not ok', putRes.status, await putRes.text().catch(() => ''))
        return alert('Upload failed: server returned ' + putRes.status)
      }
    } catch (err) {
      console.error('Upload to S3 failed:', err)
      alert('Gagal meng-upload ke S3. Periksa console untuk rincian (biasanya CORS atau koneksi).')
      setStatus('')
      return
    }

    setStatus('Saving submission record...')
    const saveRes = await fetch('/api/pengumpulan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tugasId: tugas.id, fileKey: key })
    })
    const saveData = await saveRes.json()
    if (saveData?.error) return alert('Save failed: ' + saveData.error)
    setStatus('Sukses: berkas terkumpul')
    setFile(null)
    // notify parent to refresh submissions
    try { onUploaded && onUploaded() } catch (_) {}
    setTimeout(() => setStatus(''), 3000)
  }

  return (
    <form onSubmit={handleUpload} className="space-y-2">
      <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <div className="flex gap-2">
        <button type="submit" className="px-3 py-1 bg-green-600 text-white rounded">Upload</button>
        <span className="text-sm text-gray-600">{status}</span>
      </div>
    </form>
  )
}

export default function MahasiswaDashboard() {
  const { data: session } = useSession()
  const [tugas, setTugas] = useState<any[]>([])
  const [subs, setSubs] = useState<any[]>([])

  async function loadSubmissions() {
    try {
      const r = await fetch('/api/pengumpulan')
      if (!r.ok) throw new Error('failed to load')
      const data = await r.json()
      setSubs(data)
    } catch (e) {
      setSubs([])
    }
  }

  function getFilenameFromKey(key: string) {
    try {
      const parts = key.split('/')
      return decodeURIComponent(parts[parts.length - 1] || key)
    } catch (e) {
      return key
    }
  }

  useEffect(() => {
    // load tugas and submissions initially
    fetch('/api/tugas').then((r) => r.json()).then((data) => setTugas(data)).catch(() => setTugas([]))
    loadSubmissions()

    // Poll for updates every 15s
    const iv = setInterval(() => {
      loadSubmissions()
    }, 15000)

    // refresh when window/tab gains focus
    function onFocus() {
      loadSubmissions()
    }
    window.addEventListener('focus', onFocus)

    return () => {
      clearInterval(iv)
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  return (
    <div className="container-max p-6">
      <h1 className="text-2xl font-bold mb-2">Dashboard Mahasiswa</h1>
      <p className="text-sm muted mb-6">Selamat datang, {session?.user?.email}</p>

      <section className="space-y-4">
        {tugas.map((t) => (
          <article key={t.id} className="card">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div className="md:col-span-2">
                <h3 className="text-lg font-semibold">{t.judul}</h3>
                <p className="text-sm muted mt-1">{t.deskripsi}</p>
                <div className="mt-3 text-sm muted flex flex-wrap gap-4">
                  <div>Mata Kuliah: <span className="font-medium text-gray-700">{t.mataKuliah?.nama}</span></div>
                  <div>Deadline: <span className="font-medium text-gray-700">{t.deadlineAt ? new Date(t.deadlineAt).toLocaleString() : '—'}</span></div>
                </div>

                {/* Submissions moved here: horizontal, wrapping */}
                <div className="mt-4">
                  {(() => {
                    const list = subs.filter((x) => x.tugasId === t.id)
                    if (!list || list.length === 0) return <div className="text-sm muted">Belum ada pengumpulan</div>
                    const sorted = list.sort((a: any, b: any) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
                    return (
                      <div className="flex flex-wrap gap-3">
                        {sorted.map((s: any) => (
                          <div key={s.id} className="p-3 border rounded bg-gray-50 min-w-[180px] max-w-xs flex-1">
                            <div className="flex items-center justify-between gap-4">
                              <div className="text-sm font-medium truncate">{getFilenameFromKey(s.fileUrl)}</div>
                              <div className="text-sm text-right">
                                <div className="text-xs muted">Nilai</div>
                                <div className="font-medium">{s.nilai ? (s.nilai.score ?? '—') : '—'}</div>
                              </div>
                            </div>
                            <div className="text-xs muted mt-1">Terunggah: {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '—'}</div>
                            {s.nilai?.feedback && (
                              <div className="mt-2 p-2 bg-white rounded text-sm border">
                                <strong className="block">Feedback</strong>
                                <div className="text-sm muted">{s.nilai.feedback}</div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )
                  })()}
                </div>
              </div>

              <aside className="md:col-span-1">
                <div className="mb-3">
                  <FileUpload tugas={t} onUploaded={loadSubmissions} />
                </div>
              </aside>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
