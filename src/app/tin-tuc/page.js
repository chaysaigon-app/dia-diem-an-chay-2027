'use client'
import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { listArticles, getMyShop, updateArticleStatus, deleteArticle } from '@/lib/db'
import { WELLNESS_TOPICS, WELLNESS_RULES } from '@/lib/constants'
import { ArticleCard } from '@/components/Cards'
import ArticleFormModal from '@/components/ArticleFormModal'

export default function AnChaySongKhoePage() {
  const { user, profile, isAdmin } = useAuth()
  const [items, setItems]       = useState([])
  const [myShop, setMyShop]     = useState(null)
  const [topic, setTopic]       = useState('')
  const [onlyMine, setOnlyMine] = useState(false)
  const [loading, setLoading]   = useState(true)
  const [artModal, setArtModal] = useState(null) // null | { article }
  const [toast, setToast]       = useState('')

  const flash = m => { setToast(m); setTimeout(() => setToast(''), 4000) }
  const isBlocked = Boolean(profile?.banned || profile?.restricted)

  const loadList = useCallback(async () => {
    setLoading(true)
    try {
      if (onlyMine && user) {
        setItems(await listArticles({ authorId: user.uid, topic, status: 'all', pageSize: 50 }))
      } else {
        setItems(await listArticles({ topic, status: 'published', pageSize: 50 }))
      }
    } catch {
      setItems([])
    }
    setLoading(false)
  }, [topic, onlyMine, user])

  useEffect(() => { loadList() }, [loadList])
  useEffect(() => {
    if (user) getMyShop(user.uid).then(setMyShop).catch(() => {})
    else { setMyShop(null); setOnlyMine(false) }
  }, [user])

  async function handleToggle(a) {
    const next = a.status === 'published' ? 'hidden' : 'published'
    await updateArticleStatus(a.id, next)
    flash(next === 'published' ? `✅ Đã hiện lại bài "${a.title}"` : `🙈 Đã tạm ẩn bài "${a.title}"`)
    loadList()
  }

  async function handleDelete(a) {
    if (!confirm(`Xoá bài viết "${a.title}"?`)) return
    await deleteArticle(a.id)
    flash(`🗑️ Đã xoá bài "${a.title}"`)
    loadList()
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-pink-950">🌿 Ăn Chay Sống Khoẻ</h1>
          <p className="text-xs text-zinc-500">Góc chia sẻ kiến thức dinh dưỡng, sức khoẻ &amp; lối sống chay từ cộng đồng và các nhà hàng chay</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {user && (
            <button type="button" onClick={() => setOnlyMine(v => !v)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-colors ${onlyMine ? 'bg-pink-700 text-white border-pink-700' : 'bg-white text-pink-800 border-pink-200 hover:bg-pink-50'}`}>
              📝 {onlyMine ? 'Đang xem: Bài của tôi' : 'Bài viết của tôi'}
            </button>
          )}
          {user ? (
            !isBlocked && (
              <button type="button" onClick={() => setArtModal({ article: null })}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-4 py-2.5 rounded-xl shadow-sm">
                ✍️ Viết bài chia sẻ
              </button>
            )
          ) : (
            <Link href="/dang-nhap?redirect=/tin-tuc" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-4 py-2.5 rounded-xl shadow-sm">
              ✍️ Đăng nhập để viết bài
            </Link>
          )}
        </div>
      </div>

      {toast && <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-extrabold px-4 py-3 rounded-xl">{toast}</div>}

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
          className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold ${!topic ? 'bg-cta-gradient text-white shadow-sm' : 'bg-white border border-pink-100 text-zinc-600'}`}>
          ✨ Tất cả bài viết
        </button>
        {WELLNESS_TOPICS.map(t => (
          <button key={t.value} onClick={() => setTopic(t.value)}
            className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold ${topic === t.value ? 'bg-cta-gradient text-white shadow-sm' : 'bg-white border border-pink-100 text-zinc-600'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{[...Array(4)].map((_, i) => <div key={i} className="h-28 rounded-2xl bg-white animate-pulse" />)}</div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-pink-100 space-y-2">
          <p className="text-4xl">🌿</p>
          <p className="text-sm font-bold text-zinc-600">
            {onlyMine ? 'Bạn chưa đăng bài viết nào.' : 'Chưa có bài viết trong chuyên mục này.'}
          </p>
          {user && !isBlocked ? (
            <button type="button" onClick={() => setArtModal({ article: null })}
              className="inline-block bg-emerald-600 text-white text-xs font-black px-5 py-2.5 rounded-xl">
              ✍️ Viết bài chia sẻ đầu tiên
            </button>
          ) : (
            <Link href="/dang-bai?tab=article" className="inline-block bg-emerald-600 text-white text-xs font-black px-5 py-2.5 rounded-xl">
              ✍️ Viết bài chia sẻ đầu tiên
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map(a => {
            const canManage = Boolean(user && (a.authorId === user.uid || isAdmin))
            return (
              <div key={a.id} className="flex flex-col relative">
                {canManage && a.status !== 'published' && (
                  <span className="absolute top-2 right-2 z-10 bg-zinc-900/85 text-yellow-300 text-[10px] font-black px-2 py-0.5 rounded-md">
                    🙈 Đang ẩn
                  </span>
                )}
                <div className={a.status !== 'published' ? 'opacity-65' : ''}>
                  <ArticleCard a={a} />
                </div>
                {canManage && (
                  <div className="mt-1.5 flex gap-1.5 justify-end bg-white border border-emerald-200 rounded-xl p-1.5 shadow-sm">
                    <button type="button" onClick={() => setArtModal({ article: a })}
                      className="px-3 py-1 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-800 text-xs font-extrabold">✏️ Sửa</button>
                    <button type="button" onClick={() => handleToggle(a)}
                      className="px-3 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-extrabold">
                      {a.status === 'published' ? '🙈 Ẩn' : '👁️ Hiện'}
                    </button>
                    <button type="button" onClick={() => handleDelete(a)}
                      className="px-3 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-extrabold">🗑️ Xoá</button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {artModal && user && (
        <ArticleFormModal
          article={artModal.article}
          authorId={user.uid}
          authorName={profile?.displayName || user.displayName}
          shop={myShop}
          onClose={() => setArtModal(null)}
          onSaved={(_slug, isEdit) => {
            setArtModal(null)
            flash(isEdit ? '✅ Đã cập nhật bài viết!' : '🌿 Đăng bài thành công!')
            loadList()
          }}
        />
      )}
    </div>
  )
}
