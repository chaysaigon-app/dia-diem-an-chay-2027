'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminShell from '@/components/AdminShell'
import { getAdminOverviewCounts } from '@/lib/db'

export default function AdminOverviewPage() {
  const [counts, setCounts]   = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { getAdminOverviewCounts().then(setCounts).finally(() => setLoading(false)) }, [])

  const cards = counts ? [
    { label: 'Sản phẩm chay',          val: counts.products,     badge: counts.pendingProducts ? `${counts.pendingProducts} chờ duyệt` : '',           href: '/admin/san-pham',     cls: 'bg-purple-50 text-purple-900' },
    { label: 'Nhà hàng & Shop',        val: counts.shops,        badge: counts.claims ? `${counts.claims} claim mới` : '',                             href: '/admin/gian-hang',    cls: 'bg-fuchsia-50 text-fuchsia-900' },
    { label: 'Đơn hàng toàn sàn',      val: counts.orders,       badge: counts.pendingOrders ? `${counts.pendingOrders} đơn mới` : '',                 href: '/admin/don-hang',     cls: 'bg-amber-50 text-amber-900' },
    { label: 'VIP Member (>10 SP)',    val: counts.pendingVipSellerReqs, badge: counts.pendingVipSellerReqs ? 'Đơn chờ duyệt' : '',                     href: '/admin/vip-member',   cls: 'bg-yellow-50 text-amber-900' },
    { label: 'Tin dinh dưỡng',         val: counts.articles,     badge: '',                                                                            href: '/admin/tin-tuc',      cls: 'bg-emerald-50 text-emerald-900' },
    { label: 'Thành viên web',         val: counts.users,        badge: '',                                                                            href: '/admin/thanh-vien',   cls: 'bg-zinc-100 text-zinc-900' },
    { label: 'Tool VIP Group FB',      val: counts.vipFbMembers, badge: counts.pendingVipFbReqs ? `${counts.pendingVipFbReqs} chờ duyệt` : 'Độc lập',  href: '/admin/vip-facebook', cls: 'bg-blue-50 text-blue-900' },
  ] : []

  return (
    <AdminShell title="📊 Tổng Quan Hệ Thống">
      <div className="space-y-6">
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{[...Array(7)].map((_, i) => <div key={i} className="h-28 rounded-2xl bg-white animate-pulse" />)}</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {cards.map(c => (
              <Link key={c.label} href={c.href} className={`rounded-2xl p-4 border border-black/5 hover:shadow-md transition-all ${c.cls}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-3xl font-black">{c.val.toLocaleString('vi-VN')}</p>
                  {c.badge && <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${c.badge === 'Độc lập' ? 'bg-blue-600 text-white' : 'bg-rose-600 text-white'}`}>{c.badge}</span>}
                </div>
                <p className="text-xs font-bold mt-2 opacity-80">{c.label}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  )
}
