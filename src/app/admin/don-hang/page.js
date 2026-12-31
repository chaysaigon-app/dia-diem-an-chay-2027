'use client'
import { useEffect, useState } from 'react'
import AdminShell from '@/components/AdminShell'
import { listAllOrdersAdmin, updateOrderStatus, deleteOrder } from '@/lib/db'
import { ORDER_STATUS, PAYMENT_MAP, fmtMoney, fmtDate } from '@/lib/constants'

export default function AdminDonHangPage() {
  const [orders, setOrders]   = useState([])
  const [shipFilter, setShip] = useState('')

  async function load() { setOrders(await listAllOrdersAdmin(150)) }
  useEffect(() => { load() }, [])

  const shown = shipFilter ? orders.filter(o => o.shippingMethod === shipFilter) : orders

  return (
    <AdminShell title={`📦 Đơn Hàng Toàn Sàn (${orders.length})`}>
      <div className="space-y-4">
        <div className="flex gap-1.5 flex-wrap">
          {[['', 'Tất cả'], ['delivery', '🚚 Giao tận nơi'], ['pickup', '🏪 Nhận tại quán']].map(([k, l]) => (
            <button key={k} onClick={() => setShip(k)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold ${shipFilter === k ? 'bg-cta-gradient text-white' : 'bg-white border border-purple-100 text-zinc-600'}`}>
              {l}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {shown.length === 0 ? <div className="bg-white rounded-2xl p-8 text-center text-zinc-400 text-sm">Chưa có đơn hàng.</div>
          : shown.map(o => {
            const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending
            const pm = PAYMENT_MAP[o.paymentMethod] || PAYMENT_MAP.cash
            return (
              <div key={o.id} className="bg-white rounded-2xl border border-purple-100 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-black text-sm">#{o.orderCode}</span>
                    <span className={`px-2 py-0.5 rounded-full font-black text-[10px] ${o.shippingMethod === 'pickup' ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-900'}`}>
                      {o.shippingMethod === 'pickup' ? '🏪 Tại quán 0đ' : `🚚 Giao tận nơi (Ship: ${fmtMoney(o.shippingFee)})`}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full font-bold ${st.cls}`}>{st.label}</span>
                    <span className="text-zinc-400">{fmtDate(o.createdAt)}</span>
                  </div>
                  <p>Khách: <strong>{o.buyerName}</strong> ({o.buyerPhone}) → Nhà hàng: <strong>{o.shopName}</strong></p>
                  <p className="font-black text-rose-600 text-sm">{fmtMoney(o.totalVnd)} ({pm.icon} {pm.label})</p>
                </div>
                <div className="flex gap-1.5">
                  <select value={o.status} onChange={e => updateOrderStatus(o.id, e.target.value).then(load)}
                    className="rounded-lg border border-purple-200 px-2.5 py-1.5 text-xs font-bold bg-white">
                    {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                  <button onClick={() => confirm('Xoá đơn này?') && deleteOrder(o.id).then(load)} className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold">Xoá</button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </AdminShell>
  )
}
