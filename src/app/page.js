'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { listProducts, listShops, listArticles } from '@/lib/db'
import { PRODUCT_CATS, REGIONS } from '@/lib/constants'
import { ProductCard, ShopCard, ArticleCard } from '@/components/Cards'

const QUICK_TILES = [
  { href: '/san-pham?cat=food',      icon: '🍜', label: 'Món Ăn Chay',  bg: 'from-pink-500 to-rose-600' },
  { href: '/san-pham?cat=frozen',    icon: '❄️', label: 'Cấp Đông',     bg: 'from-teal-500 to-emerald-600' },
  { href: '/san-pham?cat=seasoning', icon: '🧂', label: 'Gia Vị & Sốt', bg: 'from-rose-400 to-pink-600' },
  { href: '/san-pham?cat=dry',       icon: '🫘', label: 'Đồ Khô & Hạt', bg: 'from-amber-400 to-orange-500' },
  { href: '/san-pham?cat=cake',      icon: '🍰', label: 'Bánh Kẹo',     bg: 'from-pink-400 to-rose-500' },
  { href: '/san-pham?cat=drink',     icon: '🍵', label: 'Sữa Hạt Trà',  bg: 'from-emerald-500 to-teal-700' },
  { href: '/gian-hang',              icon: '🏪', label: 'Nhà Hàng',     bg: 'from-pink-600 to-pink-800' },
  { href: '/tin-tuc',                icon: '🌿', label: 'Sống Khoẻ',    bg: 'from-emerald-600 to-green-700' },
]

const ZERO_FEE_PILLARS = [
  { icon: '🪷', title: 'KHÔNG THU PHÍ SÀN',  sub: 'Mua bán miễn phí 100% cả hai phía', bg: 'bg-pink-50' },
  { icon: '🌿', title: '0Đ HOA HỒNG',        sub: 'Nhà hàng giữ trọn 100% doanh thu',  bg: 'bg-emerald-50' },
  { icon: '🏪', title: 'TẠI NHÀ HÀNG 0Đ',    sub: 'Chọn miễn phí khi bấm đặt hàng',    bg: 'bg-pink-50' },
  { icon: '💬', title: 'BÁO GIÁ SHIP TRƯỚC', sub: 'Giao tận nơi đồng ý giá mới giao',  bg: 'bg-emerald-50' },
]

