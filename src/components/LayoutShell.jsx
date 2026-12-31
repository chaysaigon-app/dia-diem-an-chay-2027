'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { PLATFORM_DISCLAIMER, ADMIN_CONTACT } from '@/lib/constants'

const SUB_NAV = [
  { href: '/san-pham',  label: '🛍️ Sản Phẩm Chay' },
  { href: '/gian-hang', label: '🏪 Nhà Hàng & Shop' },
  { href: '/tin-tuc',   label: '🌿 Ăn Chay Sống Khoẻ' },
]

const HOT_KEYWORDS = ['Chả lụa chay', 'Cơm chay', 'Nước tương', 'Đồ khô', 'Cấp đông', 'Sữa hạt']

const BOTTOM_LINKS = [
  { href: '/',          icon: '🪷', label: 'Chợ Sen' },
  { href: '/gian-hang', icon: '🏪', label: 'Nhà Hàng' },
  { href: '/dang-bai',  icon: '➕', label: 'Bán 0đ', primary: true },
  { href: '/tin-tuc',   icon: '🌿', label: 'Sống Khoẻ' },
  { href: '/dashboard', icon: '👤', label: 'Tôi' },
]

export default function LayoutShell({ children }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, profile, isAdmin, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [kw, setKw]             = useState('')

  if (pathname?.startsWith('/admin')) return <>{children}</>
  const isProductDetail = Boolean(pathname && /^\/san-pham\/[^/]+/.test(pathname))

  function submitSearch(e) {
    e.preventDefault()
    const q = kw.trim()
    router.push(q ? `/san-pham?q=${encodeURIComponent(q)}` : '/san-pham')
  }

  return (
    <div className="min-h-screen flex flex-col text-zinc-900">
      <header className="sticky top-0 z-40 shadow-md shadow-pink-900/10">
        {/* Top Utility Strip — Ẩn trên mobile nhỏ để tiết kiệm không gian màn hình, hiện từ sm trở lên */}
        <div className="hidden sm:block bg-[#064e3b] text-emerald-50 text-[11px] font-semibold border-b border-emerald-700/40">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 min-h-[32px] py-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar">
              <span className="inline-flex items-center gap-1 bg-yellow-300 text-pink-950 font-black px-2.5 py-0.5 rounded-full text-[10px] flex-shrink-0 shadow-sm">
                🪷 MUA BÁN MIỄN PHÍ 100%
              </span>
              <span className="text-white whitespace-nowrap">
                Đầm sen chay tịnh · Không thu phí sàn · 0đ hoa hồng người mua &amp; người bán
              </span>
            </div>
            <div className="hidden md:flex items-center gap-3 flex-shrink-0">
              <Link href="/dashboard?tab=selling" className="hover:text-yellow-300 transition-colors">💰 Kênh Bán &amp; Doanh Thu</Link>
              <span className="opacity-30">|</span>
              <Link href="/don-hang" className="hover:text-yellow-300 transition-colors">📦 Đơn Mua Của Tôi</Link>
              <span className="opacity-30">|</span>
              <a href={ADMIN_CONTACT.zaloUrl} target="_blank" rel="noreferrer" className="hover:text-yellow-300 transition-colors font-bold">
                💬 Liên hệ Admin
              </a>
              {isAdmin && (
                <>
                  <span className="opacity-30">|</span>
                  <Link href="/admin" className="text-yellow-300 font-extrabold hover:underline">⚙️ Trang Admin</Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Main Bar — KHÔNG dùng overflow-hidden ở khung cha để menu tài khoản xổ xuống không bị che */}
        <div className="bg-mall-gradient text-white relative z-30" style={{ background: 'linear-gradient(125deg, #831843 0%, #be185d 40%, #db2777 65%, #047857 100%)' }}>
          {/* Chỉ cắt tràn riêng lớp SVG hoạ tiết cánh sen */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <svg className="absolute -left-8 -bottom-6 w-40 h-24 opacity-15 text-pink-100" viewBox="0 0 160 90" fill="currentColor">
              <ellipse cx="45" cy="78" rx="42" ry="14" />
              <path d="M55 72 C42 42 52 18 72 10 C78 32 76 56 62 74 Z" />
              <path d="M68 72 C74 36 92 18 112 22 C102 46 88 64 72 74 Z" />
            </svg>
            <svg className="absolute right-2 -top-4 w-44 h-28 opacity-15 text-yellow-200 hidden sm:block" viewBox="0 0 180 100" fill="none" stroke="currentColor" strokeWidth="1.5">
              <ellipse cx="120" cy="60" rx="52" ry="16" />
              <ellipse cx="120" cy="60" rx="32" ry="10" />
              <ellipse cx="120" cy="60" rx="14" ry="4" />
            </svg>
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-2.5 sm:px-4 py-2 sm:py-2.5 flex items-center gap-2 sm:gap-5">
            <Link href="/" className="flex items-center gap-2 flex-shrink-0 group">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white/95 text-pink-600 flex items-center justify-center text-xl sm:text-2xl shadow-md shadow-pink-950/20 ring-2 ring-pink-200/70 group-hover:scale-105 transition-transform">
                🪷
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="font-black text-sm sm:text-base tracking-tight text-white drop-shadow-sm leading-tight">
                  Chợ Chay <span className="text-yellow-200">Hoa Sen</span>
                </p>
                <p className="text-[10px] text-emerald-200 font-extrabold drop-shadow-sm">Việt Nam · Miễn Phí 100%</p>
              </div>
            </Link>

            <div className="flex-1 min-w-0">
              <form onSubmit={submitSearch} className="flex items-center bg-white/95 rounded-2xl p-1 shadow-inner ring-1 ring-pink-200/60">
                <input value={kw} onChange={e => setKw(e.target.value)}
                  placeholder="Tìm món chay, quán chay..."
                  className="flex-1 min-w-0 px-2.5 sm:px-3 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none bg-transparent" />
                <button type="submit" className="bg-cta-gradient hover:opacity-95 text-white font-extrabold text-xs sm:text-sm px-3.5 sm:px-5 py-1.5 rounded-xl flex-shrink-0 shadow-sm">
                  🔍
                </button>
              </form>
              <div className="hidden lg:flex items-center gap-2.5 mt-1 px-1.5 text-[11px] text-white font-semibold drop-shadow-sm">
                {HOT_KEYWORDS.map(k => (
                  <Link key={k} href={`/san-pham?q=${encodeURIComponent(k)}`} className="hover:text-yellow-200 transition-colors">{k}</Link>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
              {isAdmin && (
                <Link href="/admin" title="Trang Quản Trị Admin"
                  className="inline-flex items-center gap-1 bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-black text-xs px-2.5 sm:px-3 py-2 rounded-xl shadow-sm transition-colors">
                  ⚙️ <span className="hidden sm:inline">Admin</span>
                </Link>
              )}
              <Link href="/dang-bai" className="hidden sm:inline-flex items-center gap-1 bg-yellow-300 hover:bg-yellow-200 text-pink-950 font-black text-xs px-3.5 py-2 rounded-xl shadow-sm transition-colors">
                + Đăng Bán 0đ
              </Link>
              <Link href="/don-hang" title="Đơn mua của tôi" className="hidden md:flex items-center justify-center w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white text-lg transition-colors">
                📦
              </Link>

              {user ? (
                <div className="relative">
                  <button onClick={() => setMenuOpen(p => !p)}
                    className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/30 rounded-xl px-2 py-1.5 transition-colors">
                    <span className="w-6 h-6 rounded-lg bg-yellow-300 text-pink-950 text-xs font-black flex items-center justify-center">
                      {(profile?.displayName || user.displayName || 'U')[0].toUpperCase()}
                    </span>
                    <span className="hidden lg:block text-xs font-bold max-w-[85px] truncate">
                      {profile?.displayName || user.displayName || 'Tài khoản'}
                    </span>
                  </button>
                  {menuOpen && (
                    <>
                      <div className="fixed inset-0 z-[55]" onClick={() => setMenuOpen(false)} />
                      <div className="absolute right-0 top-full mt-2 w-60 bg-white text-zinc-900 rounded-2xl shadow-2xl border border-pink-200 py-1.5 z-[60] text-sm">
                        <div className="px-4 py-2.5 border-b border-pink-50 bg-pink-50/70">
                          <p className="font-extrabold text-pink-950 truncate">{profile?.displayName || user.displayName}</p>
                          <p className="text-[11px] text-zinc-500 truncate">{user.email}</p>
                        </div>
                        {profile?.shopSlug && (
                          <Link href={`/shop/${profile.shopSlug}`} onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-pink-50 font-extrabold text-pink-800">🏪 Vào Gian hàng của tôi</Link>
                        )}
                        <Link href="/dashboard?tab=buying" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-pink-50 font-semibold">🛍️ Đơn mua &amp; Tiền đã mua</Link>
                        <Link href="/dashboard?tab=selling" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-pink-50 font-semibold">💰 Đơn bán &amp; Doanh thu</Link>
                        <Link href="/dashboard?tab=articles" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-pink-50 font-semibold">🌿 Bài viết của tôi</Link>
                        <Link href="/dashboard?tab=account" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-pink-50 font-semibold">👤 Tài khoản &amp; Sổ địa chỉ</Link>
                        <Link href="/dang-bai" onClick={() => setMenuOpen(false)} className="block px-4 py-2 hover:bg-pink-50 font-semibold">➕ Đăng bán miễn phí</Link>
                        <a href={ADMIN_CONTACT.zaloUrl} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}
                          className="block px-4 py-2 hover:bg-blue-50 text-blue-700 font-bold">
                          💬 Liên hệ Admin (Zalo)
                        </a>
                        {isAdmin && (
                          <>
                            <div className="my-1 border-t border-pink-100" />
                            <Link href="/admin" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-pink-700 font-black hover:bg-pink-50">⚙️ Quản trị Admin</Link>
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
                <Link href="/dang-nhap" className="bg-white hover:bg-yellow-200 text-pink-900 font-black text-xs px-3.5 py-2 rounded-xl shadow-sm transition-colors">
                  Đăng nhập
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Clean 3-Tab Sub-Navigation — Chia đều trên mobile không bị cắt chữ */}
        <div className="relative z-10 bg-white/95 backdrop-blur border-b-2 border-emerald-200/80">
          <div className="max-w-7xl mx-auto px-1.5 sm:px-4 flex items-center sm:gap-2">
            {SUB_NAV.map(item => {
              const active = pathname === item.href || pathname?.startsWith(item.href + '/')
              return (
                <Link key={item.href} href={item.href}
                  className={`flex-1 sm:flex-none text-center sm:text-left px-1.5 sm:px-4 py-2 sm:py-2.5 text-[11px] sm:text-sm font-extrabold border-b-2 whitespace-nowrap transition-colors ${
                    active ? 'border-emerald-600 text-pink-800 bg-emerald-50/70' : 'border-transparent text-zinc-700 hover:text-pink-800'
                  }`}>
                  {item.label}
                </Link>
              )
            })}
          </div>
        </div>
      </header>

      <main className="flex-1 pb-20 md:pb-10">{children}</main>

      {/* Footer — Đầm sen thanh tịnh + Quy định & Miễn trừ */}
      <footer className="bg-white border-t-4 border-emerald-600 mt-10 pb-20 md:pb-0 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 py-6 space-y-5 relative z-10">
          <div className="bg-gradient-to-r from-pink-50 via-rose-50/70 to-emerald-50 border border-pink-200 rounded-2xl p-4 text-xs text-pink-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-black text-sm text-pink-900 mb-1">🪷 Sàn Mua Bán Miễn Phí 100% · {PLATFORM_DISCLAIMER.title}</p>
              <p className="leading-relaxed text-zinc-800">{PLATFORM_DISCLAIMER.short}</p>
            </div>
            <div className="flex flex-wrap gap-2 flex-shrink-0">
              <a href={ADMIN_CONTACT.zaloUrl} target="_blank" rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs text-center shadow-sm transition-colors">
                💬 Liên hệ Admin ({ADMIN_CONTACT.phoneDisplay})
              </a>
              <Link href="/quy-dinh" className="px-4 py-2 rounded-xl bg-cta-gradient text-white font-extrabold text-xs text-center shadow-sm">
                ⚖️ Quy Định &amp; Miễn Trừ →
              </Link>
            </div>
          </div>

          <div className="hidden md:grid grid-cols-4 gap-6 text-xs text-zinc-600 pt-2">
            <div className="col-span-2">
              <p className="font-black text-pink-950 text-base mb-1.5">🪷 CHỢ CHAY HOA SEN VIỆT NAM · diadiemanchay.com</p>
              <p className="leading-relaxed max-w-md">
                Không gian mua sắm thuần chay an lành — <strong>KHÔNG THU PHÍ</strong> người mua, <strong>KHÔNG CHIẾT KHẤU</strong> nhà hàng, mua bán hoàn toàn miễn phí.
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="font-extrabold text-zinc-900 uppercase">Danh mục chính</p>
              <Link href="/san-pham" className="block hover:text-pink-700">🛍️ Sản phẩm chay</Link>
              <Link href="/gian-hang" className="block hover:text-pink-700">🏪 Nhà hàng &amp; Shop chay</Link>
              <Link href="/tin-tuc" className="block hover:text-pink-700">🌿 Ăn Chay Sống Khoẻ</Link>
            </div>
            <div className="space-y-1.5">
              <p className="font-extrabold text-zinc-900 uppercase">Quy định &amp; Kênh bán</p>
              <Link href="/quy-dinh" className="block hover:text-pink-700 font-bold text-pink-800">⚖️ Quy định &amp; Miễn trừ trách nhiệm</Link>
              <Link href="/dang-bai" className="block hover:text-pink-700">➕ Mở gian hàng &amp; Đăng bán 0đ</Link>
              <Link href="/dashboard" className="block hover:text-pink-700">🏪 Kênh Nhà Hàng / Báo giá ship</Link>
              <a href={ADMIN_CONTACT.zaloUrl} target="_blank" rel="noreferrer" className="block text-blue-700 hover:text-blue-800 font-bold">
                💬 Liên hệ Admin (Zalo: {ADMIN_CONTACT.phoneDisplay})
              </a>
            </div>
          </div>
        </div>
      </footer>


      {/* Nút nổi Liên hệ Admin qua Zalo — Tròn gọn 44px trên phone (không che sản phẩm), đầy đủ trên máy tính */}
      <a
        href={ADMIN_CONTACT.zaloUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`Liên hệ Admin qua Zalo ${ADMIN_CONTACT.phoneDisplay}`}
        title={`Liên hệ Admin qua Zalo: ${ADMIN_CONTACT.phoneDisplay}`}
        className={`fixed right-3 sm:right-5 z-30 flex items-center justify-center sm:gap-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs w-11 h-11 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2.5 rounded-full shadow-lg shadow-blue-900/25 border-2 border-white transition-all active:scale-95 sm:hover:scale-105 ${
          isProductDetail ? 'bottom-20 sm:bottom-5' : 'bottom-[74px] md:bottom-5'
        }`}
      >
        <span className="w-7 h-7 sm:w-6 sm:h-6 rounded-full bg-white text-blue-600 font-black text-[10px] sm:text-[11px] flex items-center justify-center flex-shrink-0">
          Zalo
        </span>
        <span className="hidden sm:block leading-tight">
          <span className="block text-xs font-black">Liên hệ Admin</span>
          <span className="block text-[10px] text-blue-100 font-semibold">{ADMIN_CONTACT.phoneDisplay}</span>
        </span>
      </a>

      {/* Mobile Bottom Nav (tự ẩn trên trang chi tiết SP để nhường chỗ cho thanh Đặt hàng ngay dưới cùng) */}
      {!isProductDetail && (
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-pink-100 px-1 pt-1.5 pb-safe flex items-center justify-around shadow-[0_-4px_16px_rgba(190,24,93,0.10)]">
        {BOTTOM_LINKS.map(item => {
          const dest = item.href === '/dashboard' && !user ? '/dang-nhap' : item.href
          const active = item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href)
          return (
            <Link key={item.href} href={dest}
              className={`flex flex-col items-center justify-center flex-1 py-0.5 ${item.primary || active ? 'text-pink-700' : 'text-zinc-400'}`}>
              <span className={item.primary
                ? 'w-10 h-10 -mt-4 rounded-2xl bg-cta-gradient text-white flex items-center justify-center text-lg shadow-lg shadow-pink-500/40 border-2 border-white'
                : 'text-lg leading-none'}>
                {item.icon}
              </span>
              <span className={`text-[10px] mt-0.5 ${active || item.primary ? 'font-extrabold' : 'font-semibold'}`}>{item.label}</span>
            </Link>
          )
        })}
      </nav>
      )}
    </div>
  )
}
