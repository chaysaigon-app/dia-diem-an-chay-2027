'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { listProducts, listRestaurants, listRecipes, listArticles } from '@/lib/db'
import { PRODUCT_CATS } from '@/lib/constants'
import { ProductCard, RestaurantCard, RecipeCard, ArticleCard } from '@/components/Cards'

export default function HomePage() {
  const router = useRouter()
  const [kw, setKw]               = useState('')
  const [cat, setCat]             = useState('')
  const [products, setProducts]   = useState([])
  const [restaurants, setRests]   = useState([])
  const [recipes, setRecipes]     = useState([])
  const [articles, setArticles]   = useState([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    Promise.all([
      listProducts({ pageSize: 12 }).then(r => setProducts(r.items)).catch(() => {}),
      listRestaurants({ pageSize: 6 }).then(r => setRests(r.items)).catch(() => {}),
      listRecipes({ pageSize: 6 }).then(r => setRecipes(r.items)).catch(() => {}),
      listArticles({ pageSize: 4 }).then(setArticles).catch(() => {}),
    ]).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!cat && products.length) return
    listProducts({ category: cat, pageSize: 12 }).then(r => setProducts(r.items)).catch(() => {})
  }, [cat])

  function handleSearch(e) {
    e.preventDefault()
    if (kw.trim()) router.push(`/san-pham?q=${encodeURIComponent(kw.trim())}`)
  }

  return (
    <div>
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-[#052e16] via-[#14532d] to-[#16a34a] text-white">
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
          <div className="max-w-2xl">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider bg-white/15 text-green-200 px-3 py-1 rounded-full mb-3">
              🌿 Chợ Chay Đa Nhà Bán · 34 Tỉnh Thành
            </span>
            <h1 className="text-2xl sm:text-4xl font-black leading-tight mb-2">
              Sản phẩm chay, Quán chay &amp; Món chay <span className="text-green-300">tinh gọn</span>
            </h1>
            <p className="text-sm text-green-100/80 mb-5">
              Mua đồ chay trực tiếp từ nhà bán hàng, tra cứu quán chay toàn quốc có menu &amp; chỉ đường, chia sẻ công thức nấu chay.
            </p>
            <form onSubmit={handleSearch} className="flex gap-2 bg-white p-1.5 rounded-2xl shadow-lg max-w-xl">
              <input value={kw} onChange={e => setKw(e.target.value)}
                placeholder="Tìm chả lụa chay, nước tương, hạt dinh dưỡng..."
                className="flex-1 px-3 py-2 text-sm text-gray-900 focus:outline-none rounded-xl" />
              <button type="submit" className="bg-green-600 hover:bg-green-700 text-white font-extrabold text-sm px-5 py-2 rounded-xl flex-shrink-0">
                🔍 Tìm
              </button>
            </form>
            <div className="flex flex-wrap gap-2 mt-4">
              <Link href="/dang-bai" className="bg-green-400 hover:bg-green-300 text-green-950 font-black text-xs px-4 py-2 rounded-full">
                + Mở gian hàng &amp; Đăng bán miễn phí
              </Link>
              <Link href="/quan-an" className="bg-white/15 hover:bg-white/25 text-white font-bold text-xs px-4 py-2 rounded-full">
                🍽️ Tìm quán chay
              </Link>
              <Link href="/mon-chay" className="bg-white/15 hover:bg-white/25 text-white font-bold text-xs px-4 py-2 rounded-full">
                🍳 Xem công thức chay
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-6 space-y-10">
        {/* 1. SẢN PHẨM CHAY */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-black text-lg sm:text-xl text-gray-900">🛒 Sản phẩm chay</h2>
            <Link href="/san-pham" className="text-xs font-extrabold text-green-700 hover:underline">Xem tất cả →</Link>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-3 mb-2">
            <button onClick={() => setCat('')}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${!cat ? 'bg-green-700 text-white' : 'bg-white text-gray-600 border border-green-100'}`}>
              ✨ Tất cả
            </button>
            {PRODUCT_CATS.map(c => (
              <button key={c.value} onClick={() => setCat(c.value)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${cat === c.value ? 'bg-green-700 text-white' : 'bg-white text-gray-600 border border-green-100'}`}>
                {c.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {[...Array(8)].map((_, i) => <div key={i} className="h-64 rounded-2xl bg-white animate-pulse" />)}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-green-100">
              <p className="text-3xl mb-2">🌿</p>
              <p className="text-sm font-bold text-gray-600 mb-3">Chưa có sản phẩm trong danh mục này</p>
              <Link href="/dang-bai" className="inline-block bg-green-600 text-white text-xs font-extrabold px-5 py-2.5 rounded-full">
                + Đăng sản phẩm đầu tiên
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {products.map(p => <ProductCard key={p.id} p={p} />)}
            </div>
          )}
        </section>

        {/* 2. QUÁN CHAY */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-black text-lg sm:text-xl text-gray-900">🍽️ Quán chay nổi bật</h2>
            <Link href="/quan-an" className="text-xs font-extrabold text-green-700 hover:underline">Xem 34 tỉnh thành →</Link>
          </div>
          {restaurants.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center text-sm text-gray-400 border border-green-100">
              Chưa có quán chay nào. <Link href="/dang-bai?tab=restaurant" className="text-green-700 font-bold underline">Thêm quán ngay →</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {restaurants.map(r => <RestaurantCard key={r.id} r={r} />)}
            </div>
          )}
        </section>

        {/* 3. MÓN CHAY / CÔNG THỨC */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-black text-lg sm:text-xl text-gray-900">🍳 Công thức món chay</h2>
            <Link href="/mon-chay" className="text-xs font-extrabold text-green-700 hover:underline">Xem tất cả →</Link>
          </div>
          {recipes.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center text-sm text-gray-400 border border-green-100">
              Chưa có công thức. <Link href="/dang-bai?tab=recipe" className="text-green-700 font-bold underline">Chia sẻ món chay đầu tiên →</Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {recipes.map(r => <RecipeCard key={r.id} r={r} />)}
            </div>
          )}
        </section>

        {/* 4. TIN TỨC SỨC KHOẺ & DINH DƯỠNG */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-black text-lg sm:text-xl text-gray-900">📰 Sức khoẻ, Dinh dưỡng &amp; Nấu ăn</h2>
            <Link href="/tin-tuc" className="text-xs font-extrabold text-green-700 hover:underline">Đọc thêm →</Link>
          </div>
          {articles.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center text-sm text-gray-400 border border-green-100">
              Tin tức dinh dưỡng chay sẽ sớm được cập nhật.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {articles.map(a => <ArticleCard key={a.id} a={a} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
