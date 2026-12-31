'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'

const ADMIN_MENU = [
  { href: '/admin',              label: '📊 Tổng quan' },
  { href: '/admin/san-pham',     label: '🛒 Sản phẩm chay' },
  { href: '/admin/quan-an',      label: '🍽️ Quán chay & Claim' },
  { href: '/admin/mon-chay',     label: '🍳 Món chay (Công thức)' },
  { href: '/admin/tin-tuc',      label: '📰 Tin sức khoẻ & Nấu ăn' },
  { href: '/admin/don-hang',     label: '📦 Đơn hàng & Shop' },
  { href: '/admin/binh-luan',    label: '💬 Bình luận & Từ cấm' },
  { href: '/admin/vip-facebook', label: '📘 VIP Group FB & Mẹo' },
  { href: '/admin/thanh-vien',   label: '👥 Thành viên & Quyền' },
]

export default function AdminShell({ title, children }) {
  const pathname = usePathname()
  const { user, profile, loading, isAdmin } = useAuth()
  const [open, setOpen] = useState(false)

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-gray-400 text-sm">⏳ Đang kiểm tra quyền Admin...</div>
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 max-w-sm w-full text-center space-y-3">
          <div className="text-4xl">🔒</div>
          <h1 className="font-black text-lg text-gray-900">Khu vực chỉ dành cho Admin</h1>
          <p className="text-xs text-gray-500">
            {user
              ? `Tài khoản ${user.email} chưa có quyền admin. Vào Firebase Console → users/${user.uid} đổi role thành "admin".`
              : 'Vui lòng đăng nhập bằng tài khoản quản trị.'}
          </p>
          <div className="flex gap-2 justify-center pt-2">
            <Link href="/dang-nhap" className="bg-green-600 text-white text-xs font-bold px-4 py-2 rounded-full">Đăng nhập</Link>
            <Link href="/" className="bg-gray-100 text-gray-700 text-xs font-bold px-4 py-2 rounded-full">Về trang chủ</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar desktop */}
      <aside className="hidden lg:flex w-60 flex-col bg-[#052e16] text-white fixed inset-y-0 left-0 z-30">
        <div className="px-4 py-4 border-b border-white/10">
          <Link href="/" className="font-black text-base flex items-center gap-2">
            <span>🌿</span><span>Admin Ăn Chay</span>
          </Link>
          <p className="text-[11px] text-green-300/80 mt-0.5 truncate">{profile?.displayName || user.email}</p>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {ADMIN_MENU.map(m => {
            const active = pathname === m.href
            return (
              <Link key={m.href} href={m.href}
                className={`block px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${active ? 'bg-green-600 text-white' : 'text-green-100/80 hover:bg-white/10 hover:text-white'}`}>
                {m.label}
              </Link>
            )
          })}
        </nav>
        <div className="p-3 border-t border-white/10">
          <Link href="/" className="block text-center py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold">
            ← Xem website chính
          </Link>
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50" onClick={() => setOpen(false)}>
          <div className="w-64 bg-[#052e16] text-white h-full p-4 flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <span className="font-black">🌿 Admin Menu</span>
              <button onClick={() => setOpen(false)} className="text-white/70 text-lg">✕</button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto">
              {ADMIN_MENU.map(m => (
                <Link key={m.href} href={m.href} onClick={() => setOpen(false)}
                  className={`block px-3 py-2.5 rounded-xl text-sm font-bold ${pathname === m.href ? 'bg-green-600 text-white' : 'text-green-100/80'}`}>
                  {m.label}
                </Link>
              ))}
            </nav>
            <Link href="/" className="mt-3 block text-center py-2 rounded-xl bg-white/10 text-xs font-bold">← Về trang chủ</Link>
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 lg:pl-60 min-w-0">
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="lg:hidden p-2 rounded-lg bg-gray-100 font-bold text-sm">☰</button>
            <h1 className="font-black text-base sm:text-lg text-gray-900 truncate">{title || 'Quản trị hệ thống'}</h1>
          </div>
          <Link href="/" className="text-xs font-bold text-green-700 hover:underline">Xem web ↗</Link>
        </header>
        <div className="p-4 sm:p-6 max-w-6xl mx-auto">{children}</div>
      </div>
    </div>
  )
}
