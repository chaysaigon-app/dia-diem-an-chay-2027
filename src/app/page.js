'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { listProducts, listShops, listArticles } from '@/lib/db'
import { PRODUCT_CATS, REGIONS } from '@/lib/constants'
import { ProductCard, ShopCard, ArticleCard } from '@/components/Cards'

const QUICK_TILES = [
  { href: '/san-pham?cat=food',      icon: '🍜', label: 'Món Ăn Chay',  bg: 'from-fuchsia-500 to-rose-500' },
  { href: '/san-pham?cat=frozen',    icon: '❄️', label: 'Cấp Đông',     bg: 'from-cyan-500 to-blue-600' },
  { href: '/san-pham?cat=seasoning', icon: '🧂', label: 'Gia Vị & Sốt', bg: 'from-pink-500 to-purple-600' },
  { href: '/san-pham?cat=dry',       icon: '🫘', label: 'Đồ Khô & Hạt', bg: 'from-amber-500 to-orange-500' },
  { href: '/san-pham?cat=cake',      icon: '🍰', label: 'Bánh Kẹo',     bg: 'from-rose-500 to-pink-600' },
  { href: '/san-pham?cat=drink',     icon: '🍵', label: 'Sữa Hạt Trà',  bg: 'from-purple-600 to-indigo-600' },
  { href: '/gian-hang',              icon: '🏪', label: 'Nhà Hàng',     bg: 'from-violet-500 to-purple-700' },
  { href: '/tin-tuc',                icon: '🌿', label: 'Sống Khoẻ',    bg: 'from-emerald-500 to-teal-600' },
]

