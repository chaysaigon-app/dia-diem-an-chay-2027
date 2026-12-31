'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getRecipeBySlugOrId, listProducts } from '@/lib/db'
import { RECIPE_CAT_MAP, fmtDate } from '@/lib/constants'
import ReviewSection from '@/components/ReviewSection'
import { ProductCard } from '@/components/Cards'

export default function MonChayDetailPage({ params }) {
  const { slug } = params
  const [recipe, setRecipe]     = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const r = await getRecipeBySlugOrId(slug)
      setRecipe(r)
      // Gợi ý sản phẩm gia vị / thực phẩm chay liên quan (Shoppable Recipe)
      if (r) {
        listProducts({ pageSize: 4 }).then(res => setProducts(res.items)).catch(() => {})
      }
      setLoading(false)
    }
    load()
  }, [slug])

  if (loading) return <div className="max-w-3xl mx-auto p-10 text-center text-gray-400">⏳ Đang tải công thức...</div>
  if (!recipe) return (
    <div className="max-w-md mx-auto p-10 text-center">
      <p className="text-4xl mb-2">🍲</p>
      <p className="font-bold text-gray-700 mb-3">Không tìm thấy công thức này</p>
      <Link href="/mon-chay" className="text-green-700 font-bold underline">← Danh sách món chay</Link>
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-5 space-y-5">
      <div className="text-xs text-gray-400 flex items-center gap-1.5">
        <Link href="/" className="hover:text-green-700">Trang chủ</Link>
        <span>/</span>
        <Link href="/mon-chay" className="hover:text-green-700">Món chay</Link>
        <span>/</span>
        <span className="text-gray-600 truncate">{recipe.title}</span>
      </div>

      <article className="bg-white rounded-3xl border border-green-100 overflow-hidden">
        {recipe.images?.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 bg-amber-50">
            {recipe.images.slice(0, 4).map((u, i) => (
              <img key={i} src={u} alt={recipe.title}
                className={`w-full object-cover ${recipe.images.length === 1 ? 'sm:col-span-2 max-h-96' : 'h-56'}`} />
            ))}
          </div>
        )}

        <div className="p-5 sm:p-7 space-y-5">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800">
                {RECIPE_CAT_MAP[recipe.category] || '🍳 Món chay'}
              </span>
              {recipe.cookTime && <span className="text-xs text-gray-500 font-semibold">⏱ {recipe.cookTime}</span>}
              <span className="text-xs text-gray-400">✍️ {recipe.authorName || 'Ban biên tập'} · {fmtDate(recipe.createdAt)}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">{recipe.title}</h1>
            {recipe.subtitle && <p className="text-sm text-gray-600 mt-2">{recipe.subtitle}</p>}
          </div>

          {recipe.ingredients?.length > 0 && (
            <div className="bg-green-50/60 border border-green-100 rounded-2xl p-4">
              <h2 className="font-black text-base text-green-800 mb-2.5">🥬 Nguyên liệu</h2>
              <ul className="space-y-1.5 text-sm text-gray-800">
                {recipe.ingredients.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-green-600 font-bold">•</span><span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {recipe.steps?.length > 0 && (
            <div>
              <h2 className="font-black text-base text-gray-900 mb-3">👨‍🍳 Các bước thực hiện</h2>
              <ol className="space-y-3">
                {recipe.steps.map((st, i) => (
                  <li key={i} className="flex gap-3 items-start">
                    <span className="w-6 h-6 rounded-full bg-green-600 text-white text-xs font-black flex items-center justify-center flex-shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <p className="text-sm text-gray-800 leading-relaxed">{st}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Hỗ trợ bài công thức migrate dạng HTML từ DB cũ */}
          {recipe.contentHtml && !recipe.ingredients?.length && !recipe.steps?.length && (
            <div className="prose-clean text-sm text-gray-800" dangerouslySetInnerHTML={{ __html: recipe.contentHtml }} />
          )}

          {recipe.tips && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900">
              <p className="font-extrabold mb-1">💡 Mẹo nhỏ để món ngon hơn:</p>
              <p className="whitespace-pre-line">{recipe.tips}</p>
            </div>
          )}

          {recipe.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-100">
              {recipe.tags.map(t => (
                <span key={t} className="text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 font-semibold">#{t}</span>
              ))}
            </div>
          )}
        </div>
      </article>

      {/* Sản phẩm gợi ý */}
      {products.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="font-black text-base text-gray-900">🛒 Nguyên liệu &amp; Đồ chay đang bán</h2>
            <Link href="/san-pham" className="text-xs font-bold text-green-700 hover:underline">Xem chợ →</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {products.map(p => <ProductCard key={p.id} p={p} />)}
          </div>
        </div>
      )}

      {/* Bình luận món chay */}
      <ReviewSection targetType="recipe" targetId={recipe.id} withRating={false} title="💬 Bình luận & Hỏi đáp cách nấu" />
    </div>
  )
}
