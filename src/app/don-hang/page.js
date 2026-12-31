'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { listOrdersByBuyer, buyerConfirmShippingQuote, updateOrderStatus } from '@/lib/db'
import { ORDER_STATUS, PAYMENT_MAP, fmtMoney, fmtDate, buildZalo } from '@/lib/constants'

export default function DonHangPage() {
  const { user, loading } = useAuth()
  const [orders, setOrders] = useState([])
  const [busy, setBusy]     = useState(true)
  const [msg, setMsg]       = useState('')

  async function load() {
    if (!user) return
    setBusy(true)
    setOrders(await listOrdersByBuyer(user.uid).catch(() => []))
    setBusy(false)
  }
  useEffect(() => { load() }, [user])

  if (loading) return <div className="p-10 text-center text-zinc-400">⏳ Đang tải...</div>
  if (!user) return (
    <div className="max-w-md mx-auto p-8 mt-8 bg-white rounded-3xl text-center">
      <Link href="/dang-nhap" className="bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-full">Đăng nhập xem đơn hàng</Link>
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div>
        <h1 className="text-xl font-black text-purple-950">📦 Đơn Hàng Tôi Đã Mua</h1>
        <p className="text-xs text-zinc-500">Xem báo giá phí giao hàng từ nhà hàng, bấm xác nhận để giao và hoàn thành đơn</p>
      </div>

      {msg && <div className="bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold p-3 rounded-xl">{msg}</div>}

      {busy ? <p className="text-center text-zinc-400 py-8">⏳ Đang tải...</p> : orders.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-purple-100">
          <p className="text-sm text-zinc-500 mb-3">Bạn chưa đặt đơn hàng nào.</p>
          <Link href="/san-pham" className="bg-cta-gradient text-white text-xs font-black px-5 py-2.5 rounded-full">Mua sắm ngay →</Link>
        </div>
      ) : orders.map(o => {
        const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending
        const isPickup = o.shippingMethod === 'pickup'
        const pm = PAYMENT_MAP[o.paymentMethod] || PAYMENT_MAP.cash

        return (
          <div key={o.id} className={`bg-white rounded-2xl border-2 p-4 space-y-3 shadow-sm ${o.status === 'quoted' ? 'border-fuchsia-400' : 'border-purple-100'}`}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-black text-sm">#{o.orderCode}</span>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isPickup ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-900'}`}>
                  {isPickup ? '🏪 Nhận tại quán (0đ)' : '🚚 Giao tận nơi'}
                </span>
                <span className="text-xs text-zinc-400">{fmtDate(o.createdAt)} · <strong>{o.shopName}</strong></span>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.cls}`}>{st.label}</span>
            </div>

            {/* Items & totals */}
            <div className="text-xs space-y-1 bg-purple-50/50 p-3 rounded-xl">
              {(o.items || []).map((it, i) => (
                <div key={i} className="flex justify-between"><span>{it.name} × {it.qty}</span><span className="font-bold">{fmtMoney(it.price * it.qty)}</span></div>
              ))}
              <div className="flex justify-between text-zinc-500 pt-1 border-t border-purple-100">
                <span>Phí giao hàng</span>
                <span className="font-bold text-purple-800">
                  {isPickup ? '0đ (Miễn phí)' : (o.status === 'pending' ? '⏳ Đang chờ nhà hàng báo giá' : fmtMoney(o.shippingFee))}
                </span>
              </div>
              <div className="flex justify-between font-black text-sm">
                <span>Tổng thanh toán ({pm.icon} {pm.label})</span>
                <span className="text-rose-600">{fmtMoney(o.totalVnd)}</span>
              </div>
            </div>

            {/* HỘP XÁC NHẬN PHÍ GIAO HÀNG (Khi nhà hàng đã báo giá -> status === 'quoted') */}
            {o.status === 'quoted' && (
              <div className="bg-fuchsia-50 border-2 border-fuchsia-300 rounded-2xl p-4 space-y-2.5">
                <p className="text-sm font-black text-fuchsia-950">💬 Nhà hàng đã báo giá giao hàng!</p>
                <div className="text-xs text-fuchsia-950 space-y-1">
                  <p>• Phí giao hàng: <strong className="text-rose-600 text-sm">{fmtMoney(o.shippingFee)}</strong></p>
                  {o.shippingQuoteNote && <p>• Ghi chú từ nhà hàng: <strong>{o.shippingQuoteNote}</strong></p>}
                  <p>• Tổng cộng thanh toán: <strong className="text-rose-600 text-sm">{fmtMoney(o.totalVnd)}</strong> ({pm.label})</p>
                </div>
                <div className="flex gap-2 flex-wrap pt-1">
                  <button
                    onClick={async () => {
                      await buyerConfirmShippingQuote(o.id)
                      setMsg(`✅ Bạn đã xác nhận phí ship cho đơn #${o.orderCode}! Nhà hàng sẽ chuẩn bị và giao hàng ngay.`)
                      load()
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-cta-gradient text-white font-black text-xs shadow">
                    ✅ Đồng ý phí ship &amp; Xác nhận giao hàng
                  </button>
                  <button
                    onClick={() => confirm('Huỷ đơn vì không đồng ý phí ship?') && updateOrderStatus(o.id, 'cancelled', 'Khách không đồng ý phí ship').then(load)}
                    className="py-2.5 px-4 rounded-xl bg-white border border-rose-200 text-rose-600 font-bold text-xs">
                    ❌ Huỷ đơn
                  </button>
                </div>
              </div>
            )}

            {/* Thông tin chuyển khoản nếu chọn Transfer */}
            {o.paymentMethod === 'transfer' && o.bankInfo?.account && o.status !== 'cancelled' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-950">
                🏦 <strong>CK cho nhà hàng:</strong> {o.bankInfo.bank} · <span className="font-mono font-bold">{o.bankInfo.account}</span> ({o.bankInfo.owner}) · ND: <strong>{o.orderCode}</strong>
              </div>
            )}

            <div className="flex gap-2 flex-wrap">
              {buildZalo(o.shopPhone) && (
                <a href={buildZalo(o.shopPhone)} target="_blank" rel="noreferrer" className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
                  💬 Nhắn Zalo nhà hàng
                </a>
              )}
              {o.shopPhone && (
                <a href={`tel:${o.shopPhone}`} className="px-3.5 py-1.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200">
                  📞 Gọi nhà hàng
                </a>
              )}
              {o.status === 'shipping' && (
                <button onClick={() => updateOrderStatus(o.id, 'completed').then(() => { setMsg('🎉 Cảm ơn bạn! Đơn hàng đã hoàn thành.'); load() })}
                  className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black">
                  🎉 Đã nhận hàng — Hoàn thành
                </button>
              )}
              {o.status === 'pending' && (
                <button onClick={() => confirm('Huỷ đơn hàng này?') && updateOrderStatus(o.id, 'cancelled', 'Khách huỷ đơn').then(load)}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold">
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
