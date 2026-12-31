'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminShell from '@/components/AdminShell'
import ImagePicker from '@/components/ImagePicker'
import {
  listArticles, saveArticle, updateArticleStatus, deleteArticle,
  listReportsAdmin, resolveReportAdmin, adminUpdateUser,
} from '@/lib/db'
import { WELLNESS_TOPICS, WELLNESS_TOPIC_MAP, fmtDate } from '@/lib/constants'

const EMPTY = { title: '', topic: 'dinh-duong', summary: '', contentHtml: '', tags: '', cover: [] }
const inp = 'w-full rounded-xl border border-purple-200 px-3 py-2 text-sm bg-white'

export default function AdminAnChaySongKhoePage() {
  const [items, setItems]     = useState([])
  const [reports, setReports] = useState([])
  const [tab, setTab]         = useState('list') // list | reports | form
  const [editId, setEditId]   = useState(null)
  const [form, setForm]       = useState(EMPTY)
  const [msg, setMsg]         = useState('')

  async function load() {
    const [a, r] = await Promise.all([
      listArticles({ status: 'all', pageSize: 100 }).catch(() => []),
      listReportsAdmin(100).catch(() => []),
    ])
    setItems(a); setReports(r)
  }
  useEffect(() => { load() }, [])

  function openEdit(a) {
    setEditId(a.id)
    setForm({
      title: a.title || '', topic: a.topic || 'dinh-duong', summary: a.summary || '',
      contentHtml: a.contentHtml || '', tags: (a.tags || []).join(', '),
      cover: a.coverImage ? [a.coverImage] : [],
    })
    setTab('form')
  }

  async function handleSave(e) {
    e.preventDefault(); setMsg('')
    await saveArticle(editId, { ...form, coverImage: form.cover[0] || '' })
    setMsg('✅ Đã lưu bài viết Ăn Chay Sống Khoẻ')
    setEditId(null); setForm(EMPTY); setTab('list'); load()
  }

  async function restrictOwner(uid, ban = false) {
    if (!uid || uid === 'admin') return alert('Không có UID thành viên để hạn chế')
    if (!confirm(ban ? 'Khoá hoàn toàn tài khoản này?' : 'Hạn chế quyền đăng bài / đăng sản phẩm của tài khoản này?')) return
    await adminUpdateUser(uid, ban ? { banned: true, restricted: true } : { restricted: true })
    setMsg(ban ? '⛔ Đã khoá tài khoản vi phạm' : '⚠️ Đã hạn chế quyền đăng bài của tài khoản vi phạm')
  }

  const pendingReports = reports.filter(r => r.status === 'pending').length

  return (
    <AdminShell title="🌿 Quản lý Ăn Chay Sống Khoẻ & Báo Cáo Vi Phạm">
      <div className="space-y-4">
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setTab('list')} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'list' ? 'bg-cta-gradient text-white' : 'bg-white border border-purple-100'}`}>
            🌿 Bài viết ({items.length})
          </button>
          <button onClick={() => setTab('reports')} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'reports' ? 'bg-rose-600 text-white' : 'bg-white border border-purple-100'}`}>
            🚩 Báo cáo vi phạm / gian lận {pendingReports > 0 && <span className="ml-1 bg-yellow-300 text-rose-900 px-1.5 py-0.5 rounded-full">{pendingReports}</span>}
          </button>
          <button onClick={() => { setEditId(null); setForm(EMPTY); setTab('form') }} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'form' ? 'bg-cta-gradient text-white' : 'bg-white border border-purple-100'}`}>
            + Viết bài mới
          </button>
        </div>

        {msg && <div className="bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold p-3 rounded-xl">{msg}</div>}

        {/* TAB: ARTICLES */}
        {tab === 'list' && (
          <div className="bg-white rounded-2xl border border-purple-100 divide-y divide-purple-50">
            {items.length === 0 ? <p className="p-8 text-center text-zinc-400 text-sm">Chưa có bài viết nào.</p>
            : items.map(a => (
              <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] mb-0.5">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">{WELLNESS_TOPIC_MAP[a.topic] || 'Sống khoẻ'}</span>
                    <span className={`px-2 py-0.5 rounded-full font-bold ${a.status === 'published' ? 'bg-purple-50 text-purple-700' : 'bg-zinc-100 text-zinc-500'}`}>{a.status}</span>
                  </div>
                  <Link href={`/tin-tuc/${a.slug}`} target="_blank" className="font-bold text-sm text-zinc-900 hover:text-purple-700">{a.title}</Link>
                  <p className="text-xs text-zinc-400">✍️ {a.authorName || 'Ban biên tập'} · {fmtDate(a.createdAt)}</p>
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  <button onClick={() => openEdit(a)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700">Sửa</button>
                  <button onClick={() => updateArticleStatus(a.id, a.status === 'published' ? 'hidden' : 'published').then(load)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-600">
                    {a.status === 'published' ? 'Ẩn bài' : 'Hiện lại'}
                  </button>
                  {a.authorId && a.authorId !== 'admin' && (
                    <button onClick={() => restrictOwner(a.authorId, false)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900">
                      ⚠️ Hạn chế TK
                    </button>
                  )}
                  <button onClick={() => confirm(`Xoá "${a.title}"?`) && deleteArticle(a.id).then(load)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600">Xoá</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB: REPORTS */}
        {tab === 'reports' && (
          <div className="space-y-3">
            {reports.length === 0 ? <div className="bg-white rounded-2xl p-8 text-center text-zinc-400 text-sm">Chưa có báo cáo vi phạm / gian lận nào.</div>
            : reports.map(r => (
              <div key={r.id} className={`bg-white rounded-2xl border-2 p-4 space-y-2 ${r.status === 'pending' ? 'border-rose-200' : 'border-purple-50 opacity-70'}`}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-black uppercase">{r.targetType}</span>
                    <strong className="text-zinc-900 text-sm">{r.targetTitle}</strong>
                  </div>
                  <span className="text-xs text-zinc-400">{fmtDate(r.createdAt)} · Người báo: {r.reporterName}</span>
                </div>
                <p className="text-xs font-bold text-rose-700">Lý do: {r.reason}</p>
                {r.detail && <p className="text-xs text-zinc-600">Chi tiết: {r.detail}</p>}
                <div className="flex gap-2 flex-wrap pt-1">
                  {r.targetOwnerId && (
                    <>
                      <button onClick={() => restrictOwner(r.targetOwnerId, false)} className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 text-xs font-extrabold">⚠️ Hạn chế đăng bài</button>
                      <button onClick={() => restrictOwner(r.targetOwnerId, true)} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-extrabold">⛔ Khoá tài khoản</button>
                    </>
                  )}
                  {r.status === 'pending' && (
                    <button onClick={() => resolveReportAdmin(r.id, 'resolved').then(load)} className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">✅ Đánh dấu đã xử lý</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB: FORM */}
        {tab === 'form' && (
          <form onSubmit={handleSave} className="bg-white rounded-2xl border border-purple-100 p-5 space-y-3.5 max-w-3xl">
            <ImagePicker value={form.cover} onChange={v => setForm(p => ({ ...p, cover: v }))} max={1} folder="articles" label="Ảnh bìa (tuỳ chọn)" />
            <select value={form.topic} onChange={e => setForm(p => ({ ...p, topic: e.target.value }))} className={inp}>
              {WELLNESS_TOPICS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required placeholder="Tiêu đề bài viết *" className={inp} />
            <input value={form.summary} onChange={e => setForm(p => ({ ...p, summary: e.target.value }))} placeholder="Tóm tắt ngắn" className={inp} />
            <textarea value={form.contentHtml} onChange={e => setForm(p => ({ ...p, contentHtml: e.target.value }))} rows={10} required placeholder="Nội dung bài viết (HTML hoặc văn bản thường)" className={inp + ' font-mono text-xs'} />
            <input value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} placeholder="Tags: dinh dưỡng, sống khoẻ..." className={inp} />
            <button type="submit" className="bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-xl">💾 Lưu &amp; Xuất bản</button>
          </form>
        )}
      </div>
    </AdminShell>
  )
}
