import Link from 'next/link'
import { PRODUCT_CAT_MAP, RECIPE_CAT_MAP, ARTICLE_CAT_MAP, fmtVnd, buildMapsDir, isOpenNow } from '@/lib/constants'

export function ProductCard({ p }) {
  const thumb = p.images?.[0]
  const hasDiscount = p.originalPrice > p.price && p.price > 0
  return (
    <Link href={`/san-pham/${p.id}`}
      className="group bg-white rounded-2xl border border-green-100 hover:border-green-300 hover:shadow-md transition-all overflow-hidden flex flex-col">
      <div className="relative aspect-square bg-green-50 overflow-hidden">
        {thumb ? (
          <img src={thumb} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">🌿</div>
        )}
        {p.featured && (
          <span className="absolute top-2 left-2 bg-amber-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow">★ Nổi bật</span>
        )}
        {hasDiscount && (
          <span className="absolute top-2 right-2 bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
            -{Math.round((1 - p.price / p.originalPrice) * 100)}%
          </span>
        )}
      </div>
      <div className="p-3 flex-1 flex flex-col">
        <span className="text-[10px] text-gray-400 font-semibold mb-0.5">{PRODUCT_CAT_MAP[p.category] || '📦 Khác'}</span>
        <h3 className="font-bold text-sm text-gray-900 line-clamp-2 leading-snug mb-1.5">{p.name}</h3>
        <div className="mt-auto">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-black text-green-700 text-base">{fmtVnd(p.price)}</span>
            {p.unit && p.price > 0 && <span className="text-[11px] text-gray-400">/{p.unit}</span>}
            {hasDiscount && <span className="text-[11px] text-gray-400 line-through">{fmtVnd(p.originalPrice)}</span>}
          </div>
          <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1.5 gap-1">
            <span className="truncate">📍 {p.province && p.province !== 'Chưa phân loại' ? p.province : (p.sellerName || 'Toàn quốc')}</span>
            {p.reviewCount > 0 && <span className="text-amber-500 font-bold flex-shrink-0">★ {p.rating}</span>}
          </div>
        </div>
      </div>
    </Link>
  )
}

export function RestaurantCard({ r }) {
  const thumb = r.coverImage || r.images?.[0]
  const open = isOpenNow(r.hours)
  const priceTag = ['', '$', '$$', '$$$'][r.priceRange] || ''
  return (
    <div className="bg-white rounded-2xl border border-green-100 hover:border-green-300 hover:shadow-md transition-all overflow-hidden flex flex-col">
      <Link href={`/quan-an/${r.slug || r.id}`} className="flex gap-3 p-3 flex-1">
        <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-green-50 flex-shrink-0">
          {thumb ? (
            <img src={thumb} alt={r.name} loading="lazy" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-3xl">🥗</div>
          )}
          {open !== null && (
            <span className={`absolute bottom-1 left-1 text-[9px] font-black px-1.5 py-0.5 rounded-full text-white ${open ? 'bg-green-600' : 'bg-red-500'}`}>
              {open ? 'Mở' : 'Đóng'}
            </span>
          )}
        </div>
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-50 text-green-700">{r.type || 'thuần chay'}</span>
            {priceTag && <span className="text-[10px] font-bold text-gray-400">{priceTag}</span>}
            {r.avgRating > 0 && <span className="text-[10px] font-bold text-amber-600">★ {r.avgRating}</span>}
          </div>
          <h3 className="font-extrabold text-sm text-gray-900 line-clamp-1">{r.name}</h3>
          <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">📍 {r.address}</p>
          <div className="mt-auto pt-1.5 flex items-center gap-2 text-[11px] text-gray-400">
            {r.hours && <span>🕐 {r.hours}</span>}
            {(r.sampleMenu?.length > 0 || r.menuPhotos?.length > 0) && <span className="text-green-600 font-bold">📋 Có menu</span>}
          </div>
        </div>
      </Link>
      <div className="px-3 pb-3 pt-1 flex gap-2 border-t border-gray-50">
        {r.phone && (
          <a href={`tel:${String(r.phone).replace(/\D/g, '')}`}
            className="flex-1 text-center py-1.5 rounded-xl bg-green-50 hover:bg-green-100 text-green-700 text-xs font-bold">
            📞 Gọi
          </a>
        )}
        <a href={buildMapsDir(r)} target="_blank" rel="noreferrer"
          className="flex-1 text-center py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold">
          🧭 Chỉ đường
        </a>
        <Link href={`/quan-an/${r.slug || r.id}`}
          className="flex-1 text-center py-1.5 rounded-xl bg-gray-900 text-white text-xs font-bold">
          Menu →
        </Link>
      </div>
    </div>
  )
}

export function RecipeCard({ r }) {
  const thumb = r.images?.[0]
  return (
    <Link href={`/mon-chay/${r.slug || r.id}`}
      className="group bg-white rounded-2xl border border-green-100 hover:border-green-300 hover:shadow-md transition-all overflow-hidden flex flex-col">
      <div className="relative aspect-[4/3] bg-amber-50 overflow-hidden">
        {thumb ? (
          <img src={thumb} alt={r.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">🍲</div>
        )}
        <span className="absolute top-2 left-2 bg-white/90 text-gray-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
          {RECIPE_CAT_MAP[r.category] || '🍳 Món chay'}
        </span>
      </div>
      <div className="p-3.5 flex-1 flex flex-col">
        <h3 className="font-extrabold text-sm text-gray-900 line-clamp-2 mb-1">{r.title}</h3>
        {r.subtitle && <p className="text-xs text-gray-500 line-clamp-2 mb-2">{r.subtitle}</p>}
        <div className="mt-auto flex items-center justify-between text-[11px] text-gray-400">
          <span>⏱ {r.cookTime || '30 phút'}</span>
          <span>💬 {r.commentCount || 0}</span>
        </div>
      </div>
    </Link>
  )
}

export function ArticleCard({ a }) {
  return (
    <Link href={`/tin-tuc/${a.slug || a.id}`}
      className="bg-white rounded-2xl border border-green-100 hover:border-green-300 hover:shadow-md transition-all p-4 flex gap-3.5 items-start">
      {a.coverImage ? (
        <img src={a.coverImage} alt={a.title} loading="lazy" className="w-24 h-20 rounded-xl object-cover flex-shrink-0" />
      ) : (
        <div className="w-16 h-16 rounded-xl bg-green-50 flex items-center justify-center text-2xl flex-shrink-0">🥗</div>
      )}
      <div className="flex-1 min-w-0">
        <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 mb-1">
          {ARTICLE_CAT_MAP[a.category] || '🥗 Dinh dưỡng'}
        </span>
        <h3 className="font-extrabold text-sm text-gray-900 line-clamp-2">{a.title}</h3>
        {a.summary && <p className="text-xs text-gray-500 line-clamp-2 mt-1">{a.summary}</p>}
      </div>
    </Link>
  )
}
