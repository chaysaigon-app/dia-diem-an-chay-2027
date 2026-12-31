'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminShell from '@/components/AdminShell'
import ImagePicker from '@/components/ImagePicker'
import { listArticles, saveArticle, deleteArticle } from '@/lib/db'
import { ARTICLE_CATS, ARTICLE_CAT_MAP, fmtDate } from '@/lib/constants'

const EMPTY = { title: '', summary: '', category: 'suc-khoe-dinh-duong', contentHtml: '', tags: '', cover: [] }
const inp = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white'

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
    setForm({
      title: a.title || '', summary: a.summary || '', category: a.category || 'suc-khoe-dinh-duong',
      contentHtml: a.contentHtml || '', tags: (a.tags || []).join(', '),
      cover: a.coverImage ? [a.coverImage] : [],
    })
    setTab('form')
  }

  async function handleSave(e) {
    e.preventDefault(); setMsg('')
    await saveArticle(editId, { ...form, coverImage: form.cover[0] || '' })
    setMsg('✅ Đã lưu bài viết')
    setEditId(null); setForm(EMPTY); setTab('list'); load()
  }

  return (
    <AdminShell title={`📰 Tin Sức Khoẻ, Dinh Dưỡng & Nấu Ăn (${items.length})`}>
      <div className="space-y-4">
        <div className="flex gap-2">
          <button onClick={() => setTab('list')} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'list' ? 'bg-green-600 text-white' : 'bg-white border'}`}>📋 Danh sách</button>
          <button onClick={() => { setEditId(null); setForm(EMPTY); setTab('form') }} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'form' ? 'bg-green-600 text-white' : 'bg-white border'}`}>+ Viết bài mới</button>
        </div>

        {msg && <div className="bg-green-50 border border-green-200 text-green-800 text-xs font-bold p-3 rounded-xl">{msg}</div>}

        {tab === 'list' ? (
          <div className="bg-white rounded-2xl border border-gray-200 divide-y">
            {items.length === 0 ? <p className="p-8 text-center text-gray-400 text-sm">Chưa có bài viết.</p>
            : items.map(a => (
              <div key={a.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/tin-tuc/${a.slug}`} target="_blank" className="font-bold text-sm text-gray-900 hover:text-green-700">{a.title}</Link>
                  <p className="text-xs text-gray-400">{ARTICLE_CAT_MAP[a.category]} · {fmtDate(a.createdAt)}</p>
                </div>
                <div className="flex gap-1.5 flex-shrink-0">
                  <button onClick={() => openEdit(a)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700">Sửa</button>
                  <button onClick={() => confirm(`Xoá "${a.title}"?`) && deleteArticle(a.id).then(load)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 text-red-600">Xoá</button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSave} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3.5 max-w-3xl">
            <ImagePicker value={form.cover} onChange={v => setForm(p => ({ ...p, cover: v }))} max={1} folder="articles" label="Ảnh bìa (tuỳ chọn)" />
            <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required placeholder="Tiêu đề bài viết *" className={inp} />
            <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} className={inp}>
              {ARTICLE_CATS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
            <input value={form.summary} onChange={e => setForm(p => ({ ...p, summary: e.target.value }))} placeholder="Tóm tắt ngắn" className={inp} />
            <textarea value={form.contentHtml} onChange={e => setForm(p => ({ ...p, contentHtml: e.target.value }))} rows={10} required
              placeholder="Nội dung bài viết (hỗ trợ HTML như <h3>, <p>, <ul><li>... hoặc văn bản thường)" className={inp + ' font-mono text-xs'} />
            <input value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} placeholder="Tags: protein, b12, dinh dưỡng..." className={inp} />
            <button type="submit" className="bg-green-600 text-white font-black text-sm px-6 py-2.5 rounded-xl">💾 Lưu &amp; Xuất bản</button>
          </form>
        )}
      </div>
    </AdminShell>
  )
}
