'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { listArticles } from '@/lib/db'
import { WELLNESS_TOPICS, WELLNESS_RULES } from '@/lib/constants'
import { ArticleCard } from '@/components/Cards'

export default function AnChaySongKhoePage() {
  const [items, setItems]     = useState([])
  const [topic, setTopic]     = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    listArticles({ topic, pageSize: 40 }).then(setItems).finally(() => setLoading(false))
  }, [topic])

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-purple-950">🌿 Ăn Chay Sống Khoẻ</h1>
          <p className="text-xs text-zinc-500">Góc chia sẻ kiến thức dinh dưỡng, sức khoẻ &amp; lối sống chay từ cộng đồng và các nhà hàng chay</p>
        </div>
        <Link href="/dang-bai?tab=article" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-4 py-2.5 rounded-xl shadow-sm">
          ✍️ Viết bài chia sẻ
        </Link>
      </div>

      {/* Quy định giới hạn đề tài nổi bật */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-xs text-emerald-950 space-y-1">
        <p className="font-black text-emerald-900">{WELLNESS_RULES.title}</p>
        <p>{WELLNESS_RULES.allowed}</p>
        <p className="text-rose-700 font-bold">
          ⚠️ Nghiêm cấm đăng quảng cáo bán hàng hoặc nội dung không liên quan. Admin có quyền gỡ bài, hạn chế hoặc khoá tài khoản nếu vi phạm hay bị báo cáo gian lận, gian dối.
        </p>
      </div>

      {/* Topic filter pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        <button onClick={() => setTopic('')}
          className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold ${!topic ? 'bg-cta-gradient text-white shadow-sm' : 'bg-white border border-purple-100 text-zinc-600'}`}>
          ✨ Tất cả bài viết
        </button>
        {WELLNESS_TOPICS.map(t => (
          <button key={t.value} onClick={() => setTopic(t.value)}
            className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold ${topic === t.value ? 'bg-cta-gradient text-white shadow-sm' : 'bg-white border border-purple-100 text-zinc-600'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{[...Array(4)].map((_, i) => <div key={i} className="h-28 rounded-2xl bg-white animate-pulse" />)}</div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-purple-100 space-y-2">
          <p className="text-4xl">🌿</p>
          <p className="text-sm font-bold text-zinc-600">Chưa có bài viết trong chuyên mục này.</p>
          <Link href="/dang-bai?tab=article" className="inline-block bg-emerald-600 text-white text-xs font-black px-5 py-2.5 rounded-xl">
            ✍️ Viết bài chia sẻ đầu tiên
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map(a => <ArticleCard key={a.id} a={a} />)}
        </div>
      )}
    </div>
  )
}
