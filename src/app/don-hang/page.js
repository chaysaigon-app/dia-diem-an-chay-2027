'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { listOrdersByBuyer, buyerConfirmShippingQuote, completeOrder, cancelOrder } from '@/lib/db'
import { ORDER_STATUS, PAYMENT_MAP, CANCEL_REASONS_BUYER, fmtMoney, fmtDate, buildZalo } from '@/lib/constants'

const FILTER_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ báo ship' },
  { key: 'quoted', label: '💬 Duyệt phí ship' },
  { key: 'preparing', label: 'Đang chuẩn bị' },
  { key: 'shipping', label: 'Đang giao' },
  { key: 'completed', label: 'Hoàn thành' },
  { key: 'cancelled', label: 'Đã huỷ' },
]

export default function DonHangPage() {
  const { user, loading } = useAuth()
  const [orders, setOrders]       = useState([])
  const [filter, setFilter]       = useState('all')
  const [busy, setBusy]           = useState(true)
  const [msg, setMsg]             = useState('')
  const [cancelOrderObj, setCO]   = useState(null)
  const [cancelReason, setReason] = useState(CANCEL_REASONS_BUYER[0])

  async function load() {
    if (!user) return
    setBusy(true)
    setOrders(await listOrdersByBuyer(user.uid).catch(() => []))
    setBusy(false)
  }
  useEffect(() => { load() }, [user])

  if (loading) return <div className="p-10 text-center text-zinc-400">⏳ Đang tải...</div>
  if (!user) return (
    <div className="max-w-md mx-auto p-8 mt-8 bg-white rounded-3xl text-center space-y-3 border border-purple-100">
      <p className="font-black text-purple-950">Đăng nhập để xem lịch sử mua hàng</p>
      <Link href="/dang-nhap?redirect=/don-hang" className="inline-block bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-full">Đăng nhập ngay</Link>
    </div>
  )

  const totalSpent = orders.filter(o => o.status === 'completed').reduce((s, o) => s + (Number(o.totalVnd) || 0), 0)
  const shown = filter === 'all' ? orders : orders.filter(o => o.status === filter)

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      {cancelOrderObj && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setCO(null)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-3 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-black text-base text-rose-700">❌ Huỷ đơn #{cancelOrderObj.orderCode}</h3>
            <div className="space-y-1.5">
              {CANCEL_REASONS_BUYER.map(r => (
                <label key={r} className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${cancelReason === r ? 'border-rose-500 bg-rose-50 font-bold text-rose-900' : 'border-zinc-200'}`}>
                  <input type="radio" name="cr" checked={cancelReason === r} onChange={() => setReason(r)} /><span>{r}</span>
                </label>
              ))}
            </div>
            <input value={cancelReason} onChange={e => setReason(e.target.value)} placeholder="Lý do khác..." className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs" />
            <div className="flex gap-2">
              <button onClick={async () => { await cancelOrder(cancelOrderObj.id, cancelReason, 'buyer'); setCO(null); setMsg(`❌ Đã huỷ đơn #${cancelOrderObj.orderCode}`); load() }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-black text-xs">Xác nhận huỷ</button>
              <button onClick={() => setCO(null)} className="px-4 py-2.5 rounded-xl bg-zinc-100 font-bold text-xs">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* Header + Total Spent Card */}
      <div className="bg-mall-gradient text-white rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div>
          <h1 className="text-xl font-black">📦 Lịch Sử Mua Hàng</h1>
          <p className="text-xs text-purple-100 mt-0.5">Xác nhận báo giá phí giao hàng, hoàn thành hoặc huỷ đơn dễ dàng</p>
        </div>
        <div className="bg-white/15 backdrop-blur rounded-2xl px-4 py-2.5 text-right">
          <p className="text-[10px] text-purple-100 uppercase font-bold">Tổng số tiền đã mua</p>
          <p className="text-xl font-black text-yellow-300">{fmtMoney(totalSpent)}</p>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {FILTER_TABS.map(ft => {
          const cnt = ft.key === 'all' ? orders.length : orders.filter(o => o.status === ft.key).length
          return (
            <button key={ft.key} onClick={() => setFilter(ft.key)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold ${filter === ft.key ? 'bg-purple-900 text-yellow-300' : 'bg-white border border-purple-100 text-zinc-600'}`}>
              {ft.label} ({cnt})
            </button>
          )
        })}
      </div>

      {msg && <div className="bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold p-3 rounded-xl">{msg}</div>}

      {busy ? <p className="text-center text-zinc-400 py-8">⏳ Đang tải...</p> : shown.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-purple-100 space-y-2">
          <p className="text-sm text-zinc-500">Chưa có đơn hàng nào ở mục này.</p>
          <Link href="/san-pham" className="inline-block bg-cta-gradient text-white text-xs font-black px-5 py-2.5 rounded-full">Mua sắm ngay →</Link>
        </div>
      ) : shown.map(o => {
        const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending
        const isPickup = o.shippingMethod === 'pickup'
        const pm = PAYMENT_MAP[o.paymentMethod] || PAYMENT_MAP.cash
        const firstProdId = o.items?.[0]?.productId

        return (
          <div key={o.id} className={`bg-white rounded-2xl border-2 p-4 space-y-3 shadow-sm ${o.status === 'quoted' ? 'border-fuchsia-400' : 'border-purple-100'}`}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-black text-sm">#{o.orderCode}</span>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isPickup ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-900'}`}>
                  {isPickup ? '🏪 Tại quán (0đ)' : '🚚 Giao tận nơi'}
                </span>
                <span className="text-xs text-zinc-400">{fmtDate(o.createdAt)} · <strong>{o.shopName}</strong></span>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.cls}`}>{st.label}</span>
            </div>

            <div className="text-xs space-y-1 bg-purple-50/50 p-3 rounded-xl">
              {(o.items || []).map((it, i) => (
                <div key={i} className="flex justify-between"><span>{it.name} × {it.qty}</span><span className="font-bold">{fmtMoney(it.price * it.qty)}</span></div>
              ))}
              <div className="flex justify-between text-zinc-500 pt-1 border-t border-purple-100">
                <span>Phí giao hàng</span>
                <span className="font-bold text-purple-800">{isPickup ? '0đ (Miễn phí)' : (o.status === 'pending' ? '⏳ Đang chờ nhà hàng báo giá' : fmtMoney(o.shippingFee))}</span>
              </div>
              <div className="flex justify-between font-black text-sm">
                <span>Tổng thanh toán ({pm.icon} {pm.label})</span>
                <span className="text-rose-600">{fmtMoney(o.totalVnd)}</span>
              </div>
            </div>

            {o.status === 'quoted' && (
              <div className="bg-fuchsia-50 border-2 border-fuchsia-300 rounded-2xl p-4 space-y-2.5">
                <p className="text-sm font-black text-fuchsia-950">💬 Nhà hàng đã báo phí giao hàng: <span className="text-rose-600">{fmtMoney(o.shippingFee)}</span></p>
                {o.shippingQuoteNote && <p className="text-xs text-fuchsia-900">Ghi chú: <strong>{o.shippingQuoteNote}</strong></p>}
                <div className="flex gap-2 flex-wrap pt-1">
                  <button onClick={async () => { await buyerConfirmShippingQuote(o.id); setMsg(`✅ Đã đồng ý phí ship đơn #${o.orderCode}!`); load() }}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-cta-gradient text-white font-black text-xs shadow">
                    ✅ Đồng ý phí ship &amp; Xác nhận giao hàng
                  </button>
                  <button onClick={() => setCO(o)} className="py-2.5 px-4 rounded-xl bg-white border border-rose-200 text-rose-600 font-bold text-xs">
                    ❌ Huỷ đơn
                  </button>
                </div>
              </div>
            )}

            {o.status === 'cancelled' && o.cancelReason && (
              <p className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-xl">
                ❌ <strong>Đã huỷ{o.cancelledBy === 'seller' ? ' bởi Nhà hàng' : o.cancelledBy === 'buyer' ? ' bởi Bạn' : ''}:</strong> {o.cancelReason}
              </p>
            )}

            <div className="flex gap-2 flex-wrap">
              {buildZalo(o.shopPhone) && <a href={buildZalo(o.shopPhone)} target="_blank" rel="noreferrer" className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">💬 Zalo nhà hàng</a>}
              {o.shopPhone && <a href={`tel:${o.shopPhone}`} className="px-3.5 py-1.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200">📞 Gọi nhà hàng</a>}
              {['preparing', 'shipping'].includes(o.status) && (
                <button onClick={async () => { if (!confirm('Xác nhận đã nhận hàng và hoàn thành đơn?')) return; await completeOrder(o, 'buyer'); setMsg('🎉 Đơn hàng đã hoàn thành!'); load() }}
                  className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black">
                  🎉 Đã nhận hàng — Hoàn thành
                </button>
              )}
              {['pending', 'preparing', 'shipping'].includes(o.status) && (
                <button onClick={() => setCO(o)} className="px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold">❌ Huỷ đơn</button>
              )}
              {o.status === 'completed' && firstProdId && (
                <Link href={`/san-pham/${firstProdId}`} className="px-3.5 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold">⭐ Đánh giá &amp; Mua lại</Link>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
