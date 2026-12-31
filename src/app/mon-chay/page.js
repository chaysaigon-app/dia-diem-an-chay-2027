'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { listRecipes } from '@/lib/db'
import { RECIPE_CATS } from '@/lib/constants'
import { RecipeCard } from '@/components/Cards'

export default function MonChayListPage() {
  const [items, setItems]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [category, setCategory] = useState('')
  const [lastDoc, setLastDoc]   = useState(null)
  const [hasMore, setHasMore]   = useState(false)

  async function fetchList(reset = true) {
    setLoading(true)
    try {
      const res = await listRecipes({ category, search, pageSize: 20, after: reset ? null : lastDoc })
      setItems(prev => reset ? res.items : [...prev, ...res.items])
      setLastDoc(res.lastDoc)
      setHasMore(res.hasMore)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchList(true) }, [category])

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900">🍳 Công Thức Món Chay</h1>
          <p className="text-xs text-gray-500">10 nhóm món chay dễ nấu tại nhà · Có hình ảnh, mẹo nấu &amp; bình luận</p>
        </div>
        <Link href="/dang-bai?tab=recipe" className="bg-green-600 hover:bg-green-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-full">
          + Chia sẻ món chay
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-green-100 p-3.5 space-y-3">
        <form onSubmit={e => { e.preventDefault(); fetchList(true) }} className="flex gap-2">
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="🔍 Tìm món kho, bún chay, nước chấm, đậu hũ..."
            className="flex-1 rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-green-500" />
          <button type="submit" className="bg-green-600 text-white font-extrabold text-sm px-5 py-2.5 rounded-xl">Tìm</button>
        </form>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button onClick={() => setCategory('')}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold ${!category ? 'bg-green-700 text-white' : 'bg-amber-50 text-amber-900'}`}>
            Tất cả
          </button>
          {RECIPE_CATS.map(c => (
            <button key={c.value} onClick={() => setCategory(c.value)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold ${category === c.value ? 'bg-green-700 text-white' : 'bg-amber-50 text-amber-900'}`}>
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {loading && items.length === 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => <div key={i} className="h-56 rounded-2xl bg-white animate-pulse" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-green-100">
          <p className="text-4xl mb-2">🍲</p>
          <p className="font-bold text-gray-700">Chưa có công thức phù hợp</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {items.map(r => <RecipeCard key={r.id} r={r} />)}
          </div>
          {hasMore && (
            <button onClick={() => fetchList(false)} disabled={loading}
              className="w-full py-3 rounded-2xl bg-white border-2 border-green-100 text-green-700 font-extrabold text-sm">
              {loading ? '⏳ Đang tải...' : 'Xem thêm công thức ↓'}
            </button>
          )}
        </>
      )}
    </div>
  )
}
