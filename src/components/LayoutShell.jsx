'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'

const TOP_LINKS = [
  { href: '/san-pham', label: '🛒 Sản phẩm' },
  { href: '/quan-an',  label: '🍽️ Quán chay' },
  { href: '/mon-chay', label: '🍳 Món chay' },
  { href: '/tin-tuc',  label: '📰 Dinh dưỡng' },
  { href: '/dang-ky-vip-facebook', label: '📘 VIP Group' },
]

const BOTTOM_LINKS = [
  { href: '/',          icon: '🛒', label: 'Chợ chay' },
  { href: '/quan-an',   icon: '🍽️', label: 'Quán chay' },
  { href: '/dang-bai',  icon: '➕', label: 'Đăng bài', primary: true },
  { href: '/mon-chay',  icon: '🍳', label: 'Món chay' },
  { href: '/dashboard', icon: '👤', label: 'Tài khoản' },
]

export default function LayoutShell({ children }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, profile, isAdmin, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  // Khu vực Admin tự dùng AdminShell riêng
  if (pathname?.startsWith('/admin')) {
    return <>{children}</>
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f8f5] text-gray-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-green-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-black text-gray-900 flex-shrink-0">
            <span className="w-8 h-8 rounded-xl bg-green-600 text-white flex items-center justify-center text-lg">🌿</span>
            <span className="text-base tracking-tight">
              Địa Điểm <span className="text-green-600">Ăn Chay</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {TOP_LINKS.map(l => {
              const active = pathname === l.href || pathname?.startsWith(l.href + '/')
              return (
                <Link key={l.href} href={l.href}
                  className={`px-3 py-1.5 rounded-xl text-sm font-bold transition-colors ${active ? 'bg-green-50 text-green-700' : 'text-gray-600 hover:bg-gray-50 hover:text-green-700'}`}>
                  {l.label}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/dang-bai"
              className="hidden sm:inline-flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-full transition-colors">
              + Đăng bài
            </Link>

            {user ? (
              <div className="relative">
                <button onClick={() => setMenuOpen(p => !p)}
                  className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-green-50 border border-green-200 hover:bg-green-100 transition-colors">
                  <span className="w-7 h-7 rounded-full bg-green-600 text-white text-xs font-black flex items-center justify-center">
                    {(profile?.displayName || user.displayName || 'U')[0].toUpperCase()}
                  </span>
                  <span className="hidden sm:block text-xs font-bold text-green-900 max-w-[90px] truncate">
                    {profile?.displayName || user.displayName || 'Tài khoản'}
                  </span>
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 py-1.5 z-50 text-sm">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="font-bold text-gray-900 truncate">{profile?.displayName || user.displayName}</p>
                        <p className="text-xs text-gray-400 truncate">{user.email}</p>
                      </div>
                      <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-green-50 font-medium">🏪 Kênh người bán</Link>
                      <Link href="/don-hang" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-green-50 font-medium">📦 Đơn mua của tôi</Link>
                      <Link href="/dang-bai" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-green-50 font-medium">➕ Đăng sản phẩm / quán / món</Link>
                      <Link href="/tin-tuc" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-green-50 font-medium md:hidden">📰 Tin sức khoẻ & dinh dưỡng</Link>
                      <Link href="/dang-ky-vip-facebook" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-green-50 font-medium md:hidden">📘 VIP Group Facebook</Link>
                      {isAdmin && (
                        <>
                          <div className="my-1 border-t border-gray-100" />
                          <Link href="/admin" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-purple-700 font-extrabold hover:bg-purple-50">
                            ⚙️ Quản trị Admin
                          </Link>
                        </>
                      )}
                      <div className="my-1 border-t border-gray-100" />
                      <button onClick={async () => { setMenuOpen(false); await logout(); router.push('/') }}
                        className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 font-medium">
                        🚪 Đăng xuất
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link href="/dang-nhap"
                className="bg-gray-900 hover:bg-green-700 text-white text-xs font-extrabold px-4 py-2 rounded-full transition-colors">
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-8">{children}</main>

      {/* Footer (desktop) */}
      <footer className="hidden md:block bg-white border-t border-green-100 mt-12">
        <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-3 gap-6 text-sm text-gray-500">
          <div>
            <p className="font-black text-gray-900 text-base mb-2">🌿 Địa Điểm Ăn Chay</p>
            <p className="text-xs leading-relaxed">
              Chợ sản phẩm chay đa nhà bán hàng, danh bạ quán chay 34 tỉnh thành & kho công thức món chay thuần Việt.
            </p>
          </div>
          <div className="space-y-1.5 text-xs">
            <p className="font-bold text-gray-800 mb-2">Khám phá</p>
            <Link href="/san-pham" className="block hover:text-green-700">Sản phẩm chay</Link>
            <Link href="/quan-an" className="block hover:text-green-700">Quán chay 34 tỉnh thành</Link>
            <Link href="/mon-chay" className="block hover:text-green-700">Công thức món chay</Link>
            <Link href="/tin-tuc" className="block hover:text-green-700">Sức khoẻ & Dinh dưỡng chay</Link>
          </div>
          <div className="space-y-1.5 text-xs">
            <p className="font-bold text-gray-800 mb-2">Dành cho thành viên</p>
            <Link href="/dang-bai" className="block hover:text-green-700">Đăng bán sản phẩm / Thêm quán / Món chay</Link>
            <Link href="/dashboard" className="block hover:text-green-700">Kênh người bán & Quản lý shop</Link>
            <Link href="/dang-ky-vip-facebook" className="block hover:text-green-700">Đăng ký VIP Group Facebook Ăn Chay Sài Gòn</Link>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-green-100 px-1 py-1.5 flex items-center justify-around shadow-[0_-2px_12px_rgba(0,0,0,0.06)]">
        {BOTTOM_LINKS.map(item => {
          const dest = item.href === '/dashboard' && !user ? '/dang-nhap' : item.href
          const active = item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href)
          return (
            <Link key={item.href} href={dest}
              className={`flex flex-col items-center justify-center flex-1 py-0.5 rounded-xl transition-colors ${
                item.primary
                  ? 'text-green-700'
                  : active ? 'text-green-700' : 'text-gray-400'
              }`}>
              <span className={item.primary ? 'w-9 h-9 -mt-3 rounded-full bg-green-600 text-white flex items-center justify-center text-base shadow-md' : 'text-lg leading-none'}>
                {item.icon}
              </span>
              <span className={`text-[10px] mt-0.5 ${active || item.primary ? 'font-extrabold' : 'font-semibold'}`}>
                {item.label}
              </span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
