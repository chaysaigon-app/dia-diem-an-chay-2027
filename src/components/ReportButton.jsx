'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { createReport } from '@/lib/db'
import { REPORT_REASONS } from '@/lib/constants'

export default function ReportButton({ targetType, targetId, targetTitle, targetOwnerId, label = '🚩 Báo cáo vi phạm' }) {
  const { user, profile } = useAuth()
  const [open, setOpen]     = useState(false)
  const [reason, setReason] = useState(REPORT_REASONS[0])
  const [detail, setDetail] = useState('')
  const [busy, setBusy]     = useState(false)
  const [sent, setSent]     = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (!user) return
    setBusy(true)
    try {
      await createReport({
        targetType, targetId, targetTitle, targetOwnerId,
        reporterId: user.uid,
        reporterName: profile?.displayName || user.displayName || user.email,
        reason, detail,
      })
      setSent(true)
    } catch {}
    setBusy(false)
  }

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); setSent(false) }}
        className="text-xs font-bold text-zinc-400 hover:text-rose-600 transition-colors">
        {label}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-3.5 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base text-rose-700">🚩 Báo cáo vi phạm / gian lận</h3>
              <button onClick={() => setOpen(false)} className="w-7 h-7 rounded-full bg-zinc-100 text-zinc-600 font-bold text-xs">✕</button>
            </div>
            {sent ? (
              <div className="text-center py-4 space-y-2">
                <p className="text-3xl">✅</p>
                <p className="font-bold text-sm text-emerald-700">Đã gửi báo cáo tới Admin!</p>
                <p className="text-xs text-zinc-500">Admin sẽ kiểm tra và hạn chế / khoá tài khoản nếu xác minh có vi phạm hoặc gian lận.</p>
                <button onClick={() => setOpen(false)} className="mt-2 px-5 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold">Đóng</button>
              </div>
            ) : !user ? (
              <div className="text-center py-4 space-y-3">
                <p className="text-xs text-zinc-600">Vui lòng đăng nhập để gửi báo cáo vi phạm cho Admin.</p>
                <Link href="/dang-nhap" onClick={() => setOpen(false)} className="inline-block px-5 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold">Đăng nhập</Link>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-3">
                <p className="text-xs text-zinc-500 line-clamp-1">Đối tượng: <strong className="text-zinc-800">{targetTitle}</strong></p>
                <div className="space-y-1.5">
                  {REPORT_REASONS.map(r => (
                    <label key={r} className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${reason === r ? 'border-rose-500 bg-rose-50 font-bold text-rose-900' : 'border-zinc-200 text-zinc-700'}`}>
                      <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>
                <textarea value={detail} onChange={e => setDetail(e.target.value)} rows={2} placeholder="Mô tả thêm chi tiết (tuỳ chọn)..."
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs focus:outline-none focus:border-rose-500 resize-none" />
                <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs">
                  {busy ? '⏳ Đang gửi...' : 'Gửi báo cáo cho Admin'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
