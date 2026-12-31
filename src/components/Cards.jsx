import Link from 'next/link'
import { PRODUCT_CAT_MAP, SHOP_TYPE_MAP, WELLNESS_TOPIC_MAP, fmtVnd, fmtDate, buildMapsDir, isOpenNow, getSaleInfo, getStockInfo } from '@/lib/constants'

export function ProductCard({ p }) {
  const thumb = p.images?.[0]
  const { finalPrice, strikePrice, discountPct, isOnSale, isFreeGift } = getSaleInfo(p)
  const stockInfo = getStockInfo(p)

  return (
    <Link href={`/san-pham/${p.id}`}
      className={`group rounded-2xl hover:-translate-y-0.5 transition-all overflow-hidden flex flex-col ${
        isFreeGift
          ? 'bg-gradient-to-b from-amber-50 via-white to-rose-50/80 border-2 border-amber-400 ring-2 ring-amber-200/70 shadow-md shadow-amber-300/30 hover:border-orange-500 hover:shadow-lg'
          : 'bg-white border border-pink-100 hover:border-pink-400 hover:shadow-lg hover:shadow-pink-500/12'
      }`}>
      <div className="relative aspect-square bg-pink-50/50 overflow-hidden">
        {thumb ? (
          <img src={thumb} alt={p.name} loading="lazy"
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${stockInfo.isOutOfStock ? 'grayscale opacity-70' : ''}`} />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">🪷</div>
        )}

        {/* Nhãn nổi bật cho Sản phẩm Tặng Tri Ân 0đ */}
        {isFreeGift ? (
          <span className="absolute top-1.5 left-0 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white text-[10px] font-black px-2.5 py-0.5 rounded-r-full shadow-md tracking-wide">
            🎁 TẶNG TRI ÂN · 0Đ
          </span>
        ) : p.featured ? (
          <span className="absolute top-1.5 left-0 bg-cta-gradient text-white text-[10px] font-black px-2 py-0.5 rounded-r-full shadow">
            🪷 Nổi bật
          </span>
        ) : null}

        {!isFreeGift && discountPct > 0 && (
          <span className="absolute top-0 right-0 bg-yellow-300 text-rose-700 text-[10px] font-black px-1.5 py-1 rounded-bl-xl leading-none shadow-sm">
            -{discountPct}%
          </span>
        )}

        {stockInfo.isOutOfStock && (
          <div className="absolute inset-0 bg-zinc-900/45 flex items-center justify-center">
            <span className="bg-zinc-900/90 text-white text-[11px] font-black px-3 py-1 rounded-full border border-white/30 shadow">
              ⛔ HẾT HÀNG
            </span>
          </div>
        )}

        {!stockInfo.isOutOfStock && stockInfo.isLowStock && (
          <span className="absolute bottom-1.5 right-1.5 bg-rose-600/95 text-white text-[9px] font-black px-1.5 py-0.5 rounded-md shadow">
            🔥 Còn {stockInfo.count}
          </span>
        )}

        {p.isVegan !== false && (
          <span className="absolute bottom-1.5 left-1.5 bg-emerald-900/80 backdrop-blur-sm text-emerald-100 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md">
            🌿 Thuần chay
          </span>
        )}
      </div>

      <div className="p-2.5 flex-1 flex flex-col">
        <h3 className={`text-xs sm:text-[13px] font-bold line-clamp-2 leading-snug min-h-[2.4em] ${isFreeGift ? 'text-amber-950' : 'text-zinc-900'}`}>
          {p.name}
        </h3>

        <div className="flex flex-wrap gap-1 mt-1.5 mb-2">
          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded truncate max-w-[115px] ${isFreeGift ? 'bg-amber-100 text-amber-900' : 'bg-pink-50 text-pink-700'}`}>
            {isFreeGift ? '🎁 Quà tặng tri ân' : (PRODUCT_CAT_MAP[p.category] || 'Sản phẩm chay').replace(/^\S+\s*/, '')}
          </span>
          {p.shopName && (
            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 truncate max-w-[100px]">
              {p.shopName}
            </span>
          )}
        </div>

        <div className="mt-auto">
          {isFreeGift ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-400 to-orange-500 text-white font-black text-xs sm:text-sm px-2 py-0.5 rounded-lg shadow-sm">
                🎁 0đ · Tặng Tri Ân
              </span>
            </div>
          ) : (
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="font-black text-rose-600 text-sm sm:text-base tracking-tight">{fmtVnd(finalPrice)}</span>
              {isOnSale && <span className="text-[10px] text-zinc-500 line-through">{fmtVnd(strikePrice)}</span>}
            </div>
          )}

          <div className="flex items-center justify-between text-[10px] text-zinc-600 mt-1.5 gap-1">
            <span className="flex items-center gap-0.5">
              {stockInfo.tracked ? (
                <span className={`font-bold ${stockInfo.isOutOfStock ? 'text-rose-600' : stockInfo.isLowStock ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {stockInfo.isOutOfStock ? 'Hết hàng' : `Kho: ${stockInfo.count}`}
                </span>
              ) : p.reviewCount > 0 ? (
                <><span className="text-amber-400">★</span><span className="font-bold text-zinc-700">{p.rating}</span></>
              ) : (
                <span className="text-pink-600 font-bold">Mới</span>
              )}
              {p.soldCount > 0 && <span className="ml-1 text-zinc-500">· Bán {p.soldCount}</span>}
            </span>
            <span className="truncate max-w-[95px] text-zinc-500">
              {p.province && p.province !== 'Chưa phân loại' ? p.province : 'Toàn quốc'}
            </span>
          </div>
        </div>
      </div>

      <div className={`text-[11px] font-extrabold text-center py-1.5 transition-colors ${
        stockInfo.isOutOfStock
          ? 'bg-zinc-100 text-zinc-500'
          : isFreeGift
            ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white group-hover:opacity-95'
            : 'bg-pink-50/80 group-hover:bg-pink-600 text-pink-700 group-hover:text-white'
      }`}>
        {stockInfo.isOutOfStock ? 'Tạm hết hàng' : isFreeGift ? '🎁 Nhận Quà Tri Ân 0đ →' : 'Xem & Đặt ngay →'}
      </div>
    </Link>
  )
}

export function ShopCard({ s }) {
  const thumb = s.logo || s.images?.[0] || s.cover
  const open = isOpenNow(s.hours)
  return (
    <div className="bg-white rounded-2xl border border-pink-100 hover:border-pink-400 hover:shadow-md hover:shadow-pink-500/10 transition-all overflow-hidden flex flex-col">
      <Link href={`/shop/${s.slug || s.id}`} className="flex gap-3 p-3 flex-1">
        <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-pink-50 flex-shrink-0">
          {thumb ? (
            <img src={thumb} alt={s.name} loading="lazy" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-3xl">🪷</div>
          )}
          {open !== null && (
            <span className={`absolute bottom-1 left-1 text-[9px] font-black px-1.5 py-0.5 rounded-full text-white ${open ? 'bg-emerald-600' : 'bg-rose-500'}`}>
              {open ? 'Mở cửa' : 'Đóng'}
            </span>
          )}
        </div>
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-pink-50 text-pink-700">
              {SHOP_TYPE_MAP[s.type] || '🍽️ Nhà hàng chay'}
            </span>
            {s.verified && <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">✓ Chính chủ</span>}
            {s.avgRating > 0 && <span className="text-[10px] font-extrabold text-amber-500">★ {s.avgRating}</span>}
          </div>
          <h3 className="font-extrabold text-sm text-zinc-900 line-clamp-1">{s.name}</h3>
          <p className="text-xs text-zinc-500 line-clamp-1 mt-0.5">📍 {s.address ? `${s.address}, ` : ''}{s.province}</p>
          <div className="mt-auto pt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
            {s.hours && <span>🕐 {s.hours}</span>}
            {(s.sampleMenu?.length > 0 || s.menuPhotos?.length > 0) && <span className="text-emerald-700 font-bold">📋 Có menu</span>}
          </div>
        </div>
      </Link>
      <div className="px-3 pb-3 pt-1 flex gap-1.5 border-t border-pink-50">
        {s.phone && (
          <a href={`tel:${String(s.phone).replace(/\D/g, '')}`}
            className="flex-1 text-center py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-extrabold whitespace-nowrap">
            📞 Gọi
          </a>
        )}
        {s.address && (
          <a href={buildMapsDir(s)} target="_blank" rel="noreferrer"
            className="flex-1 text-center py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-extrabold whitespace-nowrap">
            🧭 Chỉ đường
          </a>
        )}
        <Link href={`/shop/${s.slug || s.id}`}
          className="flex-1 text-center py-2 rounded-xl bg-cta-gradient text-white text-xs font-extrabold whitespace-nowrap">
          Vào Quán →
        </Link>
      </div>
    </div>
  )
}

export function ArticleCard({ a }) {
  return (
    <Link href={`/tin-tuc/${a.slug || a.id}`}
      className="bg-white rounded-2xl border border-pink-100 hover:border-emerald-400 hover:shadow-md transition-all p-3.5 flex gap-3.5 items-start">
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
          <span className="text-[10px] text-zinc-500">✍️ {a.authorName || 'Ban biên tập'} · {fmtDate(a.createdAt)}</span>
        </div>
        <h3 className="font-extrabold text-sm text-zinc-900 line-clamp-2">{a.title}</h3>
        {a.summary && <p className="text-xs text-zinc-500 line-clamp-2 mt-1">{a.summary}</p>}
      </div>
    </Link>
  )
}
