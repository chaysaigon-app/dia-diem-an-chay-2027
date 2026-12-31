'use client'
import { useEffect, useState } from 'react'
import { listArticles } from '@/lib/db'
import { ARTICLE_CATS } from '@/lib/constants'
import { ArticleCard } from '@/components/Cards'

export default function TinTucListPage() {
  const [items, setItems]       = useState([])
  const [category, setCategory] = useState('')
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    setLoading(true)
    listArticles({ category, pageSize: 40 }).then(setItems).finally(() => setLoading(false))
  }, [category])

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-gray-900">📰 Sức Khoẻ, Dinh Dưỡng &amp; Nấu Ăn Chay</h1>
        <p className="text-xs text-gray-500">Kiến thức dinh dưỡng thực vật khoa học và mẹo vào bếp thuần chay</p>
      </div>

      <div className="flex gap-2 flex-wrap">
        <button onClick={() => setCategory('')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold ${!category ? 'bg-green-700 text-white' : 'bg-white text-gray-600 border border-green-100'}`}>
          Tất cả
        </button>
        {ARTICLE_CATS.map(c => (
          <button key={c.value} onClick={() => setCategory(c.value)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold ${category === c.value ? 'bg-green-700 text-white' : 'bg-white text-gray-600 border border-green-100'}`}>
            {c.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-28 rounded-2xl bg-white animate-pulse" />)}</div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center text-gray-400 text-sm">Chưa có bài viết nào.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map(a => <ArticleCard key={a.id} a={a} />)}
        </div>
      )}
    </div>
  )
}
