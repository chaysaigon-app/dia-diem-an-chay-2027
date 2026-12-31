'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { listProducts } from '@/lib/db'
import { PRODUCT_CATS, PROVINCES } from '@/lib/constants'
import { ProductCard } from '@/components/Cards'

export default function SanPhamListPage() {
  const [items, setItems]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [category, setCategory] = useState('')
  const [province, setProvince] = useState('')
  const [lastDoc, setLastDoc]   = useState(null)
  const [hasMore, setHasMore]   = useState(false)

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const q = sp.get('q') || ''
    const c = sp.get('cat') || ''
    if (q) setSearch(q)
    if (c) setCategory(c)
  }, [])

  async function fetchList(reset = true) {
    setLoading(true)
    try {
      const res = await listProducts({
        category, province, search,
        pageSize: 20,
        after: reset ? null : lastDoc,
      })
      setItems(prev => reset ? res.items : [...prev, ...res.items])
      setLastDoc(res.lastDoc)
      setHasMore(res.hasMore)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchList(true) }, [category, province])

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900">🛒 Chợ Sản Phẩm Chay</h1>
          <p className="text-xs text-gray-500">Mua trực tiếp từ nhà bán hàng thuần chay trên toàn quốc</p>
        </div>
        <Link href="/dang-bai?tab=product" className="bg-green-600 hover:bg-green-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-full">
          + Đăng bán sản phẩm
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-green-100 p-3.5 space-y-3">
        <form onSubmit={e => { e.preventDefault(); fetchList(true) }} className="flex flex-col sm:flex-row gap-2">
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="🔍 Tìm tên sản phẩm, gia vị, tên shop..."
            className="flex-1 rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-green-500" />
          <select value={province} onChange={e => setProvince(e.target.value)}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-green-500">
            <option value="">📍 Toàn quốc (34 tỉnh)</option>
            {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <button type="submit" className="bg-green-600 text-white font-extrabold text-sm px-5 py-2.5 rounded-xl">
            Tìm kiếm
          </button>
        </form>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button onClick={() => setCategory('')}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold ${!category ? 'bg-green-700 text-white' : 'bg-green-50 text-green-800'}`}>
            Tất cả
          </button>
          {PRODUCT_CATS.map(c => (
            <button key={c.value} onClick={() => setCategory(c.value)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold ${category === c.value ? 'bg-green-700 text-white' : 'bg-green-50 text-green-800'}`}>
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {loading && items.length === 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => <div key={i} className="h-64 rounded-2xl bg-white animate-pulse" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-green-100">
          <p className="text-4xl mb-2">🌱</p>
          <p className="font-bold text-gray-700">Không tìm thấy sản phẩm phù hợp</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {items.map(p => <ProductCard key={p.id} p={p} />)}
          </div>
          {hasMore && (
            <button onClick={() => fetchList(false)} disabled={loading}
              className="w-full py-3 rounded-2xl bg-white border-2 border-green-100 text-green-700 font-extrabold text-sm hover:bg-green-50">
              {loading ? '⏳ Đang tải...' : 'Xem thêm sản phẩm ↓'}
            </button>
          )}
        </>
      )}
    </div>
  )
}
