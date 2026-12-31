'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { PLATFORM_DISCLAIMER } from '@/lib/constants'

const SUB_NAV = [
  { href: '/san-pham',                   label: '🛍️ Sản Phẩm Chay' },
  { href: '/san-pham?shipping=delivery', label: '🚚 Giao Tận Nơi' },
  { href: '/san-pham?shipping=pickup',   label: '🏪 Nhận Tại Nhà Hàng (0đ)' },
  { href: '/gian-hang',                  label: '🍽️ Nhà Hàng & Shop' },
  { href: '/tin-tuc',                    label: '📰 Sức Khoẻ & Dinh Dưỡng' },
  { href: '/nang-cap-vip',               label: '⭐ VIP Member (>10 SP)' },
  { href: '/quy-dinh',                   label: '⚖️ Quy Định & Miễn Trừ' },
]

const HOT_KEYWORDS = ['Chả lụa chay', 'Cơm chay', 'Nước tương', 'Đồ khô', 'Cấp đông', 'Sữa hạt']

const BOTTOM_LINKS = [
  { href: '/',          icon: '🛍️', label: 'Sàn Chay' },
  { href: '/gian-hang', icon: '🏪', label: 'Nhà Hàng' },
  { href: '/dang-bai',  icon: '➕', label: 'Đăng Bán', primary: true },
  { href: '/don-hang',  icon: '📦', label: 'Đơn Mua' },
  { href: '/dashboard', icon: '👤', label: 'Tôi' },
]

