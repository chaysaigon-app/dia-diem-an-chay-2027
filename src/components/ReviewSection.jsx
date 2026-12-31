'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { listComments, createComment, deleteComment } from '@/lib/db'
import { fmtDate } from '@/lib/constants'
import ImagePicker from './ImagePicker'

export default function ReviewSection({ targetType, targetId, withRating = true, title }) {
  const { user, profile, isAdmin } = useAuth()
  const [items, setItems]     = useState([])
  const [loading, setLoading] = useState(true)
  const [rating, setRating]   = useState(5)
  const [content, setContent] = useState('')
  const [images, setImages]   = useState([])
  const [saving, setSaving]   = useState(false)
  const [err, setErr]         = useState('')

  async function load() {
    setLoading(true)
    try { setItems(await listComments(targetType, targetId)) } catch {}
    setLoading(false)
  }

  useEffect(() => { if (targetId) load() }, [targetType, targetId])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!user) return
    if (!content.trim()) return setErr('Vui lòng nhập nội dung')
    setSaving(true); setErr('')
    try {
      await createComment({
        targetType,
        targetId,
        userId: user.uid,
        userName: profile?.displayName || user.displayName || 'Thành viên',
        rating: withRating ? rating : null,
        content,
        images: withRating ? images : [],
      })
      setContent(''); setImages([]); setRating(5)
      await load()
    } catch (ex) {
      setErr(ex.message || 'Gửi thất bại')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(c) {
    if (!confirm('Xoá mục này?')) return
    await deleteComment(c.id, targetType, targetId)
    setItems(prev => prev.filter(x => x.id !== c.id))
  }

  return (
    <div className="bg-white rounded-2xl border border-green-100 p-4 sm:p-5">
      <h2 className="font-black text-base text-gray-900 mb-4">
        {title || (withRating ? `⭐ Đánh giá (${items.length})` : `💬 Bình luận (${items.length})`)}
      </h2>

      {user ? (
        <form onSubmit={handleSubmit} className="bg-green-50/60 rounded-xl p-3.5 mb-5 space-y-3 border border-green-100">
          {withRating && (
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-gray-600 mr-2">Chọn sao:</span>
              {[1, 2, 3, 4, 5].map(s => (
                <button key={s} type="button" onClick={() => setRating(s)}
                  className={`text-2xl leading-none transition-transform hover:scale-110 ${s <= rating ? 'text-amber-500' : 'text-gray-300'}`}>
                  ★
                </button>
              ))}
            </div>
          )}
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            rows={3}
            placeholder={withRating ? 'Chia sẻ cảm nhận thực tế của bạn...' : 'Viết bình luận, góp ý cách nấu...'}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-green-500 resize-none"
          />
          {withRating && (
            <ImagePicker value={images} onChange={setImages} max={3} folder="reviews" label="Ảnh thực tế (tuỳ chọn)" />
          )}
          {err && <p className="text-xs text-red-600 font-bold">❌ {err}</p>}
          <button type="submit" disabled={saving}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white text-sm font-extrabold px-5 py-2 rounded-xl transition-colors">
            {saving ? '⏳ Đang gửi...' : (withRating ? 'Gửi đánh giá' : 'Gửi bình luận')}
          </button>
        </form>
      ) : (
        <div className="bg-gray-50 rounded-xl p-4 mb-5 text-center border border-gray-100">
          <p className="text-sm text-gray-600 mb-2">Đăng nhập để {withRating ? 'viết đánh giá' : 'bình luận'}</p>
          <Link href="/dang-nhap" className="inline-block bg-green-600 text-white text-xs font-extrabold px-4 py-2 rounded-full">
            Đăng nhập ngay
          </Link>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400 text-center py-6">Đang tải...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-6">
          Chưa có {withRating ? 'đánh giá' : 'bình luận'} nào. Hãy là người đầu tiên!
        </p>
      ) : (
        <div className="divide-y divide-gray-100">
          {items.map(c => (
            <div key={c.id} className="py-3.5 first:pt-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-green-100 text-green-800 text-xs font-black flex items-center justify-center">
                    {(c.userName || 'T')[0].toUpperCase()}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-gray-900">{c.userName || 'Thành viên'}</p>
                    <p className="text-[11px] text-gray-400">{fmtDate(c.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {c.rating > 0 && (
                    <span className="text-xs font-bold text-amber-500">
                      {'★'.repeat(c.rating)}<span className="text-gray-200">{'★'.repeat(5 - c.rating)}</span>
                    </span>
                  )}
                  {(isAdmin || user?.uid === c.userId) && (
                    <button onClick={() => handleDelete(c)} className="text-[11px] text-red-500 hover:underline">Xoá</button>
                  )}
                </div>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line pl-9">{c.content}</p>
              {c.images?.length > 0 && (
                <div className="flex gap-2 mt-2 pl-9 flex-wrap">
                  {c.images.map((u, i) => (
                    <a key={i} href={u} target="_blank" rel="noreferrer">
                      <img src={u} alt="" className="w-16 h-16 object-cover rounded-lg border border-gray-200" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
