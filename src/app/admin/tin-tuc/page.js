'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminShell from '@/components/AdminShell'
import ImagePicker from '@/components/ImagePicker'
import { listArticles, saveArticle, deleteArticle } from '@/lib/db'
import { fmtDate } from '@/lib/constants'

const EMPTY = { title: '', summary: '', contentHtml: '', tags: '', cover: [] }
const inp = 'w-full rounded-xl border border-purple-200 px-3 py-2 text-sm bg-white'

export default function AdminTinTucPage() {
  const [items, setItems]   = useState([])
  const [tab, setTab]       = useState('list')
  const [editId, setEditId] = useState(null)
  const [form, setForm]     = useState(EMPTY)
  const [msg, setMsg]       = useState('')

  async function load() { setItems(await listArticles({ status: 'all', pageSize: 100 })) }
  useEffect(() => { load() }, [])

  function openEdit(a) {
    setEditId(a.id)
    setForm({ title: a.title || '', summary: a.summary || '', contentHtml: a.contentHtml || '', tags: (a.tags || []).join(', '), cover: a.coverImage ? [a.coverImage] : [] })
    setTab('form')
  }

  async function handleSave(e) {
    e.preventDefault(); setMsg('')
    await saveArticle(editId, { ...form, coverImage: form.cover[0] || '' })
    setMsg('✅ Đã lưu bài viết sức khoẻ & dinh dưỡng')
    setEditId(null); setForm(EMPTY); setTab('list'); load()
  }

  return (
    <AdminShell title={`📰 Tin Sức Khoẻ & Dinh Dưỡng (${items.length})`}>
      <div className="space-y-4">
        <div className="flex gap-2">
          <button onClick={() => setTab('list')} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'list' ? 'bg-cta-gradient text-white' : 'bg-white border border-purple-100'}`}>📋 Danh sách</button>
          <button onClick={() => { setEditId(null); setForm(EMPTY); setTab('form') }} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'form' ? 'bg-cta-gradient text-white' : 'bg-white border border-purple-100'}`}>+ Viết bài mới</button>
        </div>
        {msg && <div className="bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold p-3 rounded-xl">{msg}</div>}
        {tab === 'list' ? (
          <div className="bg-white rounded-2xl border border-purple-100 divide-y divide-purple-50">
            {items.length === 0 ? <p className="p-8 text-center text-zinc-400 text-sm">Chưa có bài viết.</p>
            : items.map(a => (
              <div key={a.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/tin-tuc/${a.slug}`} target="_blank" className="font-bold text-sm text-zinc-900 hover:text-purple-700">{a.title}</Link>
                  <p className="text-xs text-zinc-400">{fmtDate(a.createdAt)}</p>
                </div>
                <div className="flex gap-1.5 flex-shrink-0">
                  <button onClick={() => openEdit(a)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700">Sửa</button>
                  <button onClick={() => confirm(`Xoá "${a.title}"?`) && deleteArticle(a.id).then(load)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600">Xoá</button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSave} className="bg-white rounded-2xl border border-purple-100 p-5 space-y-3.5 max-w-3xl">
            <ImagePicker value={form.cover} onChange={v => setForm(p => ({ ...p, cover: v }))} max={1} folder="articles" label="Ảnh bìa (tuỳ chọn)" />
            <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required placeholder="Tiêu đề bài viết *" className={inp} />
            <input value={form.summary} onChange={e => setForm(p => ({ ...p, summary: e.target.value }))} placeholder="Tóm tắt ngắn" className={inp} />
            <textarea value={form.contentHtml} onChange={e => setForm(p => ({ ...p, contentHtml: e.target.value }))} rows={10} required placeholder="Nội dung bài viết (HTML hoặc văn bản thường)" className={inp + ' font-mono text-xs'} />
            <input value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} placeholder="Tags: protein, b12, dinh dưỡng..." className={inp} />
            <button type="submit" className="bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-xl">💾 Lưu &amp; Xuất bản</button>
          </form>
        )}
      </div>
    </AdminShell>
  )
}
