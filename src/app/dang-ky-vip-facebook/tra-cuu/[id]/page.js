'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getVipFbRequest } from '@/lib/db'
import { VIP_FB_DURATION_LABEL, fmtVnd, fmtDate } from '@/lib/constants'

export default function TraCuuVipFbPage({ params }) {
  const { id } = params
  const [req, setReq] = useState(null)
  const [loading, setLoad] = useState(true)
  useEffect(() => { getVipFbRequest(id).then(setReq).finally(() => setLoad(false)) }, [id])

  if (loading) return <div className="p-10 text-center text-zinc-400">⏳ Đang tra cứu...</div>
  if (!req) return <div className="max-w-md mx-auto p-8 text-center"><p className="font-bold mb-3">Không tìm thấy mã này</p><Link href="/dang-ky-vip-facebook" className="text-purple-700 font-bold underline">← Đăng ký VIP</Link></div>

  const badge = req.status === 'done' ? { label: '✅ Đã duyệt VIP', cls: 'bg-emerald-100 text-emerald-800' }
    : req.status === 'rejected' ? { label: '❌ Đã từ chối', cls: 'bg-rose-100 text-rose-700' }
    : { label: '⏳ Chờ Admin duyệt', cls: 'bg-amber-100 text-amber-800' }

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      <div className="bg-white rounded-3xl border border-purple-100 p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h1 className="font-black text-lg text-purple-950">📘 Trạng thái VIP Group FB</h1>
          <span className={`text-xs font-extrabold px-3 py-1 rounded-full ${badge.cls}`}>{badge.label}</span>
        </div>
        <div className="text-sm space-y-1.5 bg-purple-50/50 p-4 rounded-2xl">
          <p><strong>Họ tên:</strong> {req.hoTen}</p>
          <p><strong>Zalo:</strong> {req.zalo}</p>
          <p><strong>Gói:</strong> {VIP_FB_DURATION_LABEL[req.duration] || req.duration} — {fmtVnd(req.price)}</p>
          <p><strong>Ngày gửi:</strong> {fmtDate(req.createdAt)}</p>
        </div>
        {req.adminReply && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-sm text-emerald-950 whitespace-pre-line">
            <p className="font-black mb-1">💬 Phản hồi từ Admin:</p>{req.adminReply}
          </div>
        )}
        <Link href="/dang-ky-vip-facebook" className="block text-center text-xs font-bold text-purple-700 hover:underline">← Quay lại trang VIP Group</Link>
      </div>
    </div>
  )
}