const ZERO_FEE_PILLARS = [
  { icon: '💯', title: 'KHÔNG THU PHÍ SÀN',  sub: 'Mua bán miễn phí 100% cả hai phía' },
  { icon: '🤝', title: '0Đ HOA HỒNG',        sub: 'Nhà hàng giữ trọn 100% doanh thu' },
  { icon: '🏪', title: 'TẠI NHÀ HÀNG 0Đ',    sub: 'Chọn miễn phí khi bấm đặt hàng' },
  { icon: '💬', title: 'BÁO GIÁ SHIP TRƯỚC', sub: 'Giao tận nơi đồng ý giá mới giao' },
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
    <div className="max-w-7xl mx-auto px-2.5 sm:px-4 py-3 sm:py-5 space-y-4 sm:space-y-5">

      {/* 1. Zero-Fee Banner Grid 8/4 */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
        <div className="lg:col-span-8 relative rounded-2xl overflow-hidden bg-mall-gradient text-white p-5 sm:p-8 flex flex-col justify-between min-h-[220px] sm:min-h-[260px] shadow-md">
          <div className="absolute -right-12 -top-12 w-60 h-60 rounded-full bg-fuchsia-400/25 blur-2xl pointer-events-none" />
          <div className="absolute right-10 -bottom-16 w-48 h-48 rounded-full bg-yellow-300/25 blur-2xl pointer-events-none" />

          <div className="relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-1.5 bg-yellow-400 text-purple-950 text-[10px] sm:text-xs font-black uppercase px-3 py-1 rounded-full mb-3 shadow">
              🎉 KHÔNG THU PHÍ · MUA BÁN MIỄN PHÍ 100%
            </span>
            <h1 className="text-2xl sm:text-4xl font-black leading-tight tracking-tight">
              Sàn Đồ Chay <span className="text-yellow-300">Không Hoa Hồng</span><br className="hidden sm:block" /> Mua Bán Miễn Phí Trực Tiếp
            </h1>
            <p className="text-xs sm:text-sm text-purple-100/95 mt-2.5 leading-relaxed">
              Không thu phí người mua, không chiết khấu nhà hàng. Mua đúng giá gốc trực tiếp từ nhà hàng chay trên 34 tỉnh thành.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap gap-2.5 mt-5">
            <Link href="/san-pham" className="bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow">
              🛍️ Mua Sắm Giá Gốc
            </Link>
            <Link href="/dang-bai" className="bg-white text-purple-900 hover:bg-purple-50 font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow">
              + Mở Shop Bán Miễn Phí
            </Link>
          </div>
        </div>

        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-2.5">
          <Link href="/dang-bai"
            className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-fuchsia-600 to-rose-500 text-white flex flex-col justify-between shadow-sm hover:shadow-md transition-all">
            <span className="text-[10px] font-black uppercase bg-yellow-300 text-purple-950 px-2.5 py-0.5 rounded-full w-fit">💯 0Đ PHÍ SÀN</span>
            <div className="mt-2">
              <p className="font-black text-sm sm:text-lg leading-snug">Bán Hàng Chay Miễn Phí</p>
              <p className="text-[11px] text-pink-100 mt-1">0% hoa hồng · Nhà hàng tự báo phí ship &amp; nhận tiền trực tiếp →</p>
            </div>
          </Link>

          <Link href="/tin-tuc"
            className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex flex-col justify-between shadow-sm hover:shadow-md transition-all">
            <span className="text-[10px] font-black uppercase bg-white/20 text-white px-2.5 py-0.5 rounded-full w-fit">🌿 CỘNG ĐỒNG</span>
            <div className="mt-2">
              <p className="font-black text-sm sm:text-lg leading-snug">Ăn Chay Sống Khoẻ</p>
              <p className="text-[11px] text-emerald-100 mt-1">Đọc &amp; chia sẻ kiến thức dinh dưỡng, sức khoẻ thuần chay →</p>
            </div>
          </Link>
        </div>
      </section>

      {/* 2. 4 Zero-Fee Pillars */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {ZERO_FEE_PILLARS.map(item => (
          <div key={item.title} className="bg-white rounded-xl border border-purple-100 px-3 py-2.5 flex items-center gap-2.5 shadow-sm">
            <span className="w-9 h-9 rounded-xl bg-purple-50 text-xl flex items-center justify-center flex-shrink-0">{item.icon}</span>
            <div className="min-w-0">
              <p className="font-black text-[11px] sm:text-xs text-purple-950 truncate">{item.title}</p>
              <p className="text-[10px] sm:text-[11px] text-zinc-500 line-clamp-1">{item.sub}</p>
            </div>
          </div>
        ))}
      </section>

      {/* 3. 8 Category Icons */}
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

      {/* 4. Featured Products */}
      {featured.length > 0 && (
        <section className="bg-white rounded-2xl border border-purple-100 overflow-hidden shadow-sm">
          <div className="bg-gradient-to-r from-purple-700 via-fuchsia-600 to-rose-500 px-4 py-3 flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <span className="text-lg">🔥</span>
              <h2 className="font-black text-sm sm:text-base tracking-wide uppercase">Sản Phẩm Chay Nổi Bật</h2>
              <span className="hidden sm:inline-block bg-yellow-300 text-purple-950 text-[10px] font-black px-2 py-0.5 rounded-full">GIÁ GỐC 0Đ PHÍ</span>
            </div>
            <Link href="/san-pham" className="text-xs font-extrabold text-yellow-200 hover:text-white">Lọc như Shopee →</Link>
          </div>
          <div className="p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {featured.map(p => <ProductCard key={p.id} p={p} />)}
          </div>
        </section>
      )}

      {/* 5. TAB 1 PREVIEW: Sản Phẩm Chay (Shopee Sort + Category Pills) */}
      <section className="space-y-3">
        <div className="bg-white rounded-2xl border border-purple-100 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b-2 border-purple-600 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-black text-sm sm:text-base text-purple-800 uppercase tracking-wide">🛍️ Sản Phẩm Chay Hôm Nay</h2>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {[['popular', 'Phổ biến'], ['newest', 'Mới nhất'], ['bestselling', 'Bán chạy'], ['price_asc', 'Giá thấp → cao']].map(([k, l]) => (
                <button key={k} onClick={() => setSort(k)}
                  className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-extrabold transition-colors ${sort === k ? 'bg-purple-700 text-white' : 'bg-purple-50 text-purple-800 hover:bg-purple-100'}`}>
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
            <p className="text-sm font-bold text-zinc-600 mb-3">Chưa có sản phẩm nào — hãy là nhà hàng đầu tiên đăng bán miễn phí!</p>
            <Link href="/dang-bai" className="inline-block bg-cta-gradient text-white text-xs font-black px-5 py-2.5 rounded-xl">
              + Đăng bán miễn phí ngay
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {products.map(p => <ProductCard key={p.id} p={p} />)}
            </div>
            <div className="text-center pt-1">
              <Link href="/san-pham" className="inline-block bg-white hover:bg-purple-600 hover:text-white text-purple-700 border-2 border-purple-200 font-black text-xs sm:text-sm px-8 py-2.5 rounded-xl transition-colors">
                Xem &amp; Lọc tất cả sản phẩm chay →
              </Link>
            </div>
          </>
        )}
      </section>

      {/* 6. TAB 2 PREVIEW: Nhà Hàng & Shop Chay (Auto-listed with Region filters) */}
      <section className="bg-white rounded-2xl border border-purple-100 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-black text-base sm:text-lg text-purple-950">🏪 Nhà Hàng &amp; Shop Chay Đã Đăng Ký</h2>
            <p className="text-xs text-zinc-500">Tự động cập nhật khi nhà hàng đăng ký · Lọc nhanh theo khu vực &amp; 34 tỉnh thành</p>
          </div>
          <Link href="/gian-hang" className="text-xs font-extrabold text-purple-700 hover:underline">Xem tất cả →</Link>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {REGIONS.map(r => (
            <Link key={r.value} href={`/gian-hang?region=${r.value}`}
              className="flex-shrink-0 px-3.5 py-1.5 rounded-full bg-purple-50 hover:bg-purple-600 text-purple-800 hover:text-white text-xs font-extrabold transition-colors">
              {r.label}
            </Link>
          ))}
        </div>

        {shops.length === 0 ? (
          <p className="text-center text-sm text-zinc-400 py-6">Chưa có nhà hàng nào. <Link href="/dang-bai?tab=shop" className="text-purple-700 font-bold underline">Mở gian hàng miễn phí →</Link></p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {shops.map(s => <ShopCard key={s.id} s={s} />)}
          </div>
        )}
      </section>

      {/* 7. TAB 3 PREVIEW: Ăn Chay Sống Khoẻ */}
      <section className="bg-white rounded-2xl border border-purple-100 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-black text-base sm:text-lg text-purple-950">🌿 Ăn Chay Sống Khoẻ</h2>
            <p className="text-xs text-zinc-500">Chia sẻ kiến thức dinh dưỡng, sức khoẻ &amp; lối sống thuần chay từ cộng đồng &amp; nhà hàng</p>
          </div>
          <div className="flex gap-2 items-center">
            <Link href="/dang-bai?tab=article" className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold">
              ✍️ Viết bài
            </Link>
            <Link href="/tin-tuc" className="text-xs font-extrabold text-purple-700 hover:underline">Đọc tất cả →</Link>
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
