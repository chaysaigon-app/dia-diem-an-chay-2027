'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { listProducts } from '@/lib/db'
import { PRODUCT_CATS, PROVINCES, SHIPPING_METHODS } from '@/lib/constants'
import { ProductCard } from '@/components/Cards'

export default function SanPhamListPage() {
  const [items, setItems]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [category, setCategory] = useState('')
  const [province, setProvince] = useState('')
  const [shipping, setShipping] = useState('')
  const [lastDoc, setLastDoc]   = useState(null)
  const [hasMore, setHasMore]   = useState(false)

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    if (sp.get('q')) setSearch(sp.get('q'))
    if (sp.get('cat')) setCategory(sp.get('cat'))
    if (sp.get('shipping')) setShipping(sp.get('shipping'))
    if (sp.get('province')) setProvince(sp.get('province'))
  }, [])

  async function fetchList(reset = true) {
    setLoading(true)
    try {
      const res = await listProducts({ category, province, shipping, search, pageSize: 20, after: reset ? null : lastDoc })
      setItems(prev => reset ? res.items : [...prev, ...res.items])
      setLastDoc(res.lastDoc); setHasMore(res.hasMore)
    } catch {}
    setLoading(false)
  }
  useEffect(() => { fetchList(true) }, [category, province, shipping])

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-purple-950">🛍️ Sàn Sản Phẩm Chay</h1>
          <p className="text-xs text-zinc-500">Nhận tại nhà hàng (Miễn phí) hoặc Giao tận nơi (Nhà hàng báo giá ship trước khi giao)</p>
        </div>
        <Link href="/dang-bai" className="bg-cta-gradient text-white text-xs font-black px-4 py-2.5 rounded-xl shadow-sm">+ Đăng bán sản phẩm</Link>
      </div>

      <div className="bg-white rounded-2xl border border-purple-100 p-3.5 space-y-3 shadow-sm">
        <form onSubmit={e => { e.preventDefault(); fetchList(true) }} className="flex flex-col sm:flex-row gap-2">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Tìm món ăn chay, chả lụa, gia vị, tên nhà hàng..."
            className="flex-1 rounded-xl border border-purple-100 px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-500" />
          <select value={province} onChange={e => setProvince(e.target.value)} className="rounded-xl border border-purple-100 px-3 py-2.5 text-sm bg-white">
            <option value="">📍 Toàn quốc (34 tỉnh)</option>
            {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <button type="submit" className="bg-cta-gradient text-white font-extrabold text-sm px-5 py-2.5 rounded-xl">Tìm kiếm</button>
        </form>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          <button onClick={() => setShipping('')} className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold ${!shipping ? 'bg-purple-900 text-yellow-300' : 'bg-purple-50 text-purple-800'}`}>
            Tất cả hình thức
          </button>
          {SHIPPING_METHODS.map(s => (
            <button key={s.value} onClick={() => setShipping(s.value)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold ${shipping === s.value ? 'bg-purple-900 text-yellow-300' : 'bg-purple-50 text-purple-800'}`}>
              {s.icon} {s.label}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-purple-50">
          <button onClick={() => setCategory('')} className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-bold ${!category ? 'bg-cta-gradient text-white' : 'bg-zinc-100 text-zinc-600'}`}>Tất cả danh mục</button>
          {PRODUCT_CATS.map(c => (
            <button key={c.value} onClick={() => setCategory(c.value)} className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-bold ${category === c.value ? 'bg-cta-gradient text-white' : 'bg-zinc-100 text-zinc-600'}`}>{c.label}</button>
          ))}
        </div>
      </div>

      {loading && items.length === 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">{[...Array(10)].map((_, i) => <div key={i} className="h-64 rounded-xl bg-white animate-pulse" />)}</div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-purple-100"><p className="text-4xl mb-2">🪷</p><p className="font-bold text-zinc-700">Chưa tìm thấy sản phẩm phù hợp</p></div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">{items.map(p => <ProductCard key={p.id} p={p} />)}</div>
          {hasMore && <button onClick={() => fetchList(false)} disabled={loading} className="w-full py-3 rounded-2xl bg-white border-2 border-purple-200 text-purple-700 font-extrabold text-sm">{loading ? '⏳...' : 'Xem thêm ↓'}</button>}
        </>
      )}
    </div>
  )
}