export default function LayoutShell({ children }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, profile, isAdmin, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [kw, setKw]             = useState('')

  if (pathname?.startsWith('/admin')) return <>{children}</>

  function submitSearch(e) {
    e.preventDefault()
    const q = kw.trim()
    router.push(q ? `/san-pham?q=${encodeURIComponent(q)}` : '/san-pham')
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f2f8] text-zinc-900">
      <header className="sticky top-0 z-40 shadow-md">
        <div className="hidden md:block bg-[#3b0764] text-purple-100/90 text-[11px] font-semibold">
          <div className="max-w-7xl mx-auto px-4 h-8 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/dashboard" className="hover:text-yellow-300">Kênh Nhà Hàng / Người Bán</Link>
              <span className="opacity-30">|</span>
              <Link href="/dang-bai" className="hover:text-yellow-300">Đăng 10 Sản Phẩm Miễn Phí</Link>
              <span className="opacity-30">|</span>
              <Link href="/quy-dinh" className="hover:text-yellow-300">⚖️ Web 0đ Phí · Quy Định Hoạt Động</Link>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/nang-cap-vip" className="hover:text-yellow-300">⭐ VIP Member Web</Link>
              <span className="opacity-30">|</span>
              <Link href="/dang-ky-vip-facebook" className="hover:text-yellow-300">📘 VIP Group FB</Link>
              <span className="opacity-30">|</span>
              <Link href="/don-hang" className="hover:text-yellow-300">📦 Đơn Mua &amp; Xác Nhận Ship</Link>
              {isAdmin && (
                <>
                  <span className="opacity-30">|</span>
                  <Link href="/admin" className="text-yellow-300 font-extrabold hover:underline">⚙️ Trang Admin</Link>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="bg-mall-gradient text-white">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 flex items-center gap-2.5 sm:gap-5">
            <Link href="/" className="flex items-center gap-2 flex-shrink-0 group">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white text-purple-700 flex items-center justify-center text-xl sm:text-2xl shadow-sm group-hover:scale-105 transition-transform">
                🪷
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="font-black text-base tracking-tight text-white">
                  CHỢ CHAY <span className="text-yellow-300">VN</span>
                </p>
                <p className="text-[10px] text-purple-100/80 font-semibold">Không Thu Phí · Trực Tiếp Từ Quán</p>
              </div>
            </Link>

            <div className="flex-1 min-w-0">
              <form onSubmit={submitSearch} className="flex items-center bg-white rounded-xl p-1 shadow-inner">
                <input value={kw} onChange={e => setKw(e.target.value)}
                  placeholder="Tìm sản phẩm chay, món ăn chay, tên nhà hàng..."
                  className="flex-1 min-w-0 px-3 py-1.5 text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none bg-transparent" />
                <button type="submit" className="bg-cta-gradient hover:opacity-95 text-white font-extrabold text-xs sm:text-sm px-3.5 sm:px-5 py-1.5 rounded-lg flex-shrink-0">
                  🔍
                </button>
              </form>
              <div className="hidden lg:flex items-center gap-2.5 mt-1 px-1 text-[11px] text-purple-100/90">
                {HOT_KEYWORDS.map(k => (
                  <Link key={k} href={`/san-pham?q=${encodeURIComponent(k)}`} className="hover:text-yellow-300">{k}</Link>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <Link href="/dang-bai" className="hidden sm:inline-flex items-center gap-1 bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-black text-xs px-3.5 py-2 rounded-xl shadow-sm">
                + Đăng bán
              </Link>
              <Link href="/don-hang" title="Đơn mua của tôi" className="hidden md:flex items-center justify-center w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white text-lg">
                📦
              </Link>

              {user ? (
                <div className="relative">
                  <button onClick={() => setMenuOpen(p => !p)}
                    className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl px-2 py-1.5">
                    <span className="w-6 h-6 rounded-lg bg-yellow-400 text-purple-950 text-xs font-black flex items-center justify-center">
                      {(profile?.displayName || user.displayName || 'U')[0].toUpperCase()}
                    </span>
                    <span className="hidden lg:block text-xs font-bold max-w-[85px] truncate">
                      {profile?.displayName || user.displayName || 'Tài khoản'}
                    </span>
                  </button>
                  {menuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                      <div className="absolute right-0 mt-2 w-56 bg-white text-zinc-900 rounded-2xl shadow-2xl border border-purple-100 py-1.5 z-50 text-sm">
                        <div className="px-4 py-2.5 border-b border-purple-50 bg-purple-50/50">
                          <p className="font-extrabold text-purple-950 truncate">{profile?.displayName || user.displayName}</p>
                          <p className="text-[11px] text-zinc-400 truncate">{user.email}</p>
                        </div>
                        <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-purple-50 font-semibold">🏪 Kênh Nhà Hàng &amp; Báo Giá Ship</Link>
                        <Link href="/don-hang" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-purple-50 font-semibold">📦 Đơn mua &amp; Xác nhận ship</Link>
                        <Link href="/dang-bai" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-purple-50 font-semibold">➕ Đăng sản phẩm (10 SP free)</Link>
                        <Link href="/nang-cap-vip" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-purple-50 font-semibold">⭐ Nâng cấp VIP Member (&gt;10 SP)</Link>
                        <Link href="/dang-ky-vip-facebook" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-purple-50 font-semibold">📘 VIP Group Facebook</Link>
                        <Link href="/quy-dinh" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-purple-50 font-semibold">⚖️ Quy định &amp; Miễn trừ</Link>
                        {isAdmin && (
                          <>
                            <div className="my-1 border-t border-purple-100" />
                            <Link href="/admin" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-purple-700 font-black hover:bg-purple-50">⚙️ Quản trị Admin</Link>
                          </>
                        )}
                        <div className="my-1 border-t border-zinc-100" />
                        <button onClick={async () => { setMenuOpen(false); await logout(); router.push('/') }}
                          className="w-full text-left px-4 py-2 text-rose-600 hover:bg-rose-50 font-semibold">🚪 Đăng xuất</button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <Link href="/dang-nhap" className="bg-white hover:bg-yellow-300 text-purple-900 font-black text-xs px-3.5 py-2 rounded-xl shadow-sm">
                  Đăng nhập
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white border-b border-purple-100">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 flex items-center gap-1 overflow-x-auto no-scrollbar">
            {SUB_NAV.map(item => {
              const baseHref = item.href.split('?')[0]
              const active = pathname === baseHref && !item.href.includes('?')
              return (
                <Link key={item.href} href={item.href}
                  className={`flex-shrink-0 px-3.5 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
                    active ? 'border-purple-600 text-purple-700 bg-purple-50/40' : 'border-transparent text-zinc-600 hover:text-purple-700'
                  }`}>
                  {item.label}
                </Link>
              )
            })}
          </div>
        </div>
      </header>

      <main className="flex-1 pb-20 md:pb-10">{children}</main>

      {/* Footer + Clear Disclaimer Banner */}
      <footer className="bg-white border-t-4 border-purple-600 mt-8 pb-20 md:pb-0">
        <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
          {/* Mục Miễn trừ trách nhiệm nổi bật */}
          <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 text-xs text-purple-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-black text-sm text-purple-900 mb-1">{PLATFORM_DISCLAIMER.title}</p>
              <p className="leading-relaxed text-zinc-700">{PLATFORM_DISCLAIMER.short}</p>
            </div>
            <Link href="/quy-dinh" className="flex-shrink-0 px-4 py-2 rounded-xl bg-purple-700 text-white font-extrabold text-xs text-center">
              Xem chi tiết →
            </Link>
          </div>

          <div className="hidden md:grid grid-cols-4 gap-6 text-xs text-zinc-500 pt-2">
            <div className="col-span-2">
              <p className="font-black text-purple-950 text-base mb-1.5">🪷 CHỢ CHAY VN · diadiemanchay.com</p>
              <p className="leading-relaxed max-w-md">
                Nền tảng kết nối trực tiếp người mua và nhà hàng chay — không thu phí giao dịch, đăng 10 sản phẩm miễn phí.
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="font-extrabold text-zinc-900 uppercase">Mua sắm</p>
              <Link href="/san-pham" className="block hover:text-purple-700">Sản phẩm chay</Link>
              <Link href="/gian-hang" className="block hover:text-purple-700">Nhà hàng &amp; Shop chay</Link>
              <Link href="/tin-tuc" className="block hover:text-purple-700">Sức khoẻ &amp; Dinh dưỡng</Link>
            </div>
            <div className="space-y-1.5">
              <p className="font-extrabold text-zinc-900 uppercase">Chính sách &amp; VIP</p>
              <Link href="/quy-dinh" className="block hover:text-purple-700">⚖️ Quy định &amp; Miễn trừ trách nhiệm</Link>
              <Link href="/nang-cap-vip" className="block hover:text-purple-700">⭐ VIP Member Website (&gt;10 SP)</Link>
              <Link href="/dang-ky-vip-facebook" className="block hover:text-purple-700">📘 VIP Group Facebook</Link>
              <Link href="/dashboard" className="block hover:text-purple-700">🏪 Kênh Nhà Hàng / Người Bán</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-purple-100 px-1 py-1.5 flex items-center justify-around shadow-[0_-4px_16px_rgba(109,40,217,0.10)]">
        {BOTTOM_LINKS.map(item => {
          const dest = (item.href === '/dashboard' || item.href === '/don-hang') && !user ? '/dang-nhap' : item.href
          const active = item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href)
          return (
            <Link key={item.href} href={dest}
              className={`flex flex-col items-center justify-center flex-1 py-0.5 ${item.primary || active ? 'text-purple-700' : 'text-zinc-400'}`}>
              <span className={item.primary
                ? 'w-10 h-10 -mt-4 rounded-2xl bg-cta-gradient text-white flex items-center justify-center text-lg shadow-lg shadow-purple-500/40 border-2 border-white'
                : 'text-lg leading-none'}>
                {item.icon}
              </span>
              <span className={`text-[10px] mt-0.5 ${active || item.primary ? 'font-extrabold' : 'font-semibold'}`}>{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
