'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { listProducts } from '@/lib/db'
import { PRODUCT_CATS, PROVINCES, REGIONS } from '@/lib/constants'
import { ProductCard } from '@/components/Cards'

const SORT_OPTIONS = [
  { value: 'popular',     label: 'Phổ biến' },
  { value: 'newest',      label: 'Mới nhất' },
  { value: 'bestselling', label: 'Bán chạy' },
  { value: 'rating',      label: 'Đánh giá ★' },
  { value: 'price_asc',   label: 'Giá: Thấp → Cao' },
  { value: 'price_desc',  label: 'Giá: Cao → Thấp' },
]

const PRICE_PRESETS = [
  { label: 'Dưới 50k',    min: '',      max: '50000' },
  { label: '50k – 150k',  min: '50000', max: '150000' },
  { label: 'Trên 150k',   min: '150000', max: '' },
]

export default function SanPhamListPage() {
  const [items, setItems]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [category, setCategory]   = useState('')
  const [region, setRegion]       = useState('')
  const [province, setProvince]   = useState('')
  const [minPrice, setMinPrice]   = useState('')
  const [maxPrice, setMaxPrice]   = useState('')
  const [minRating, setMinRating] = useState(0)
  const [sort, setSort]           = useState('popular')
  const [lastDoc, setLastDoc]     = useState(null)
  const [hasMore, setHasMore]     = useState(false)
  const [showMobileFilter, setMF] = useState(false)

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    if (sp.get('q')) setSearch(sp.get('q'))
    if (sp.get('cat')) setCategory(sp.get('cat'))
    if (sp.get('province')) setProvince(sp.get('province'))
    if (sp.get('region')) setRegion(sp.get('region'))
  }, [])

  const provincePool = region
    ? (REGIONS.find(r => r.value === region)?.provinces || PROVINCES)
    : PROVINCES

  async function fetchList(reset = true) {
    setLoading(true)
    try {
      const res = await listProducts({
        category, province, region, search,
        minPrice, maxPrice, minRating, sort,
        pageSize: 20, after: reset ? null : lastDoc,
      })
      setItems(prev => reset ? res.items : [...prev, ...res.items])
      setLastDoc(res.lastDoc); setHasMore(res.hasMore)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchList(true) }, [category, region, province, sort, minRating])

  function resetAll() {
    setSearch(''); setCategory(''); setRegion(''); setProvince('')
    setMinPrice(''); setMaxPrice(''); setMinRating(0); setSort('popular')
  }

  const FilterPanel = () => (
    <div className="space-y-4 text-xs">
      {/* Danh mục */}
      <div>
        <p className="font-black text-purple-950 uppercase mb-2">📂 Danh mục</p>
        <div className="space-y-1">
          <button onClick={() => setCategory('')}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg font-bold ${!category ? 'bg-purple-600 text-white' : 'hover:bg-purple-50 text-zinc-700'}`}>
            ✨ Tất cả sản phẩm
          </button>
          {PRODUCT_CATS.map(c => (
            <button key={c.value} onClick={() => setCategory(c.value)}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg font-bold ${category === c.value ? 'bg-purple-600 text-white' : 'hover:bg-purple-50 text-zinc-700'}`}>
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Khu vực & Tỉnh/Thành */}
      <div className="border-t border-purple-100 pt-3 space-y-2">
        <p className="font-black text-purple-950 uppercase">📍 Khu vực / Tỉnh thành</p>
        <select value={region} onChange={e => { setRegion(e.target.value); setProvince('') }}
          className="w-full rounded-xl border border-purple-200 px-2.5 py-2 bg-white font-semibold">
          <option value="">Toàn quốc (3 miền)</option>
          {REGIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <select value={province} onChange={e => setProvince(e.target.value)}
          className="w-full rounded-xl border border-purple-200 px-2.5 py-2 bg-white font-semibold">
          <option value="">Tất cả tỉnh / thành</option>
          {provincePool.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {/* Khoảng giá */}
      <div className="border-t border-purple-100 pt-3 space-y-2">
        <p className="font-black text-purple-950 uppercase">💰 Khoảng giá (VNĐ)</p>
        <div className="flex flex-wrap gap-1">
          {PRICE_PRESETS.map(pr => (
            <button key={pr.label} type="button"
              onClick={() => { setMinPrice(pr.min); setMaxPrice(pr.max) }}
              className={`px-2 py-1 rounded-lg border font-bold ${minPrice === pr.min && maxPrice === pr.max ? 'border-purple-600 bg-purple-50 text-purple-800' : 'border-zinc-200 text-zinc-600'}`}>
              {pr.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <input value={minPrice} onChange={e => setMinPrice(e.target.value.replace(/\D/g, ''))} placeholder="Từ" inputMode="numeric"
            className="w-full rounded-lg border border-purple-200 px-2 py-1.5 text-xs" />
          <span className="text-zinc-400">–</span>
          <input value={maxPrice} onChange={e => setMaxPrice(e.target.value.replace(/\D/g, ''))} placeholder="Đến" inputMode="numeric"
            className="w-full rounded-lg border border-purple-200 px-2 py-1.5 text-xs" />
        </div>
        <button type="button" onClick={() => { fetchList(true); setMF(false) }}
          className="w-full py-2 rounded-xl bg-cta-gradient text-white font-black">
          Áp dụng giá
        </button>
      </div>

      {/* Đánh giá */}
      <div className="border-t border-purple-100 pt-3 space-y-1.5">
        <p className="font-black text-purple-950 uppercase">⭐ Đánh giá</p>
        {[4, 3, 0].map(r => (
          <button key={r} type="button" onClick={() => setMinRating(r)}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg font-bold ${minRating === r ? 'bg-purple-100 text-purple-900' : 'hover:bg-purple-50 text-zinc-600'}`}>
            {r === 0 ? 'Tất cả đánh giá' : `${'★'.repeat(r)} trở lên`}
          </button>
        ))}
      </div>

      <button type="button" onClick={() => { resetAll(); setTimeout(() => fetchList(true), 50) }}
        className="w-full py-2 rounded-xl border border-rose-200 text-rose-600 font-extrabold hover:bg-rose-50">
        Xoá bộ lọc
      </button>
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 space-y-4">
      {/* Header + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-purple-950">🛍️ Tất Cả Sản Phẩm Chay</h1>
          <p className="text-xs text-zinc-500">Mua bán miễn phí 0đ phí sàn · Chọn nhận tại nhà hàng hoặc giao tận nơi khi đặt hàng</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setMF(true)} className="lg:hidden px-3.5 py-2 rounded-xl bg-white border border-purple-200 text-purple-800 text-xs font-extrabold">
            🎛️ Bộ lọc
          </button>
          <Link href="/dang-bai" className="bg-cta-gradient text-white text-xs font-black px-4 py-2 rounded-xl shadow-sm">
            + Đăng bán 0đ
          </Link>
        </div>
      </div>

      {/* Main Shopee 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-purple-100 p-4 shadow-sm sticky top-36">
          <div className="flex items-center justify-between mb-3">
            <p className="font-black text-sm text-purple-950">🎛️ BỘ LỌC TÌM KIẾM</p>
          </div>
          <FilterPanel />
        </aside>

        {/* Mobile Filter Drawer */}
        {showMobileFilter && (
          <div className="lg:hidden fixed inset-0 z-50 bg-black/55 flex justify-end" onClick={() => setMF(false)}>
            <div className="w-80 max-w-[85vw] bg-white h-full p-4 overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <p className="font-black text-purple-950">🎛️ Bộ lọc sản phẩm</p>
                <button onClick={() => setMF(false)} className="w-8 h-8 rounded-full bg-purple-50 text-purple-700 font-bold">✕</button>
              </div>
              <FilterPanel />
            </div>
          </div>
        )}

        {/* Right Content: Search + Shopee Sort Bar + Product Grid */}
        <div className="lg:col-span-9 space-y-3">
          {/* Search + Sort Bar */}
          <div className="bg-white rounded-2xl border border-purple-100 p-3 space-y-2.5 shadow-sm">
            <form onSubmit={e => { e.preventDefault(); fetchList(true) }} className="flex gap-2">
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="🔍 Tìm tên sản phẩm chay, tên nhà hàng..."
                className="flex-1 rounded-xl border border-purple-100 px-3.5 py-2 text-sm focus:outline-none focus:border-purple-500" />
              <button type="submit" className="bg-cta-gradient text-white font-extrabold text-xs sm:text-sm px-4 py-2 rounded-xl">Tìm</button>
            </form>

            {/* Shopee Sort Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-purple-50">
              <span className="text-[11px] font-bold text-zinc-400 flex-shrink-0 mr-1">Sắp xếp theo:</span>
              {SORT_OPTIONS.map(o => (
                <button key={o.value} onClick={() => setSort(o.value)}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                    sort === o.value ? 'bg-cta-gradient text-white shadow-sm' : 'bg-purple-50/70 text-zinc-700 hover:bg-purple-100'
                  }`}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          {loading && items.length === 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {[...Array(8)].map((_, i) => <div key={i} className="h-64 rounded-xl bg-white animate-pulse" />)}
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-purple-100 space-y-2">
              <p className="text-4xl">🪷</p>
              <p className="font-bold text-zinc-700">Không tìm thấy sản phẩm nào khớp bộ lọc</p>
              <button onClick={() => { resetAll(); setTimeout(() => fetchList(true), 50) }} className="text-xs font-extrabold text-purple-700 underline">
                Xoá bộ lọc xem tất cả
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {items.map(p => <ProductCard key={p.id} p={p} />)}
              </div>
              {hasMore && (
                <button onClick={() => fetchList(false)} disabled={loading}
                  className="w-full py-3 rounded-2xl bg-white border-2 border-purple-200 text-purple-700 font-extrabold text-sm hover:bg-purple-50">
                  {loading ? '⏳ Đang tải...' : 'Xem thêm sản phẩm ↓'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
