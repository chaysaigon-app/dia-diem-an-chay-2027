'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { listOrdersByBuyer, updateOrderStatus } from '@/lib/db'
import { ORDER_STATUS, fmtVnd, fmtDate, buildZalo } from '@/lib/constants'

export default function DonHangPage() {
  const { user, loading } = useAuth()
  const [orders, setOrders] = useState([])
  const [busy, setBusy]     = useState(true)

  async function load() {
    if (!user) return
    setBusy(true)
    setOrders(await listOrdersByBuyer(user.uid).catch(() => []))
    setBusy(false)
  }
  useEffect(() => { load() }, [user])

  if (loading) return <div className="p-10 text-center text-gray-400">⏳ Đang tải...</div>
  if (!user) return (
    <div className="max-w-md mx-auto p-8 mt-8 bg-white rounded-3xl text-center">
      <Link href="/dang-nhap" className="bg-green-600 text-white font-bold text-sm px-6 py-2.5 rounded-full">Đăng nhập xem đơn hàng</Link>
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <h1 className="text-xl font-black text-gray-900">📦 Đơn Hàng Tôi Đã Mua</h1>
      {busy ? <p className="text-center text-gray-400 py-8">⏳ Đang tải...</p> : orders.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-green-100">
          <p className="text-sm text-gray-500 mb-3">Bạn chưa đặt đơn hàng nào.</p>
          <Link href="/san-pham" className="bg-green-600 text-white text-xs font-extrabold px-5 py-2.5 rounded-full">Đi chợ chay →</Link>
        </div>
      ) : orders.map(o => {
        const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending
        return (
          <div key={o.id} className="bg-white rounded-2xl border border-green-100 p-4 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <span className="font-mono font-black text-sm">#{o.orderCode}</span>
                <span className="text-xs text-gray-400 ml-2">{fmtDate(o.createdAt)} · Shop: <strong>{o.sellerName}</strong></span>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.cls}`}>{st.label}</span>
            </div>
            <div className="text-xs space-y-1 bg-gray-50 p-3 rounded-xl">
              {(o.items || []).map((it, i) => (
                <div key={i} className="flex justify-between">
                  <span>{it.name} × {it.qty}</span>
                  <span className="font-bold">{fmtVnd(it.price * it.qty)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-1.5 border-t border-gray-200 font-black text-sm">
                <span>Tổng cộng</span>
                <span className="text-green-700">{fmtVnd(o.totalVnd)}</span>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              {buildZalo(o.sellerPhone) && (
                <a href={buildZalo(o.sellerPhone)} target="_blank" rel="noreferrer"
                  className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
                  💬 Nhắn Zalo shop
                </a>
              )}
              {o.status === 'shipping' && (
                <button onClick={() => updateOrderStatus(o.id, 'completed').then(load)}
                  className="px-3.5 py-1.5 rounded-xl bg-green-600 text-white text-xs font-bold">
                  ✅ Đã nhận được hàng
                </button>
              )}
              {o.status === 'pending' && (
                <button onClick={() => confirm('Huỷ đơn hàng này?') && updateOrderStatus(o.id, 'cancelled').then(load)}
                  className="px-3.5 py-1.5 rounded-xl bg-red-50 text-red-600 text-xs font-bold">
                  Huỷ đơn
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
