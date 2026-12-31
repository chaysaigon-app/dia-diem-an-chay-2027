'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { listProducts, listShops, listArticles } from '@/lib/db'
import { PRODUCT_CATS, FREE_PRODUCT_LIMIT } from '@/lib/constants'
import { ProductCard, ShopCard, ArticleCard } from '@/components/Cards'

const QUICK_TILES = [
  { href: '/san-pham?shipping=delivery', icon: '🚚', label: 'Giao Tận Nơi',   bg: 'from-purple-600 to-indigo-600' },
  { href: '/san-pham?shipping=pickup',   icon: '🏪', label: 'Tại Quán (0đ)', bg: 'from-emerald-500 to-teal-600' },
  { href: '/san-pham?cat=food',          icon: '🍜', label: 'Món Ăn Chay',   bg: 'from-fuchsia-500 to-rose-500' },
  { href: '/san-pham?cat=frozen',        icon: '❄️', label: 'Cấp Đông',      bg: 'from-cyan-500 to-blue-600' },
  { href: '/san-pham?cat=seasoning',     icon: '🧂', label: 'Gia Vị & Sốt',  bg: 'from-pink-500 to-purple-600' },
  { href: '/san-pham?cat=dry',           icon: '🫘', label: 'Đồ Khô & Hạt',  bg: 'from-amber-500 to-orange-500' },
  { href: '/gian-hang',                  icon: '🍽️', label: 'Nhà Hàng Chay', bg: 'from-violet-500 to-purple-700' },
  { href: '/tin-tuc',                    icon: '🥗', label: 'Dinh Dưỡng',    bg: 'from-sky-500 to-indigo-600' },
]

const TOP_CITIES = ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Huế', 'Cần Thơ', 'Lâm Đồng']

