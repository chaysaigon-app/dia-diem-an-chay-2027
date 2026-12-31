'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminShell from '@/components/AdminShell'
import { getAdminOverviewCounts } from '@/lib/db'

export default function AdminOverviewPage() {
  const [counts, setCounts]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getAdminOverviewCounts().then(setCounts).finally(() => setLoading(false))
  }, [])

  const cards = counts ? [
    { label: 'Sản phẩm chay',      val: counts.products,     badge: counts.pendingProducts ? `${counts.pendingProducts} chờ duyệt` : '', href: '/admin/san-pham',     cls: 'bg-green-50 text-green-800' },
    { label: 'Quán chay',          val: counts.restaurants,  badge: counts.claims ? `${counts.claims} claim mới` : '',                  href: '/admin/quan-an',      cls: 'bg-emerald-50 text-emerald-800' },
    { label: 'Món chay (Công thức)',val: counts.recipes,     badge: '',                                                                 href: '/admin/mon-chay',     cls: 'bg-amber-50 text-amber-800' },
    { label: 'Tin dinh dưỡng',     val: counts.articles,     badge: '',                                                                 href: '/admin/tin-tuc',      cls: 'bg-teal-50 text-teal-800' },
    { label: 'Đơn hàng toàn sàn',  val: counts.orders,       badge: counts.pendingOrders ? `${counts.pendingOrders} đơn mới` : '',      href: '/admin/don-hang',     cls: 'bg-purple-50 text-purple-800' },
    { label: 'VIP Group Facebook', val: counts.vipMembers,   badge: counts.pendingVipReqs ? `${counts.pendingVipReqs} chờ duyệt` : '',  href: '/admin/vip-facebook', cls: 'bg-blue-50 text-blue-800' },
    { label: 'Thành viên',         val: counts.users,        badge: '',                                                                 href: '/admin/thanh-vien',   cls: 'bg-gray-100 text-gray-800' },
  ] : []

  return (
    <AdminShell title="📊 Tổng quan hệ thống">
      <div className="space-y-6">
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(7)].map((_, i) => <div key={i} className="h-28 rounded-2xl bg-white animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {cards.map(c => (
              <Link key={c.label} href={c.href} className={`rounded-2xl p-4 border border-black/5 hover:shadow-md transition-all ${c.cls}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-3xl font-black">{c.val.toLocaleString('vi-VN')}</p>
                  {c.badge && <span className="text-[10px] font-black bg-red-500 text-white px-2 py-0.5 rounded-full">{c.badge}</span>}
                </div>
                <p className="text-xs font-bold mt-2 opacity-80">{c.label}</p>
              </Link>
            ))}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="font-black text-base text-gray-900 mb-3">⚡ Lối tắt quản trị nhanh</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
            {[
              { href: '/admin/vip-facebook', title: '📘 VIP Group FB & Mẹo Group', desc: 'Duyệt bill VIP, gia hạn, nhắn Zalo & kho mẹo đăng bài Group' },
              { href: '/admin/quan-an',      title: '🍽️ Quản lý 1000+ Quán Chay', desc: 'Lọc 34 tỉnh thành, sửa menu tham khảo, Import/Export JSON' },
              { href: '/admin/san-pham',     title: '🛒 Quản lý Sản Phẩm Chay', desc: 'Duyệt bài, ghim nổi bật trang chủ, import hàng loạt' },
              { href: '/admin/mon-chay',     title: '🍳 Quản lý Món Chay', desc: 'Thêm/sửa công thức 10 danh mục, import JSON' },
              { href: '/admin/tin-tuc',      title: '📰 Quản lý Tin Sức Khoẻ', desc: 'Đăng bài dinh dưỡng chay & kinh nghiệm nấu ăn' },
              { href: '/admin/binh-luan',    title: '💬 Bình luận & Từ cấm', desc: 'Xoá spam review/bình luận & cập nhật danh sách từ cấm' },
            ].map(item => (
              <Link key={item.href} href={item.href} className="p-4 rounded-2xl border border-gray-100 hover:border-green-300 hover:bg-green-50/40 transition-colors">
                <p className="font-extrabold text-gray-900">{item.title}</p>
                <p className="text-xs text-gray-500 mt-1">{item.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  )
}
