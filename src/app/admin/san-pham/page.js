'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminShell from '@/components/AdminShell'
import { listProducts, updateProduct, deleteProduct, createProduct, parseBulkFile } from '@/lib/db'
import { PRODUCT_CATS, PROVINCES, fmtVnd } from '@/lib/constants'

export default function AdminSanPhamPage() {
  const [items, setItems]   = useState([])
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoad]  = useState(true)
  const [showBulk, setBulk] = useState(false)
  const [bulkJson, setJson] = useState('')
  const [msg, setMsg]       = useState('')

  async function load() {
    setLoad(true)
    const res = await listProducts({ status, search, pageSize: 100 })
    setItems(res.items)
    setLoad(false)
  }

  useEffect(() => { load() }, [status])

  async function toggleStatus(p, next) {
    await updateProduct(p.id, { status: next })
    setItems(prev => prev.map(x => x.id === p.id ? { ...x, status: next } : x))
  }

  async function toggleFeature(p) {
    await updateProduct(p.id, { featured: !p.featured })
    setItems(prev => prev.map(x => x.id === p.id ? { ...x, featured: !x.featured } : x))
  }

  async function handleBulk() {
    setMsg('')
    try {
      const rows = await parseBulkFile(bulkJson)
      let ok = 0
      for (const r of rows) {
        if (!r.name) continue
        await createProduct('admin', { name: r.sellerName || 'Chợ Chay', slug: null, phone: r.sellerPhone || '', province: r.province || 'TP. Hồ Chí Minh' }, r, true)
        ok++
      }
      setMsg(`✅ Đã import ${ok} sản phẩm`)
      setJson(''); setBulk(false); load()
    } catch (e) { setMsg('❌ ' + e.message) }
  }

  return (
    <AdminShell title={`🛒 Quản lý Sản Phẩm Chay (${items.length})`}>
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap gap-2 items-center justify-between">
          <form onSubmit={e => { e.preventDefault(); load() }} className="flex flex-wrap gap-2 flex-1">
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Tìm tên sản phẩm, shop..."
              className="rounded-xl border border-gray-200 px-3 py-2 text-sm flex-1 min-w-[200px]" />
            <select value={status} onChange={e => setStatus(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang bán</option>
              <option value="pending">Chờ duyệt</option>
              <option value="paused">Tạm ẩn</option>
            </select>
            <button type="submit" className="bg-green-600 text-white text-xs font-bold px-4 py-2 rounded-xl">Lọc</button>
          </form>
          <button onClick={() => setBulk(p => !p)} className="bg-gray-900 text-white text-xs font-bold px-4 py-2 rounded-xl">
            📥 Import JSON
          </button>
        </div>

        {msg && <div className="bg-green-50 border border-green-200 text-green-800 text-xs font-bold p-3 rounded-xl">{msg}</div>}

        {showBulk && (
          <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2">
            <textarea value={bulkJson} onChange={e => setJson(e.target.value)} rows={6} placeholder='[{"name":"Nước tương chay","price":35000,"category":"seasoning","province":"TP. Hồ Chí Minh"}]'
              className="w-full rounded-xl border border-gray-200 p-3 font-mono text-xs" />
            <button onClick={handleBulk} className="bg-green-600 text-white text-xs font-extrabold px-4 py-2 rounded-xl">Chạy Import</button>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 border-b">
              <tr>
                <th className="text-left p-3">Sản phẩm</th>
                <th className="text-left p-3">Shop / Tỉnh</th>
                <th className="text-left p-3">Giá</th>
                <th className="text-left p-3">Trạng thái</th>
                <th className="text-right p-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-400">⏳ Đang tải...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-400">Chưa có sản phẩm</td></tr>
              ) : items.map(p => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <img src={p.images?.[0] || ''} alt="" className="w-10 h-10 rounded-lg object-cover bg-green-50 flex-shrink-0" />
                      <div>
                        <Link href={`/san-pham/${p.id}`} target="_blank" className="font-bold text-gray-900 hover:text-green-700 line-clamp-1">{p.name}</Link>
                        <p className="text-[11px] text-gray-400">{p.category} · ★ {p.rating || 0} ({p.reviewCount || 0})</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 text-xs">
                    <p className="font-bold">{p.sellerName}</p>
                    <p className="text-gray-400">{p.province}</p>
                  </td>
                  <td className="p-3 font-black text-green-700 whitespace-nowrap">{fmtVnd(p.price)}</td>
                  <td className="p-3">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${p.status === 'active' ? 'bg-green-100 text-green-700' : p.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-500'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                    <button onClick={() => toggleFeature(p)} className={`text-xs font-bold px-2.5 py-1 rounded-lg ${p.featured ? 'bg-amber-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                      {p.featured ? '★ Ghim' : '☆ Ghim'}
                    </button>
                    {p.status !== 'active' ? (
                      <button onClick={() => toggleStatus(p, 'active')} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-green-600 text-white">Duyệt</button>
                    ) : (
                      <button onClick={() => toggleStatus(p, 'paused')} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-gray-100 text-gray-600">Ẩn</button>
                    )}
                    <button onClick={() => confirm(`Xoá "${p.name}"?`) && deleteProduct(p.id).then(load)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 text-red-600">Xoá</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  )
}
