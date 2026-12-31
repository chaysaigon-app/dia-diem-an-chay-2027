'use client'
import { useEffect, useState } from 'react'
import { listArticles } from '@/lib/db'
import { ArticleCard } from '@/components/Cards'

export default function TinTucListPage() {
  const [items, setItems]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listArticles({ pageSize: 40 }).then(setItems).finally(() => setLoading(false))
  }, [])

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-purple-950">📰 Sức Khoẻ &amp; Dinh Dưỡng Ăn Chay</h1>
        <p className="text-xs text-zinc-500">Kiến thức khoa học về dinh dưỡng thực vật và chăm sóc sức khoẻ</p>
      </div>
      {loading ? <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-28 rounded-2xl bg-white animate-pulse" />)}</div>
      : items.length === 0 ? <div className="bg-white rounded-2xl p-10 text-center text-zinc-400 text-sm">Chưa có bài viết nào.</div>
      : <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{items.map(a => <ArticleCard key={a.id} a={a} />)}</div>}
    </div>
  )
}
