'use client'
import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { getArticleBySlugOrId, updateArticleStatus, deleteArticle } from '@/lib/db'
import { WELLNESS_TOPIC_MAP, fmtDate } from '@/lib/constants'
import ReportButton from '@/components/ReportButton'
import ArticleFormModal from '@/components/ArticleFormModal'

export default function TinTucDetailPage({ params }) {
  const { slug } = params
  const router = useRouter()
  const { user, profile, isAdmin } = useAuth()
  const [article, setArticle]   = useState(null)
  const [loading, setLoading]   = useState(true)
  const [showEdit, setShowEdit] = useState(false)
  const [toast, setToast]       = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getArticleBySlugOrId(slug)
      .then(setArticle)
      .catch(() => setArticle(null))
      .finally(() => setLoading(false))
  }, [slug])

  useEffect(() => { load() }, [load])

  if (loading) return <div className="max-w-3xl mx-auto p-10 text-center text-zinc-400">⏳ Đang tải bài viết...</div>
  if (!article) return (
    <div className="max-w-md mx-auto p-10 text-center">
      <p className="font-bold mb-3">Không tìm thấy bài viết</p>
      <Link href="/tin-tuc" className="text-pink-700 font-bold underline">← Ăn Chay Sống Khoẻ</Link>
    </div>
  )

  const canManage = Boolean(user && (article.authorId === user.uid || isAdmin))

  async function handleToggle() {
    const next = article.status === 'published' ? 'hidden' : 'published'
    await updateArticleStatus(article.id, next)
    setToast(next === 'published' ? '✅ Đã công khai lại bài viết' : '🙈 Đã tạm ẩn bài viết')
    load()
  }

  async function handleDelete() {
    if (!confirm(`Xoá vĩnh viễn bài viết "${article.title}"?`)) return
    await deleteArticle(article.id)
    router.replace('/tin-tuc')
  }

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-6 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Link href="/tin-tuc" className="text-xs font-bold text-pink-700 hover:underline">← 🌿 Ăn Chay Sống Khoẻ</Link>
        {canManage ? (
          <div className="flex gap-1.5 flex-wrap">
            <button type="button" onClick={() => setShowEdit(true)} className="px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-800 border border-pink-200 text-xs font-extrabold">
              ✏️ Sửa bài
            </button>
            <button type="button" onClick={handleToggle} className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold">
              {article.status === 'published' ? '🙈 Ẩn bài' : '👁️ Hiện lại'}
            </button>
            <button type="button" onClick={handleDelete} className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-extrabold">
              🗑️ Xoá bài
            </button>
          </div>
        ) : (
          <ReportButton
            targetType="article"
            targetId={article.id}
            targetTitle={article.title}
            targetOwnerId={article.authorId}
            label="🚩 Báo cáo quảng cáo / vi phạm"
          />
        )}
      </div>

      {toast && <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-extrabold px-4 py-2.5 rounded-xl">{toast}</div>}

      <article className="bg-white rounded-3xl border border-pink-100 p-5 sm:p-8 space-y-4 shadow-sm">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
            {WELLNESS_TOPIC_MAP[article.topic] || '🌿 Ăn Chay Sống Khoẻ'}
          </span>
          {article.status !== 'published' && (
            <span className="inline-block text-xs font-bold px-2.5 py-1 rounded-full bg-zinc-900 text-yellow-300">🙈 Đang tạm ẩn</span>
          )}
        </div>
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

      {showEdit && (
        <ArticleFormModal
          article={article}
          authorId={user?.uid}
          authorName={profile?.displayName || user?.displayName}
          onClose={() => setShowEdit(false)}
          onSaved={() => { setShowEdit(false); setToast('✅ Đã lưu chỉnh sửa bài viết!'); load() }}
        />
      )}
    </div>
  )
}
