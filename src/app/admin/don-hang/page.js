'use client'
import { useEffect, useState } from 'react'
import AdminShell from '@/components/AdminShell'
import { listAllOrdersAdmin, updateOrderStatus, completeOrder, cancelOrder, deleteOrder } from '@/lib/db'
import { ORDER_STATUS, PAYMENT_MAP, fmtMoney, fmtDate } from '@/lib/constants'

export default function AdminDonHangPage() {
  const [orders, setOrders]   = useState([])
  const [stFilter, setSt]     = useState('')

  async function load() { setOrders(await listAllOrdersAdmin(150)) }
  useEffect(() => { load() }, [])

  const shown = stFilter ? orders.filter(o => o.status === stFilter) : orders
  const totalCompletedVal = orders.filter(o => o.status === 'completed').reduce((s, o) => s + (Number(o.totalVnd) || 0), 0)

  return (
    <AdminShell title={`📦 Đơn Hàng Toàn Sàn (${orders.length})`}>
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-purple-100 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5 flex-wrap">
            {[['', 'Tất cả'], ['pending', 'Chờ xử lý'], ['quoted', 'Báo phí ship'], ['preparing', 'Chuẩn bị'], ['shipping', 'Đang giao'], ['completed', 'Hoàn thành'], ['cancelled', 'Đã huỷ']].map(([k, l]) => (
              <button key={k} onClick={() => setSt(k)}
                className={`px-3 py-1.5 rounded-full text-xs font-extrabold ${stFilter === k ? 'bg-cta-gradient text-white' : 'bg-purple-50 text-purple-800'}`}>
                {l}
              </button>
            ))}
          </div>
          <p className="text-xs font-bold text-zinc-500">Tổng GMV hoàn thành: <strong className="text-emerald-600 text-sm">{fmtMoney(totalCompletedVal)}</strong></p>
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
                  {o.status === 'cancelled' && o.cancelReason && (
                    <p className="text-rose-600">Lý do huỷ ({o.cancelledBy || '—'}): {o.cancelReason}</p>
                  )}
                </div>
                <div className="flex gap-1.5 flex-wrap items-center">
                  {!['completed', 'cancelled'].includes(o.status) && (
                    <>
                      <button onClick={() => confirm(`Hoàn thành đơn #${o.orderCode}?`) && completeOrder(o, 'admin').then(load)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">🎉 Hoàn thành</button>
                      <button onClick={() => {
                        const r = prompt('Lý do huỷ đơn:', 'Admin huỷ đơn theo yêu cầu')
                        if (r !== null) cancelOrder(o.id, r, 'admin').then(load)
                      }} className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold">❌ Huỷ</button>
                    </>
                  )}
                  <select value={o.status} onChange={e => updateOrderStatus(o.id, e.target.value, '', 'admin').then(load)}
                    className="rounded-lg border border-purple-200 px-2 py-1.5 text-xs font-bold bg-white">
                    {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                  <button onClick={() => confirm('Xoá hẳn đơn này?') && deleteOrder(o.id).then(load)} className="px-2 py-1.5 rounded-lg bg-zinc-100 text-zinc-500 text-xs font-bold">Xoá</button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </AdminShell>
  )
}
