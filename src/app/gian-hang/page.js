'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { listShops } from '@/lib/db'
import { PROVINCES, SHOP_TYPES } from '@/lib/constants'
import { ShopCard } from '@/components/Cards'

export default function GianHangListPage() {
  const [items, setItems]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [province, setProvince] = useState('')
  const [type, setType]         = useState('')
  const [lastDoc, setLastDoc]   = useState(null)
  const [hasMore, setHasMore]   = useState(false)

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    if (sp.get('province')) setProvince(sp.get('province'))
    if (sp.get('type')) setType(sp.get('type'))
  }, [])

  async function fetchList(reset = true) {
    setLoading(true)
    try {
      const res = await listShops({ province, type, search, pageSize: 20, after: reset ? null : lastDoc })
      setItems(prev => reset ? res.items : [...prev, ...res.items])
      setLastDoc(res.lastDoc)
      setHasMore(res.hasMore)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchList(true) }, [province, type])

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-purple-950">🏪 Nhà Hàng &amp; Nhà Bán Hàng Chay</h1>
          <p className="text-xs text-zinc-500">1000+ nhà hàng &amp; gian hàng thuần chay trên 34 tỉnh thành — đặt giao hoả tốc, xem menu &amp; chỉ đường</p>
        </div>
        <Link href="/dang-bai?tab=shop" className="bg-cta-gradient text-white text-xs font-black px-4 py-2.5 rounded-xl shadow-sm">
          + Mở Gian Hàng / Thêm Quán
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-purple-100 p-3.5 space-y-3 shadow-sm">
        <form onSubmit={e => { e.preventDefault(); fetchList(true) }} className="flex flex-col sm:flex-row gap-2">
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="🔍 Tìm tên nhà hàng, tên shop, tên đường..."
            className="flex-1 rounded-xl border border-purple-100 px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-500" />
          <select value={province} onChange={e => setProvince(e.target.value)}
            className="rounded-xl border border-purple-100 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-purple-500">
            <option value="">📍 Tất cả 34 tỉnh thành</option>
            {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <button type="submit" className="bg-cta-gradient text-white font-extrabold text-sm px-5 py-2.5 rounded-xl">Tìm</button>
        </form>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          <button onClick={() => setType('')}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold ${!type ? 'bg-purple-700 text-white' : 'bg-purple-50 text-purple-800'}`}>
            Tất cả
          </button>
          {SHOP_TYPES.map(t => (
            <button key={t.value} onClick={() => setType(t.value)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold ${type === t.value ? 'bg-purple-700 text-white' : 'bg-purple-50 text-purple-800'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading && items.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => <div key={i} className="h-40 rounded-2xl bg-white animate-pulse" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-purple-100">
          <p className="text-4xl mb-2">🏪</p>
          <p className="font-bold text-zinc-700">Chưa tìm thấy gian hàng phù hợp</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map(s => <ShopCard key={s.id} s={s} />)}
          </div>
          {hasMore && (
            <button onClick={() => fetchList(false)} disabled={loading}
              className="w-full py-3 rounded-2xl bg-white border-2 border-purple-200 text-purple-700 font-extrabold text-sm hover:bg-purple-50">
              {loading ? '⏳ Đang tải...' : 'Xem thêm gian hàng ↓'}
            </button>
          )}
        </>
      )}
    </div>
  )
}
