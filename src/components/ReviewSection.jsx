'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { listComments, createComment, deleteComment } from '@/lib/db'
import { fmtDate } from '@/lib/constants'
import ImagePicker from './ImagePicker'

export default function ReviewSection({ targetType, targetId, title }) {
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
    if (!user || !content.trim()) return setErr('Vui lòng nhập nội dung đánh giá')
    setSaving(true); setErr('')
    try {
      await createComment({
        targetType, targetId, userId: user.uid,
        userName: profile?.displayName || user.displayName || 'Thành viên',
        rating, content, images,
      })
      setContent(''); setImages([]); setRating(5)
      await load()
    } catch (ex) { setErr(ex.message || 'Gửi thất bại') }
    setSaving(false)
  }

  return (
    <div className="bg-white rounded-2xl border border-purple-100 p-4 sm:p-5 shadow-sm">
      <h2 className="font-black text-base text-purple-950 mb-4">
        {title || `⭐ Đánh giá khách hàng (${items.length})`}
      </h2>

      {user ? (
        <form onSubmit={handleSubmit} className="bg-purple-50/60 rounded-xl p-3.5 mb-5 space-y-3 border border-purple-100">
          <div className="flex items-center gap-1">
            <span className="text-xs font-bold text-zinc-600 mr-2">Chấm điểm:</span>
            {[1, 2, 3, 4, 5].map(s => (
              <button key={s} type="button" onClick={() => setRating(s)}
                className={`text-2xl leading-none transition-transform hover:scale-110 ${s <= rating ? 'text-amber-400' : 'text-zinc-300'}`}>
                ★
              </button>
            ))}
          </div>
          <textarea value={content} onChange={e => setContent(e.target.value)} rows={3}
            placeholder="Chia sẻ chất lượng sản phẩm, tốc độ giao hàng, phục vụ..."
            className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-500 resize-none" />
          <ImagePicker value={images} onChange={setImages} max={3} folder="reviews" label="Ảnh thực tế (tuỳ chọn)" />
          {err && <p className="text-xs text-rose-600 font-bold">❌ {err}</p>}
          <button type="submit" disabled={saving}
            className="bg-cta-gradient hover:opacity-95 disabled:opacity-40 text-white text-sm font-extrabold px-5 py-2 rounded-xl">
            {saving ? '⏳ Đang gửi...' : 'Gửi đánh giá'}
          </button>
        </form>
      ) : (
        <div className="bg-purple-50/50 rounded-xl p-4 mb-5 text-center border border-purple-100">
          <p className="text-sm text-zinc-600 mb-2">Đăng nhập để viết đánh giá thực tế</p>
          <Link href="/dang-nhap" className="inline-block bg-purple-600 text-white text-xs font-extrabold px-4 py-2 rounded-full">
            Đăng nhập ngay
          </Link>
        </div>
      )}

      {loading ? <p className="text-sm text-zinc-400 text-center py-6">Đang tải...</p>
      : items.length === 0 ? <p className="text-sm text-zinc-400 text-center py-6">Chưa có đánh giá nào.</p>
      : (
        <div className="divide-y divide-purple-50">
          {items.map(c => (
            <div key={c.id} className="py-3.5 first:pt-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-purple-100 text-purple-800 text-xs font-black flex items-center justify-center">
                    {(c.userName || 'T')[0].toUpperCase()}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-zinc-900">{c.userName || 'Thành viên'}</p>
                    <p className="text-[11px] text-zinc-400">{fmtDate(c.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {c.rating > 0 && <span className="text-xs font-bold text-amber-400">{'★'.repeat(c.rating)}</span>}
                  {(isAdmin || user?.uid === c.userId) && (
                    <button onClick={() => confirm('Xoá đánh giá này?') && deleteComment(c.id, targetType, targetId).then(load)}
                      className="text-[11px] text-rose-500 hover:underline">Xoá</button>
                  )}
                </div>
              </div>
              <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-line pl-9">{c.content}</p>
              {c.images?.length > 0 && (
                <div className="flex gap-2 mt-2 pl-9 flex-wrap">
                  {c.images.map((u, i) => (
                    <a key={i} href={u} target="_blank" rel="noreferrer">
                      <img src={u} alt="" className="w-16 h-16 object-cover rounded-lg border border-purple-100" />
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