export default function HomePage() {
  const [cat, setCat]           = useState('')
  const [shipFilter, setShip]   = useState('')
  const [products, setProducts] = useState([])
  const [featured, setFeatured] = useState([])
  const [shops, setShops]       = useState([])
  const [articles, setArticles] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([
      listProducts({ pageSize: 20 }).then(r => {
        setProducts(r.items)
        setFeatured(r.items.slice(0, 5))
      }).catch(() => {}),
      listShops({ pageSize: 6 }).then(r => setShops(r.items)).catch(() => {}),
      listArticles({ pageSize: 4 }).then(setArticles).catch(() => {}),
    ]).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!cat && !shipFilter && products.length) return
    listProducts({ category: cat, shipping: shipFilter, pageSize: 20 })
      .then(r => setProducts(r.items))
      .catch(() => {})
  }, [cat, shipFilter])

  return (
    <div className="max-w-7xl mx-auto px-2.5 sm:px-4 py-3 sm:py-5 space-y-5 sm:space-y-6">
      {/* 1. Banner Grid 8/4 */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
        <div className="lg:col-span-8 relative rounded-2xl overflow-hidden bg-mall-gradient text-white p-5 sm:p-8 flex flex-col justify-between min-h-[210px] sm:min-h-[250px] shadow-md">
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-fuchsia-400/25 blur-2xl pointer-events-none" />
          <div className="absolute right-10 -bottom-16 w-44 h-44 rounded-full bg-yellow-300/20 blur-2xl pointer-events-none" />

          <div className="relative z-10 max-w-lg">
            <span className="inline-flex items-center gap-1.5 bg-yellow-400 text-purple-950 text-[10px] sm:text-xs font-black uppercase px-2.5 py-1 rounded-full mb-3 shadow">
              🪷 Sàn Sản Phẩm Chay 0đ Phí Giao Dịch
            </span>
            <h1 className="text-2xl sm:text-4xl font-black leading-tight tracking-tight">
              Đặt Đồ Chay Trực Tiếp <span className="text-yellow-300">Tại Nhà Hàng</span>
            </h1>
            <p className="text-xs sm:text-sm text-purple-100/90 mt-2 leading-relaxed">
              Nhận tại nhà hàng miễn phí hoặc Giao tận nơi — nhà hàng gọi báo phí ship để bạn xác nhận trước khi chuẩn bị &amp; giao hàng.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap gap-2 mt-5">
            <Link href="/san-pham" className="bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow">
              🛍️ Mua Sắm Ngay
            </Link>
            <Link href="/dang-bai" className="bg-white/15 hover:bg-white/25 backdrop-blur border border-white/30 text-white font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl">
              + Đăng {FREE_PRODUCT_LIMIT} SP Miễn Phí
            </Link>
          </div>
        </div>

        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-2.5">
          <Link href="/dang-bai"
            className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-fuchsia-600 to-rose-500 text-white flex flex-col justify-between shadow-sm hover:shadow-md transition-all">
            <span className="text-[10px] font-black uppercase bg-white/20 px-2 py-0.5 rounded-full w-fit">🏪 Nhà Hàng / Người Bán</span>
            <div className="mt-2">
              <p className="font-black text-sm sm:text-base leading-snug">Đăng Tới {FREE_PRODUCT_LIMIT} Sản Phẩm Free</p>
              <p className="text-[11px] text-pink-100 mt-0.5">0đ hoa hồng · Báo phí ship trực tiếp cho khách →</p>
            </div>
          </Link>

          <Link href="/nang-cap-vip"
            className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-indigo-700 to-purple-800 text-white flex flex-col justify-between shadow-sm hover:shadow-md transition-all">
            <span className="text-[10px] font-black uppercase bg-yellow-400 text-purple-950 px-2 py-0.5 rounded-full w-fit">⭐ VIP Member Web</span>
            <div className="mt-2">
              <p className="font-black text-sm sm:text-base leading-snug">Đăng Trên {FREE_PRODUCT_LIMIT} Sản Phẩm Không Giới Hạn</p>
              <p className="text-[11px] text-purple-100 mt-0.5">Dành cho Nhà hàng nhiều món · Vẫn 0đ hoa hồng →</p>
            </div>
          </Link>
        </div>
      </section>

      {/* 2. 8 Quick Icons */}
      <section className="bg-white rounded-2xl border border-purple-100 p-3 sm:p-4 shadow-sm">
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 sm:gap-3">
          {QUICK_TILES.map(t => (
            <Link key={t.label} href={t.href} className="flex flex-col items-center text-center group">
              <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br ${t.bg} text-white flex items-center justify-center text-xl sm:text-2xl shadow-sm group-hover:scale-110 transition-transform`}>
                {t.icon}
              </div>
              <span className="text-[11px] font-bold text-zinc-700 group-hover:text-purple-700 mt-1.5 leading-tight">{t.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Products */}
      {featured.length > 0 && (
        <section className="bg-white rounded-2xl border border-purple-100 overflow-hidden shadow-sm">
          <div className="bg-gradient-to-r from-purple-700 via-fuchsia-600 to-rose-500 px-4 py-3 flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <span className="text-lg">⚡</span>
              <h2 className="font-black text-sm sm:text-base tracking-wide uppercase">Sản Phẩm Chay Nổi Bật</h2>
            </div>
            <Link href="/san-pham" className="text-xs font-extrabold text-yellow-200 hover:text-white">Xem tất cả →</Link>
          </div>
          <div className="p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {featured.map(p => <ProductCard key={p.id} p={p} />)}
          </div>
        </section>
      )}

      {/* 4. Sản Phẩm Chay Hôm Nay */}
      <section className="space-y-3">
        <div className="bg-white rounded-2xl border border-purple-100 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b-2 border-purple-600 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-black text-sm sm:text-base text-purple-800 uppercase tracking-wide">🛍️ Sản Phẩm Chay Hôm Nay</h2>
            <div className="flex gap-1.5">
              {[
                ['', 'Tất cả'],
                ['delivery', '🚚 Giao tận nơi'],
                ['pickup', '🏪 Tại quán (0đ)'],
              ].map(([k, l]) => (
                <button key={k} onClick={() => setShip(k)}
                  className={`px-3 py-1 rounded-full text-xs font-extrabold transition-colors ${shipFilter === k ? 'bg-purple-700 text-white' : 'bg-purple-50 text-purple-800 hover:bg-purple-100'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar p-2.5 bg-purple-50/40">
            <button onClick={() => setCat('')}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold ${!cat ? 'bg-cta-gradient text-white shadow-sm' : 'bg-white text-zinc-600 border border-purple-100'}`}>
              ✨ Tất cả
            </button>
            {PRODUCT_CATS.map(c => (
              <button key={c.value} onClick={() => setCat(c.value)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold ${cat === c.value ? 'bg-cta-gradient text-white shadow-sm' : 'bg-white text-zinc-600 border border-purple-100'}`}>
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {[...Array(10)].map((_, i) => <div key={i} className="h-64 rounded-xl bg-white animate-pulse" />)}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-purple-100">
            <p className="text-4xl mb-2">🪷</p>
            <p className="text-sm font-bold text-zinc-600 mb-3">Chưa có sản phẩm phù hợp bộ lọc này</p>
            <Link href="/dang-bai" className="inline-block bg-cta-gradient text-white text-xs font-black px-5 py-2.5 rounded-xl">
              + Đăng sản phẩm đầu tiên
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {products.map(p => <ProductCard key={p.id} p={p} />)}
            </div>
            <div className="text-center pt-1">
              <Link href="/san-pham" className="inline-block bg-white hover:bg-purple-600 hover:text-white text-purple-700 border-2 border-purple-200 font-black text-xs sm:text-sm px-8 py-2.5 rounded-xl transition-colors">
                Xem toàn bộ sản phẩm chay →
              </Link>
            </div>
          </>
        )}
      </section>

      {/* 5. Nhà Hàng & Gian Hàng Chay */}
      <section className="bg-white rounded-2xl border border-purple-100 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-black text-base sm:text-lg text-purple-950">🏪 Nhà Hàng &amp; Nhà Bán Hàng Chay</h2>
            <p className="text-xs text-zinc-500">Địa chỉ, SĐT, menu tham khảo, chỉ đường &amp; đặt mua trực tiếp từ nhà hàng</p>
          </div>
          <Link href="/gian-hang" className="text-xs font-extrabold text-purple-700 hover:underline">Xem 34 tỉnh thành →</Link>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {TOP_CITIES.map(city => (
            <Link key={city} href={`/gian-hang?province=${encodeURIComponent(city)}`}
              className="flex-shrink-0 px-3 py-1 rounded-full bg-purple-50 hover:bg-purple-600 text-purple-800 hover:text-white text-xs font-bold transition-colors">
              📍 {city}
            </Link>
          ))}
        </div>

        {shops.length === 0 ? (
          <p className="text-center text-sm text-zinc-400 py-6">Chưa có nhà hàng/gian hàng. <Link href="/dang-bai?tab=shop" className="text-purple-700 font-bold underline">Thêm ngay →</Link></p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {shops.map(s => <ShopCard key={s.id} s={s} />)}
          </div>
        )}
      </section>

      {/* 6. Sức Khoẻ & Dinh Dưỡng */}
      {articles.length > 0 && (
        <section className="bg-white rounded-2xl border border-purple-100 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-black text-base text-purple-950">📰 Sức Khoẻ &amp; Dinh Dưỡng Chay</h2>
            <Link href="/tin-tuc" className="text-xs font-extrabold text-purple-700 hover:underline">Xem thêm →</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {articles.map(a => <ArticleCard key={a.id} a={a} />)}
          </div>
        </section>
      )}
    </div>
  )
}
