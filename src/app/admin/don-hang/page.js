'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminShell from '@/components/AdminShell'
import { listAllOrdersAdmin, updateOrderStatus, deleteOrder, listShopsAdmin, adminUpdateShop } from '@/lib/db'
import { ORDER_STATUS, fmtVnd, fmtDate } from '@/lib/constants'

export default function AdminDonHangShopPage() {
  const [tab, setTab]       = useState('orders')
  const [orders, setOrders] = useState([])
  const [shops, setShops]   = useState([])

  async function load() {
    const [o, s] = await Promise.all([listAllOrdersAdmin(150), listShopsAdmin(150)])
    setOrders(o); setShops(s)
  }
  useEffect(() => { load() }, [])

  return (
    <AdminShell title="📦 Quản lý Đơn hàng & Gian hàng Shop">
      <div className="space-y-4">
        <div className="flex gap-2">
          <button onClick={() => setTab('orders')} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'orders' ? 'bg-green-600 text-white' : 'bg-white border'}`}>
            📦 Đơn hàng toàn sàn ({orders.length})
          </button>
          <button onClick={() => setTab('shops')} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'shops' ? 'bg-green-600 text-white' : 'bg-white border'}`}>
            🏪 Gian hàng Shop ({shops.length})
          </button>
        </div>

        {tab === 'orders' ? (
          <div className="space-y-3">
            {orders.length === 0 ? <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-sm">Chưa có đơn hàng.</div>
            : orders.map(o => {
              const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending
              return (
                <div key={o.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-sm">#{o.orderCode}</span>
                      <span className={`px-2 py-0.5 rounded-full font-bold ${st.cls}`}>{st.label}</span>
                      <span className="text-gray-400">{fmtDate(o.createdAt)}</span>
                    </div>
                    <p>Khách: <strong>{o.buyerName}</strong> ({o.buyerPhone}) → Shop: <strong>{o.sellerName}</strong></p>
                    <p className="font-black text-green-700 text-sm">{fmtVnd(o.totalVnd)} ({o.paymentMethod})</p>
                  </div>
                  <div className="flex gap-1.5 flex-wrap">
                    <select value={o.status} onChange={e => updateOrderStatus(o.id, e.target.value).then(load)}
                      className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-bold bg-white">
                      {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                    <button onClick={() => confirm('Xoá đơn này?') && deleteOrder(o.id).then(load)} className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold">Xoá</button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 divide-y">
            {shops.length === 0 ? <p className="p-8 text-center text-gray-400 text-sm">Chưa có gian hàng nào.</p>
            : shops.map(s => (
              <div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Link href={`/shop/${s.slug}`} target="_blank" className="font-black text-sm text-gray-900 hover:text-green-700">
                    {s.name} {s.verified && <span className="text-green-600">✓</span>}
                  </Link>
                  <p className="text-xs text-gray-500">/shop/{s.slug} · 📞 {s.phone} · 📍 {s.province}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => adminUpdateShop(s.id, { verified: !s.verified }).then(load)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${s.verified ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                    {s.verified ? '✓ Đã xác minh' : 'Cấp xác minh'}
                  </button>
                  <button onClick={() => adminUpdateShop(s.id, { status: s.status === 'active' ? 'suspended' : 'active' }).then(load)}
                    className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold">
                    {s.status === 'active' ? 'Tạm khoá' : 'Mở lại'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  )
}