export default function HomePage() {
  const [cat, setCat]           = useState('')
  const [sort, setSort]         = useState('popular')
  const [products, setProducts] = useState([])
  const [featured, setFeatured] = useState([])
  const [shops, setShops]       = useState([])
  const [articles, setArticles] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([
      listProducts({ sort: 'popular', pageSize: 20 }).then(r => {
        setProducts(r.items)
        setFeatured(r.items.slice(0, 5))
      }).catch(() => {}),
      listShops({ pageSize: 6 }).then(r => setShops(r.items)).catch(() => {}),
      listArticles({ pageSize: 4 }).then(setArticles).catch(() => {}),
    ]).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!cat && sort === 'popular' && products.length) return
    listProducts({ category: cat, sort, pageSize: 20 }).then(r => setProducts(r.items)).catch(() => {})
  }, [cat, sort])

  return (
    <div className="max-w-7xl mx-auto px-2.5 sm:px-4 py-3 sm:py-5 space-y-5">

      {/* 1. HERO ĐẦM SEN CHAY TỊNH — 8/4 Marketplace Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Main Lotus Pond Dawn Hero */}
        <div className="lg:col-span-8 relative rounded-3xl overflow-hidden text-white p-5 sm:p-8 flex flex-col justify-between min-h-[220px] sm:min-h-[275px] shadow-lg shadow-pink-900/15"
          style={{ background: 'linear-gradient(135deg, #500724 0%, #9d174d 42%, #be185d 78%, #065f46 125%)' }}>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#500724]/75 via-[#831843]/40 to-transparent" />
          {/* Custom SVG Đầm Sen Chay Tịnh (Lá sen + Hoa sen nở + Gợn sóng mặt hồ) */}
          <svg aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 w-52 sm:w-96 h-44 sm:h-56 opacity-45 sm:opacity-75" viewBox="0 0 360 220" fill="none">
            {/* Water ripples */}
            <ellipse cx="255" cy="182" rx="95" ry="20" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
            <ellipse cx="255" cy="182" rx="68" ry="13" stroke="rgba(254,240,138,0.26)" strokeWidth="1.2" />
            <ellipse cx="145" cy="196" rx="58" ry="11" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
            {/* Floating Emerald Lotus Leaves (Lá sen xanh mặt hồ) */}
            <path d="M180 185 C175 162 215 152 258 158 C295 164 316 176 306 192 C292 208 228 210 192 197 L232 182 Z" fill="#047857" fillOpacity="0.72" />
            <path d="M278 164 C290 144 334 142 356 156 C362 172 342 184 310 182 L322 167 Z" fill="#065f46" fillOpacity="0.65" />
            <path d="M98 198 C105 182 145 178 175 188 C182 200 155 212 118 208 Z" fill="#0f766e" fillOpacity="0.55" />
            {/* Blooming Lotus Flower — Hồng Cánh Sen */}
            {/* Back outer petals */}
            <path d="M248 168 C216 146 202 118 214 102 C230 112 244 136 254 166 Z" fill="#f9a8d4" fillOpacity="0.88" />
            <path d="M262 168 C294 146 308 118 296 102 C280 112 266 136 256 166 Z" fill="#f9a8d4" fillOpacity="0.88" />
            {/* Mid petals */}
            <path d="M251 168 C224 136 220 98 238 80 C252 100 256 134 256 168 Z" fill="#f472b6" />
            <path d="M259 168 C286 136 290 98 272 80 C258 100 254 134 254 168 Z" fill="#f472b6" />
            {/* Center upright petal */}
            <path d="M255 168 C236 132 238 86 255 64 C272 86 274 132 255 168 Z" fill="#fdf2f8" />
            <path d="M255 168 C242 136 244 96 255 76 C266 96 268 136 255 168 Z" fill="#fbcfe8" />
            {/* Lotus Stamen Glow (Nhị sen vàng) */}
            <circle cx="255" cy="148" r="9" fill="#fde047" fillOpacity="0.92" />
            <circle cx="247" cy="145" r="2.2" fill="#fef08a" />
            <circle cx="263" cy="145" r="2.2" fill="#fef08a" />
            <circle cx="255" cy="138" r="2.5" fill="#fef9c3" />
            {/* Small lotus bud */}
            <path d="M148 186 C138 164 142 140 152 130 C162 140 164 164 152 186 Z" fill="#fbcfe8" fillOpacity="0.85" />
            <path d="M150 186 C144 172 146 156 152 146 C158 156 158 172 150 186 Z" fill="#f472b6" fillOpacity="0.9" />
          </svg>

          <div className="relative z-10 max-w-lg">
            <span className="inline-flex items-center gap-1.5 bg-yellow-300 text-pink-950 text-[10px] sm:text-xs font-black uppercase px-3 py-1 rounded-full mb-3 shadow">
              🪷 KHÔNG THU PHÍ · MUA BÁN MIỄN PHÍ 100%
            </span>
            <h1 className="text-2xl sm:text-4xl font-black leading-tight tracking-tight drop-shadow-[0_2px_8px_rgba(80,7,36,0.55)]">
              Đầm Sen Chay Tịnh <span className="text-amber-200">Ngát Hương Từ Bi</span>
            </h1>
            <p className="text-xs sm:text-sm text-white/95 mt-2.5 leading-relaxed drop-shadow-[0_1px_4px_rgba(80,7,36,0.45)]">
              Chợ đồ chay an lành kết nối trực tiếp người mua và nhà hàng chay 34 tỉnh thành. Không thu phí sàn, mua đúng giá gốc tại quán.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap gap-2.5 mt-5">
            <Link href="/san-pham" className="bg-yellow-300 hover:bg-yellow-200 text-pink-950 font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow transition-colors">
              🛍️ Vào Chợ Chay Hoa Sen
            </Link>
            <Link href="/dang-bai" className="bg-white/95 hover:bg-white text-pink-900 font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow transition-colors">
              + Mở Shop Bán 0đ
            </Link>
          </div>
        </div>

        {/* 2 Side Cards — 1 Cánh Sen Hồng + 1 Lá Sen Xanh */}
        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-3">
          <Link href="/dang-bai"
            className="rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-pink-600 via-pink-500 to-rose-400 text-white flex flex-col justify-between shadow-sm hover:shadow-md transition-all relative overflow-hidden">
            <span className="text-[10px] font-black uppercase bg-yellow-300 text-pink-950 px-2.5 py-0.5 rounded-full w-fit">🪷 0Đ PHÍ SÀN</span>
            <div className="mt-2">
              <p className="font-black text-sm sm:text-lg leading-snug">Bán Hàng Chay Miễn Phí</p>
              <p className="text-[11px] text-white/95 mt-1">0% hoa hồng · Tự báo phí ship &amp; nhận tiền trực tiếp →</p>
            </div>
          </Link>

          <Link href="/tin-tuc"
            className="rounded-3xl p-4 sm:p-5 bg-pond-gradient text-white flex flex-col justify-between shadow-sm hover:shadow-md transition-all relative overflow-hidden">
            <span className="text-[10px] font-black uppercase bg-white/20 text-emerald-50 px-2.5 py-0.5 rounded-full w-fit">🌿 LÁ SEN AN LÀNH</span>
            <div className="mt-2">
              <p className="font-black text-sm sm:text-lg leading-snug">Ăn Chay Sống Khoẻ</p>
              <p className="text-[11px] text-white/95 mt-1">Góc chia sẻ dinh dưỡng, sức khoẻ &amp; lối sống chay tịnh →</p>
            </div>
          </Link>
        </div>
      </section>

      {/* 2. 4 Zero-Fee Serene Pillars */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {ZERO_FEE_PILLARS.map(item => (
          <div key={item.title} className="bg-white/95 rounded-2xl border border-pink-100 px-3 py-2.5 flex items-center gap-2.5 shadow-sm shadow-pink-900/5">
            <span className={`w-9 h-9 rounded-xl ${item.bg} text-xl flex items-center justify-center flex-shrink-0`}>{item.icon}</span>
            <div className="min-w-0">
              <p className="font-black text-[11px] sm:text-xs text-pink-950 truncate">{item.title}</p>
              <p className="text-[10px] sm:text-[11px] text-zinc-500 line-clamp-1">{item.sub}</p>
            </div>
          </div>
        ))}
      </section>

      {/* 3. 8 Category Icons */}
      <section className="bg-white/95 rounded-3xl border border-pink-100 p-3.5 sm:p-4 shadow-sm shadow-pink-900/5">
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 sm:gap-3">
          {QUICK_TILES.map(t => (
            <Link key={t.label} href={t.href} className="flex flex-col items-center text-center group">
              <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br ${t.bg} text-white flex items-center justify-center text-xl sm:text-2xl shadow-sm group-hover:scale-110 transition-transform`}>
                {t.icon}
              </div>
              <span className="text-[11px] font-bold text-zinc-700 group-hover:text-pink-700 mt-1.5 leading-tight">{t.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Featured Products Strip */}
      {featured.length > 0 && (
        <section className="bg-white/95 rounded-3xl border border-pink-100 overflow-hidden shadow-sm shadow-pink-900/5">
          <div className="bg-gradient-to-r from-pink-800 via-pink-600 to-rose-400 px-4 py-3 flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <span className="text-lg">🪷</span>
              <h2 className="font-black text-sm sm:text-base tracking-wide uppercase">Sản Phẩm Chay Nổi Bật</h2>
              <span className="hidden sm:inline-block bg-yellow-300 text-pink-950 text-[10px] font-black px-2 py-0.5 rounded-full">0Đ PHÍ SÀN</span>
            </div>
            <Link href="/san-pham" className="text-xs font-extrabold text-yellow-200 hover:text-white">Lọc như Shopee →</Link>
          </div>
          <div className="p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {featured.map(p => <ProductCard key={p.id} p={p} />)}
          </div>
        </section>
      )}

      {/* 5. TAB 1 PREVIEW: Sản Phẩm Chay Hôm Nay */}
      <section className="space-y-3">
        <div className="bg-white/95 rounded-3xl border border-pink-100 shadow-sm shadow-pink-900/5 overflow-hidden">
          <div className="px-4 py-3 border-b-2 border-pink-500 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-black text-sm sm:text-base text-pink-800 uppercase tracking-wide flex items-center gap-1.5">
              <span>🪷</span> Sản Phẩm Chay Hôm Nay
            </h2>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {[['popular', 'Phổ biến'], ['newest', 'Mới nhất'], ['bestselling', 'Bán chạy'], ['price_asc', 'Giá thấp → cao']].map(([k, l]) => (
                <button key={k} onClick={() => setSort(k)}
                  className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-extrabold transition-colors ${sort === k ? 'bg-pink-600 text-white' : 'bg-pink-50 text-pink-800 hover:bg-pink-100'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar p-2.5 bg-pink-50/40">
            <button onClick={() => setCat('')}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold ${!cat ? 'bg-cta-gradient text-white shadow-sm' : 'bg-white text-zinc-600 border border-pink-100'}`}>
              ✨ Tất cả
            </button>
            {PRODUCT_CATS.map(c => (
              <button key={c.value} onClick={() => setCat(c.value)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold ${cat === c.value ? 'bg-cta-gradient text-white shadow-sm' : 'bg-white text-zinc-600 border border-pink-100'}`}>
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {[...Array(10)].map((_, i) => <div key={i} className="h-64 rounded-2xl bg-white animate-pulse" />)}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white/95 rounded-3xl p-10 text-center border border-pink-100">
            <p className="text-4xl mb-2">🪷</p>
            <p className="text-sm font-bold text-zinc-600 mb-3">Đầm sen đang chờ sản phẩm chay đầu tiên — đăng bán miễn phí 0đ ngay!</p>
            <Link href="/dang-bai" className="inline-block bg-cta-gradient text-white text-xs font-black px-5 py-2.5 rounded-xl shadow">
              + Đăng bán miễn phí ngay
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {products.map(p => <ProductCard key={p.id} p={p} />)}
            </div>
            <div className="text-center pt-1">
              <Link href="/san-pham" className="inline-block bg-white hover:bg-pink-600 hover:text-white text-pink-700 border-2 border-pink-200 font-black text-xs sm:text-sm px-8 py-2.5 rounded-2xl transition-colors shadow-sm">
                Xem &amp; Lọc tất cả sản phẩm chay →
              </Link>
            </div>
          </>
        )}
      </section>

      {/* 6. TAB 2 PREVIEW: Nhà Hàng & Shop Chay */}
      <section className="bg-white/95 rounded-3xl border border-pink-100 p-4 sm:p-5 shadow-sm shadow-pink-900/5 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-black text-base sm:text-lg text-pink-950">🏪 Nhà Hàng &amp; Shop Chay</h2>
            <p className="text-xs text-zinc-500">Tự động cập nhật khi nhà hàng đăng ký · Lọc nhanh theo khu vực &amp; 34 tỉnh thành</p>
          </div>
          <Link href="/gian-hang" className="text-xs font-extrabold text-pink-700 hover:underline">Xem tất cả →</Link>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {REGIONS.map(r => (
            <Link key={r.value} href={`/gian-hang?region=${r.value}`}
              className="flex-shrink-0 px-3.5 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200/70 text-xs font-extrabold transition-colors">
              {r.label}
            </Link>
          ))}
        </div>

        {shops.length === 0 ? (
          <p className="text-center text-sm text-zinc-400 py-6">Chưa có nhà hàng nào. <Link href="/dang-bai?tab=shop" className="text-pink-700 font-bold underline">Mở gian hàng miễn phí →</Link></p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {shops.map(s => <ShopCard key={s.id} s={s} />)}
          </div>
        )}
      </section>

      {/* 7. TAB 3 PREVIEW: Ăn Chay Sống Khoẻ */}
      <section className="bg-gradient-to-br from-white via-white to-emerald-50/50 rounded-3xl border border-emerald-200/70 p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-black text-base sm:text-lg text-emerald-950">🌿 Ăn Chay Sống Khoẻ</h2>
            <p className="text-xs text-zinc-500">Chia sẻ kiến thức dinh dưỡng, sức khoẻ &amp; lối sống chay tịnh an lành</p>
          </div>
          <div className="flex gap-2 items-center">
            <Link href="/dang-bai?tab=article" className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm">
              ✍️ Viết bài
            </Link>
            <Link href="/tin-tuc" className="text-xs font-extrabold text-pink-700 hover:underline">Đọc tất cả →</Link>
          </div>
        </div>
        {articles.length === 0 ? (
          <p className="text-center text-sm text-zinc-400 py-6">Chưa có bài viết nào. <Link href="/dang-bai?tab=article" className="text-emerald-700 font-bold underline">Viết bài chia sẻ đầu tiên →</Link></p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {articles.map(a => <ArticleCard key={a.id} a={a} />)}
          </div>
        )}
      </section>
    </div>
  )
}
