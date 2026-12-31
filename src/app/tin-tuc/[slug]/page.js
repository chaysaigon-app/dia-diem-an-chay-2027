'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getArticleBySlugOrId } from '@/lib/db'
import { WELLNESS_TOPIC_MAP, fmtDate } from '@/lib/constants'
import ReportButton from '@/components/ReportButton'

export default function TinTucDetailPage({ params }) {
  const { slug } = params
  const [article, setArticle] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { getArticleBySlugOrId(slug).then(setArticle).catch(() => setArticle(null)).finally(() => setLoading(false)) }, [slug])

  if (loading) return <div className="max-w-3xl mx-auto p-10 text-center text-zinc-400">⏳ Đang tải bài viết...</div>
  if (!article) return (
    <div className="max-w-md mx-auto p-10 text-center">
      <p className="font-bold mb-3">Không tìm thấy bài viết</p>
      <Link href="/tin-tuc" className="text-pink-700 font-bold underline">← Ăn Chay Sống Khoẻ</Link>
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-6">
      <div className="flex items-center justify-between gap-2">
        <Link href="/tin-tuc" className="text-xs font-bold text-pink-700 hover:underline">← 🌿 Ăn Chay Sống Khoẻ</Link>
        <ReportButton
          targetType="article"
          targetId={article.id}
          targetTitle={article.title}
          targetOwnerId={article.authorId}
          label="🚩 Báo cáo quảng cáo / vi phạm"
        />
      </div>

      <article className="bg-white rounded-3xl border border-pink-100 p-5 sm:p-8 mt-3 space-y-4 shadow-sm">
        <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
          {WELLNESS_TOPIC_MAP[article.topic] || '🌿 Ăn Chay Sống Khoẻ'}
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 leading-tight">{article.title}</h1>
        {article.summary && <p className="text-sm text-zinc-600 font-medium">{article.summary}</p>}

        <div className="flex items-center justify-between flex-wrap gap-2 py-2.5 border-y border-pink-50 text-xs text-zinc-500">
          <span>
            ✍️ Chia sẻ bởi: <strong className="text-zinc-900">{article.authorName || 'Ban biên tập'}</strong> · {fmtDate(article.createdAt)}
          </span>
          {article.shopSlug && (
            <Link href={`/shop/${article.shopSlug}`} className="text-pink-700 font-extrabold hover:underline">
              🏪 Xem gian hàng tác giả →
            </Link>
          )}
        </div>

        {article.coverImage && <img src={article.coverImage} alt={article.title} className="w-full rounded-2xl max-h-96 object-cover" />}
        <div className="prose-clean text-sm sm:text-base text-zinc-800 pt-2" dangerouslySetInnerHTML={{ __html: article.contentHtml || '' }} />

        {article.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-3 border-t border-pink-50">
            {article.tags.map(t => (
              <span key={t} className="text-xs px-2.5 py-1 rounded-full bg-pink-50 text-pink-700 font-semibold">#{t}</span>
            ))}
          </div>
        )}
      </article>
    </div>
  )
}
