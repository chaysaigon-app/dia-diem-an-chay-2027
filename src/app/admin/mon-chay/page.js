'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminShell from '@/components/AdminShell'
import ImagePicker from '@/components/ImagePicker'
import { listRecipes, createRecipe, updateRecipe, deleteRecipe } from '@/lib/db'
import { RECIPE_CATS, RECIPE_CAT_MAP, fmtDate } from '@/lib/constants'

const EMPTY = { title: '', subtitle: '', category: 'com-bun-chao', cookTime: '30 phút', ingredients: '', steps: '', tips: '', tags: '', images: [] }
const inp = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white'

export default function AdminMonChayPage() {
  const [items, setItems]   = useState([])
  const [cat, setCat]       = useState('')
  const [tab, setTab]       = useState('list')
  const [editId, setEditId] = useState(null)
  const [form, setForm]     = useState(EMPTY)
  const [loading, setLoad]  = useState(true)
  const [msg, setMsg]       = useState('')

  async function load() {
    setLoad(true)
    const res = await listRecipes({ category: cat, status: 'all', pageSize: 100 })
    setItems(res.items)
    setLoad(false)
  }
  useEffect(() => { load() }, [cat])

  function openEdit(r) {
    setEditId(r.id)
    setForm({
      title: r.title || '', subtitle: r.subtitle || '', category: r.category || 'com-bun-chao',
      cookTime: r.cookTime || '30 phút',
      ingredients: (r.ingredients || []).join('\n'),
      steps: (r.steps || []).join('\n'),
      tips: r.tips || '',
      tags: (r.tags || []).join(', '),
      images: r.images || [],
      contentHtml: r.contentHtml || '',
    })
    setTab('form')
  }

  async function handleSave(e) {
    e.preventDefault(); setMsg('')
    try {
      if (editId) {
        await updateRecipe(editId, {
          title: form.title, subtitle: form.subtitle, category: form.category, cookTime: form.cookTime,
          ingredients: form.ingredients.split('\n').map(s => s.trim()).filter(Boolean),
          steps: form.steps.split('\n').map(s => s.trim()).filter(Boolean),
          tips: form.tips, images: form.images,
          tags: form.tags.split(',').map(s => s.trim()).filter(Boolean),
        })
        setMsg('✅ Đã cập nhật công thức')
      } else {
        await createRecipe('admin', 'Ban biên tập', form)
        setMsg('✅ Đã đăng công thức mới')
      }
      setEditId(null); setForm(EMPTY); setTab('list'); load()
    } catch (ex) { setMsg('❌ ' + ex.message) }
  }

  return (
    <AdminShell title={`🍳 Quản lý Món Chay (${items.length})`}>
      <div className="space-y-4">
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setTab('list')} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'list' ? 'bg-green-600 text-white' : 'bg-white border'}`}>📋 Danh sách</button>
          <button onClick={() => { setEditId(null); setForm(EMPTY); setTab('form') }} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'form' ? 'bg-green-600 text-white' : 'bg-white border'}`}>+ Thêm món chay</button>
          <select value={cat} onChange={e => setCat(e.target.value)} className="ml-auto rounded-xl border border-gray-200 px-3 py-2 text-xs bg-white">
            <option value="">Tất cả 10 nhóm món</option>
            {RECIPE_CATS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>

        {msg && <div className="bg-green-50 border border-green-200 text-green-800 text-xs font-bold p-3 rounded-xl">{msg}</div>}

        {tab === 'list' ? (
          <div className="bg-white rounded-2xl border border-gray-200 divide-y">
            {loading ? <p className="p-8 text-center text-gray-400 text-sm">⏳ Đang tải...</p>
            : items.map(r => (
              <div key={r.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={r.images?.[0] || ''} alt="" className="w-12 h-12 rounded-xl object-cover bg-amber-50 flex-shrink-0" />
                  <div className="min-w-0">
                    <Link href={`/mon-chay/${r.slug}`} target="_blank" className="font-bold text-sm text-gray-900 hover:text-green-700 line-clamp-1">{r.title}</Link>
                    <p className="text-xs text-gray-400">{RECIPE_CAT_MAP[r.category]} · {r.authorName} · {fmtDate(r.createdAt)}</p>
                  </div>
                </div>
                <div className="flex gap-1.5 flex-shrink-0">
                  <button onClick={() => openEdit(r)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700">Sửa</button>
                  <button onClick={() => updateRecipe(r.id, { status: r.status === 'active' ? 'hidden' : 'active' }).then(load)}
                    className="text-xs font-bold px-2.5 py-1 rounded-lg bg-gray-100 text-gray-600">{r.status === 'active' ? 'Ẩn' : 'Hiện'}</button>
                  <button onClick={() => confirm(`Xoá "${r.title}"?`) && deleteRecipe(r.id).then(load)}
                    className="text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 text-red-600">Xoá</button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSave} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3.5 max-w-2xl">
            <ImagePicker value={form.images} onChange={v => setForm(p => ({ ...p, images: v }))} max={4} folder="recipes" label="Ảnh món chay" />
            <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required placeholder="Tên món chay *" className={inp} />
            <input value={form.subtitle} onChange={e => setForm(p => ({ ...p, subtitle: e.target.value }))} placeholder="Mô tả ngắn" className={inp} />
            <div className="grid grid-cols-2 gap-3">
              <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} className={inp}>
                {RECIPE_CATS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              <input value={form.cookTime} onChange={e => setForm(p => ({ ...p, cookTime: e.target.value }))} placeholder="Thời gian nấu" className={inp} />
            </div>
            <textarea value={form.ingredients} onChange={e => setForm(p => ({ ...p, ingredients: e.target.value }))} rows={5} placeholder="Nguyên liệu (mỗi dòng 1 mục)" className={inp} />
            <textarea value={form.steps} onChange={e => setForm(p => ({ ...p, steps: e.target.value }))} rows={5} placeholder="Các bước nấu (mỗi dòng 1 bước)" className={inp} />
            <input value={form.tips} onChange={e => setForm(p => ({ ...p, tips: e.target.value }))} placeholder="Mẹo nấu ngon" className={inp} />
            <input value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} placeholder="Tags cách nhau dấu phẩy" className={inp} />
            <button type="submit" className="bg-green-600 text-white font-black text-sm px-6 py-2.5 rounded-xl">💾 Lưu công thức</button>
          </form>
        )}
      </div>
    </AdminShell>
  )
}
