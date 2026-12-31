'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { listRestaurants } from '@/lib/db'
import { PROVINCES, RESTAURANT_TYPES } from '@/lib/constants'
import { RestaurantCard } from '@/components/Cards'

export default function QuanAnListPage() {
  const [items, setItems]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [province, setProvince] = useState('')
  const [type, setType]         = useState('')
  const [lastDoc, setLastDoc]   = useState(null)
  const [hasMore, setHasMore]   = useState(false)

  async function fetchList(reset = true) {
    setLoading(true)
    try {
      const res = await listRestaurants({
        province, type, search,
        pageSize: 20,
        after: reset ? null : lastDoc,
      })
      setItems(prev => reset ? res.items : [...prev, ...res.items])
      setLastDoc(res.lastDoc)
      setHasMore(res.hasMore)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchList(true) }, [province, type])

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900">🍽️ Danh Bạ Quán Chay Toàn Quốc</h1>
          <p className="text-xs text-gray-500">Tra cứu nhanh theo 34 tỉnh thành · Có địa chỉ, SĐT, menu tham khảo &amp; chỉ đường</p>
        </div>
        <Link href="/dang-bai?tab=restaurant" className="bg-green-600 hover:bg-green-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-full">
          + Thêm quán chay
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-green-100 p-3.5 space-y-3">
        <form onSubmit={e => { e.preventDefault(); fetchList(true) }} className="flex flex-col sm:flex-row gap-2">
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="🔍 Tìm tên quán, tên đường, món ăn..."
            className="flex-1 rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-green-500" />
          <select value={province} onChange={e => setProvince(e.target.value)}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-green-500">
            <option value="">📍 Tất cả 34 tỉnh thành</option>
            {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <button type="submit" className="bg-green-600 text-white font-extrabold text-sm px-5 py-2.5 rounded-xl">
            Tìm quán
          </button>
        </form>

        <div className="flex gap-1.5 overflow-x-auto">
          <button onClick={() => setType('')}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold ${!type ? 'bg-green-700 text-white' : 'bg-green-50 text-green-800'}`}>
            Tất cả loại hình
          </button>
          {RESTAURANT_TYPES.map(t => (
            <button key={t.value} onClick={() => setType(t.value)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold ${type === t.value ? 'bg-green-700 text-white' : 'bg-green-50 text-green-800'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading && items.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => <div key={i} className="h-40 rounded-2xl bg-white animate-pulse" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-green-100">
          <p className="text-4xl mb-2">🥗</p>
          <p className="font-bold text-gray-700">Chưa tìm thấy quán phù hợp</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map(r => <RestaurantCard key={r.id} r={r} />)}
          </div>
          {hasMore && (
            <button onClick={() => fetchList(false)} disabled={loading}
              className="w-full py-3 rounded-2xl bg-white border-2 border-green-100 text-green-700 font-extrabold text-sm hover:bg-green-50">
              {loading ? '⏳ Đang tải...' : 'Xem thêm quán chay ↓'}
            </button>
          )}
        </>
      )}
    </div>
  )
}
