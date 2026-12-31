'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminShell from '@/components/AdminShell'
import { listProducts, updateProduct, deleteProduct, createProduct, parseBulkFile } from '@/lib/db'
import { fmtVnd, fmtMoney, MIN_PRODUCT_PRICE } from '@/lib/constants'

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

  async function handleBulk() {
    setMsg('')
    try {
      const rows = await parseBulkFile(bulkJson)
      let ok = 0, skippedPrice = 0
      for (const r of rows) {
        if (!r.name) continue
        const p = parseInt(String(r.price || 0).replace(/\D/g, '')) || 0
        if (p < MIN_PRODUCT_PRICE) { skippedPrice++; continue }
        await createProduct('admin', { id: r.shopId || 'admin', name: r.shopName || 'Chợ Chay VN', slug: null, phone: r.shopPhone || '', province: r.province || 'TP. Hồ Chí Minh' }, r, true, true)
        ok++
      }
      setMsg(`✅ Đã import ${ok} sản phẩm${skippedPrice ? ` (bỏ qua ${skippedPrice} dòng thiếu giá <1.000đ)` : ''}`)
      setJson(''); setBulk(false); load()
    } catch (e) { setMsg('❌ ' + e.message) }
  }

  async function quickEditPrice(p) {
    const raw = prompt(`Nhập giá bán mới (VNĐ, tối thiểu 1000) cho "${p.name}":`, String(p.price || ''))
    if (raw === null) return
    const num = parseInt(raw.replace(/\D/g, '')) || 0
    if (num < MIN_PRODUCT_PRICE) return alert(`Giá bán phải từ ${fmtMoney(MIN_PRODUCT_PRICE)} trở lên.`)
    await updateProduct(p.id, { price: num })
    setMsg(`✅ Đã cập nhật giá "${p.name}" → ${fmtMoney(num)}`)
    load()
  }

  return (
    <AdminShell title={`🛍️ Quản lý Sản Phẩm Chay (${items.length})`}>
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-purple-100 p-4 flex flex-wrap gap-2 items-center justify-between">
          <form onSubmit={e => { e.preventDefault(); load() }} className="flex flex-wrap gap-2 flex-1">
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Tìm tên sản phẩm, nhà hàng..." className="rounded-xl border border-purple-200 px-3 py-2 text-sm flex-1 min-w-[200px]" />
            <select value={status} onChange={e => setStatus(e.target.value)} className="rounded-xl border border-purple-200 px-3 py-2 text-sm bg-white">
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang bán</option>
              <option value="pending">Chờ duyệt</option>
              <option value="paused">Tạm ẩn</option>
            </select>
            <button type="submit" className="bg-cta-gradient text-white text-xs font-bold px-4 py-2 rounded-xl">Lọc</button>
          </form>
          <button onClick={() => setBulk(p => !p)} className="bg-purple-950 text-white text-xs font-bold px-4 py-2 rounded-xl">📥 Import JSON</button>
        </div>

        {msg && <div className="bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold p-3 rounded-xl">{msg}</div>}

        {showBulk && (
          <div className="bg-white rounded-2xl border border-purple-100 p-4 space-y-2">
            <p className="text-xs text-zinc-500">Bắt buộc có trường <code>name</code> và <code>price ≥ 1000</code>.</p>
            <textarea value={bulkJson} onChange={e => setJson(e.target.value)} rows={6}
              placeholder='[{"name":"Chả lụa chay 500g","price":75000,"category":"food","province":"TP. Hồ Chí Minh"}]'
              className="w-full rounded-xl border border-purple-200 p-3 font-mono text-xs" />
            <button onClick={handleBulk} className="bg-cta-gradient text-white text-xs font-extrabold px-4 py-2 rounded-xl">Chạy Import</button>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-purple-100 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-purple-50 text-xs text-purple-900 border-b">
              <tr>
                <th className="text-left p-3">Sản phẩm</th>
                <th className="text-left p-3">Nhà hàng / Tỉnh</th>
                <th className="text-left p-3">Giá</th>
                <th className="text-left p-3">Đã bán</th>
                <th className="text-right p-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {loading ? <tr><td colSpan={5} className="p-8 text-center text-zinc-400">⏳ Đang tải...</td></tr>
              : items.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-zinc-400">Chưa có sản phẩm</td></tr>
              : items.map(p => (
                <tr key={p.id} className="hover:bg-purple-50/30">
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <img src={p.images?.[0] || ''} alt="" className="w-10 h-10 rounded-lg object-cover bg-purple-50 flex-shrink-0" />
                      <div>
                        <Link href={`/san-pham/${p.id}`} target="_blank" className="font-bold text-zinc-900 hover:text-purple-700 line-clamp-1">{p.name}</Link>
                        <p className="text-[11px] text-zinc-400">{p.status} · ★ {p.rating || 0}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 text-xs"><p className="font-bold">{p.shopName}</p><p className="text-zinc-400">{p.province}</p></td>
                  <td className="p-3 whitespace-nowrap">
                    <span className={`font-black ${Number(p.price) < MIN_PRODUCT_PRICE ? 'text-amber-600' : 'text-rose-600'}`}>{fmtVnd(p.price)}</span>
                  </td>
                  <td className="p-3 text-xs font-bold text-zinc-600">{p.soldCount || 0}</td>
                  <td className="p-3 text-right whitespace-nowrap space-x-1">
                    <button onClick={() => quickEditPrice(p)} className="text-xs font-bold px-2 py-1 rounded-lg bg-amber-50 text-amber-800">Sửa giá</button>
                    <button onClick={() => updateProduct(p.id, { featured: !p.featured }).then(load)}
                      className={`text-xs font-bold px-2 py-1 rounded-lg ${p.featured ? 'bg-amber-500 text-white' : 'bg-zinc-100 text-zinc-600'}`}>
                      {p.featured ? '★ Ghim' : '☆ Ghim'}
                    </button>
                    <button onClick={() => updateProduct(p.id, { status: p.status === 'active' ? 'paused' : 'active' }).then(load)}
                      className="text-xs font-bold px-2 py-1 rounded-lg bg-purple-50 text-purple-700">{p.status === 'active' ? 'Ẩn' : 'Duyệt'}</button>
                    <button onClick={() => confirm(`Xoá "${p.name}"?`) && deleteProduct(p.id).then(load)}
                      className="text-xs font-bold px-2 py-1 rounded-lg bg-rose-50 text-rose-600">Xoá</button>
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
