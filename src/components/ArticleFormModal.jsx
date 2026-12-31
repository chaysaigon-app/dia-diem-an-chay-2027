'use client'
import { useState } from 'react'
import { WELLNESS_TOPICS, WELLNESS_RULES } from '@/lib/constants'
import { createMemberArticle, updateMemberArticle, htmlToPlainText } from '@/lib/db'
import ImagePicker from '@/components/ImagePicker'

const inp = 'w-full rounded-xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-pink-600'
const lbl = 'block text-xs font-bold text-zinc-600 uppercase mb-1'

export default function ArticleFormModal({
  article = null,
  authorId,
  authorName,
  shop = null,
  onSaved,
  onClose,
}) {
  const isEdit = Boolean(article?.id)
  const [form, setForm] = useState({
    title:   article?.title || '',
    topic:   article?.topic || 'dinh-duong',
    summary: article?.summary || '',
    content: article?.contentText || (article?.contentHtml ? htmlToPlainText(article.contentHtml) : ''),
    tags:    Array.isArray(article?.tags) ? article.tags.join(', ') : '',
    cover:   article?.coverImage ? [article.coverImage] : [],
    agreed:  isEdit,
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr]       = useState('')

  async function handleSubmit(e) {
    e.preventDefault(); setErr('')
    if (!form.agreed) return setErr('Vui lòng xác nhận cam kết không đăng quảng cáo bán hàng hay nội dung sai chủ đề')
    if (form.title.trim().length < 6) return setErr('Tiêu đề bài viết cần ít nhất 6 ký tự')
    if (form.content.trim().length < 50) return setErr('Nội dung bài viết cần chi tiết hơn (tối thiểu 50 ký tự)')

    setSaving(true)
    try {
      if (isEdit) {
        await updateMemberArticle(article.id, {
          ...form,
          coverImage: form.cover[0] || '',
        })
        onSaved(article.slug || article.id, true)
      } else {
        const slug = await createMemberArticle(authorId, authorName, shop, {
          ...form,
          coverImage: form.cover[0] || '',
        })
        onSaved(slug, false)
      }
    } catch (ex) {
      setErr(ex.message || 'Lỗi lưu bài viết')
    }
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white w-full max-w-2xl rounded-t-3xl sm:rounded-3xl max-h-[92dvh] overflow-y-auto p-4 sm:p-6 pb-safe shadow-2xl">
        <div className="flex items-center justify-between mb-4 sticky top-0 bg-white pb-2 border-b border-emerald-100 z-10">
          <h3 className="font-black text-lg text-emerald-950">
            {isEdit ? '✏️ Sửa Bài Viết Ăn Chay Sống Khoẻ' : '✍️ Viết Bài Ăn Chay Sống Khoẻ'}
          </h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-pink-50 text-pink-700 font-bold">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Hướng dẫn giới hạn đề tài */}
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 text-xs text-rose-950 space-y-1">
            <p className="font-black text-rose-800">{WELLNESS_RULES.title}</p>
            <p className="text-emerald-800 font-bold">✅ {WELLNESS_RULES.allowed}</p>
            <p className="text-rose-800">⚠️ KHÔNG đăng quảng cáo bán hàng hay nội dung không liên quan. Vi phạm có thể bị Admin hạn chế/khoá tài khoản.</p>
          </div>

          {err && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold px-3.5 py-2.5 rounded-xl">❌ {err}</div>}

          <ImagePicker value={form.cover} onChange={v => setForm(p => ({ ...p, cover: v }))} max={1} folder="articles" label="Ảnh minh hoạ (tuỳ chọn)" />

          <div>
            <label className={lbl}>Chủ đề *</label>
            <select value={form.topic} onChange={e => setForm(p => ({ ...p, topic: e.target.value }))} className={inp}>
              {WELLNESS_TOPICS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>

          <div>
            <label className={lbl}>Tiêu đề bài viết *</label>
            <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required
              placeholder="VD: Cách bổ sung đạm thực vật đủ chất mỗi ngày" className={inp} />
          </div>

          <div>
            <label className={lbl}>Tóm tắt ngắn (1–2 câu)</label>
            <input value={form.summary} onChange={e => setForm(p => ({ ...p, summary: e.target.value }))}
              placeholder="Ý chính bài chia sẻ..." className={inp} />
          </div>

          <div>
            <label className={lbl}>Nội dung chia sẻ *</label>
            <textarea value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} rows={7} required
              placeholder="Chia sẻ kiến thức dinh dưỡng, sức khoẻ, lối sống chay lành mạnh (không chèn quảng cáo bán hàng)..."
              className={inp} />
          </div>

          <div>
            <label className={lbl}>Từ khoá (cách nhau dấu phẩy)</label>
            <input value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))}
              placeholder="dinh dưỡng, đạm thực vật, sống khoẻ" className={inp} />
          </div>

          {!isEdit && (
            <label className="flex items-start gap-2.5 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-950 cursor-pointer">
              <input type="checkbox" checked={form.agreed} onChange={e => setForm(p => ({ ...p, agreed: e.target.checked }))} className="mt-0.5 accent-emerald-600" />
              <span>Tôi cam kết bài viết chia sẻ kiến thức <strong>Ăn Chay Sống Khoẻ</strong>, không quảng cáo bán hàng hay spam.</span>
            </label>
          )}

          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={saving}
              className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-black text-sm shadow">
              {saving ? '⏳ Đang lưu...' : (isEdit ? '💾 Lưu Bài Viết' : '🌿 Đăng Bài Ăn Chay Sống Khoẻ')}
            </button>
            <button type="button" onClick={onClose} className="px-5 py-3 rounded-xl bg-zinc-100 text-zinc-700 font-bold text-sm">Huỷ</button>
          </div>
        </form>
      </div>
    </div>
  )
}
