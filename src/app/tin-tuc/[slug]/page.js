'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getArticleBySlugOrId } from '@/lib/db'
import { ARTICLE_CAT_MAP, fmtDate } from '@/lib/constants'

export default function TinTucDetailPage({ params }) {
  const { slug } = params
  const [article, setArticle] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getArticleBySlugOrId(slug).then(setArticle).finally(() => setLoading(false))
  }, [slug])

  if (loading) return <div className="max-w-3xl mx-auto p-10 text-center text-gray-400">⏳ Đang tải bài viết...</div>
  if (!article) return (
    <div className="max-w-md mx-auto p-10 text-center">
      <p className="font-bold text-gray-700 mb-3">Không tìm thấy bài viết</p>
      <Link href="/tin-tuc" className="text-green-700 font-bold underline">← Quay lại Tin tức</Link>
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-6">
      <Link href="/tin-tuc" className="text-xs font-bold text-green-700 hover:underline">← Tin sức khoẻ &amp; dinh dưỡng</Link>
      <article className="bg-white rounded-3xl border border-green-100 p-5 sm:p-8 mt-3 space-y-4">
        <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
          {ARTICLE_CAT_MAP[article.category] || '🥗 Dinh dưỡng'}
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">{article.title}</h1>
        {article.summary && <p className="text-sm text-gray-600 font-medium">{article.summary}</p>}
        <p className="text-xs text-gray-400">✍️ {article.authorName || 'Ban biên tập'} · {fmtDate(article.createdAt)}</p>
        {article.coverImage && <img src={article.coverImage} alt={article.title} className="w-full rounded-2xl max-h-80 object-cover" />}
        <div className="prose-clean text-sm sm:text-base text-gray-800 pt-2" dangerouslySetInnerHTML={{ __html: article.contentHtml || '' }} />
      </article>
    </div>
  )
}
