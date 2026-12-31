import Link from 'next/link'
import { PRODUCT_CAT_MAP, SHOP_TYPE_MAP, WELLNESS_TOPIC_MAP, fmtVnd, fmtDate, buildMapsDir, isOpenNow } from '@/lib/constants'

export function ProductCard({ p }) {
  const thumb = p.images?.[0]
  const hasDiscount = p.originalPrice > p.price && p.price > 0
  const discountPct = hasDiscount ? Math.round((1 - p.price / p.originalPrice) * 100) : 0

  return (
    <Link href={`/san-pham/${p.id}`}
      className="group bg-white rounded-xl border border-purple-100/80 hover:border-purple-500 hover:shadow-lg hover:shadow-purple-500/10 hover:-translate-y-0.5 transition-all overflow-hidden flex flex-col">
      <div className="relative aspect-square bg-purple-50/60 overflow-hidden">
        {thumb ? (
          <img src={thumb} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">🪷</div>
        )}
        {p.featured && (
          <span className="absolute top-1.5 left-0 bg-cta-gradient text-white text-[10px] font-black px-2 py-0.5 rounded-r-full shadow">
            ★ Nổi bật
          </span>
        )}
        {discountPct > 0 && (
          <span className="absolute top-0 right-0 bg-yellow-300 text-rose-600 text-[10px] font-black px-1.5 py-1 rounded-bl-xl leading-none shadow-sm">
            -{discountPct}%
          </span>
        )}
        {p.isVegan !== false && (
          <span className="absolute bottom-1.5 left-1.5 bg-purple-950/80 backdrop-blur-sm text-yellow-300 text-[9px] font-black px-1.5 py-0.5 rounded">
            🌱 Thuần chay
          </span>
        )}
      </div>

      <div className="p-2.5 flex-1 flex flex-col">
        <h3 className="text-xs sm:text-[13px] font-bold text-zinc-900 line-clamp-2 leading-snug min-h-[2.4em]">
          {p.name}
        </h3>

        <div className="flex flex-wrap gap-1 mt-1.5 mb-2">
          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 truncate max-w-[115px]">
            {(PRODUCT_CAT_MAP[p.category] || 'Sản phẩm chay').replace(/^\S+\s*/, '')}
          </span>
          {p.shopName && (
            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 truncate max-w-[100px]">
              {p.shopName}
            </span>
          )}
        </div>

        <div className="mt-auto">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-black text-rose-600 text-sm sm:text-base tracking-tight">{fmtVnd(p.price)}</span>
            {hasDiscount && <span className="text-[10px] text-zinc-400 line-through">{fmtVnd(p.originalPrice)}</span>}
          </div>

          <div className="flex items-center justify-between text-[10px] text-zinc-500 mt-1.5 gap-1">
            <span className="flex items-center gap-0.5">
              {p.reviewCount > 0 ? (
                <><span className="text-amber-400">★</span><span className="font-bold text-zinc-700">{p.rating}</span></>
              ) : (
                <span className="text-purple-600 font-bold">Mới</span>
              )}
              {p.soldCount > 0 && <span className="ml-1 text-zinc-400">· Bán {p.soldCount}</span>}
            </span>
            <span className="truncate max-w-[95px] text-zinc-400">
              {p.province && p.province !== 'Chưa phân loại' ? p.province : 'Toàn quốc'}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-purple-50 group-hover:bg-purple-600 text-purple-700 group-hover:text-white text-[11px] font-extrabold text-center py-1.5 transition-colors">
        Xem &amp; Đặt ngay →
      </div>
    </Link>
  )
}

export function ShopCard({ s }) {
  const thumb = s.logo || s.images?.[0] || s.cover
  const open = isOpenNow(s.hours)
  return (
    <div className="bg-white rounded-2xl border border-purple-100 hover:border-purple-400 hover:shadow-md transition-all overflow-hidden flex flex-col">
      <Link href={`/shop/${s.slug || s.id}`} className="flex gap-3 p-3 flex-1">
        <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-purple-50 flex-shrink-0">
          {thumb ? (
            <img src={thumb} alt={s.name} loading="lazy" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-3xl">🏪</div>
          )}
          {open !== null && (
            <span className={`absolute bottom-1 left-1 text-[9px] font-black px-1.5 py-0.5 rounded-full text-white ${open ? 'bg-emerald-600' : 'bg-rose-500'}`}>
              {open ? 'Mở cửa' : 'Đóng'}
            </span>
          )}
        </div>
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">
              {SHOP_TYPE_MAP[s.type] || '🍽️ Nhà hàng chay'}
            </span>
            {s.verified && <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-purple-600 text-white">✓ Chính chủ</span>}
            {s.avgRating > 0 && <span className="text-[10px] font-extrabold text-amber-500">★ {s.avgRating}</span>}
          </div>
          <h3 className="font-extrabold text-sm text-zinc-900 line-clamp-1">{s.name}</h3>
          <p className="text-xs text-zinc-500 line-clamp-1 mt-0.5">📍 {s.address ? `${s.address}, ` : ''}{s.province}</p>
          <div className="mt-auto pt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
            {s.hours && <span>🕐 {s.hours}</span>}
            {(s.sampleMenu?.length > 0 || s.menuPhotos?.length > 0) && <span className="text-purple-700 font-bold">📋 Có menu</span>}
          </div>
        </div>
      </Link>
      <div className="px-3 pb-3 pt-1 flex gap-1.5 border-t border-purple-50">
        {s.phone && (
          <a href={`tel:${String(s.phone).replace(/\D/g, '')}`}
            className="flex-1 text-center py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-extrabold">
            📞 Gọi
          </a>
        )}
        {s.address && (
          <a href={buildMapsDir(s)} target="_blank" rel="noreferrer"
            className="flex-1 text-center py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-extrabold">
            🧭 Chỉ đường
          </a>
        )}
        <Link href={`/shop/${s.slug || s.id}`}
          className="flex-1 text-center py-1.5 rounded-lg bg-cta-gradient text-white text-xs font-extrabold">
          Vào Quán →
        </Link>
      </div>
    </div>
  )
}

export function ArticleCard({ a }) {
  return (
    <Link href={`/tin-tuc/${a.slug || a.id}`}
      className="bg-white rounded-2xl border border-purple-100 hover:border-purple-400 hover:shadow-md transition-all p-3.5 flex gap-3.5 items-start">
      {a.coverImage ? (
        <img src={a.coverImage} alt={a.title} loading="lazy" className="w-24 h-20 rounded-xl object-cover flex-shrink-0" />
      ) : (
        <div className="w-16 h-16 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-2xl flex-shrink-0">🌿</div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap mb-1">
          <span className="inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
            {WELLNESS_TOPIC_MAP[a.topic] || '🌿 Ăn Chay Sống Khoẻ'}
          </span>
          <span className="text-[10px] text-zinc-400">✍️ {a.authorName || 'Ban biên tập'} · {fmtDate(a.createdAt)}</span>
        </div>
        <h3 className="font-extrabold text-sm text-zinc-900 line-clamp-2">{a.title}</h3>
        {a.summary && <p className="text-xs text-zinc-500 line-clamp-2 mt-1">{a.summary}</p>}
      </div>
    </Link>
  )
}
