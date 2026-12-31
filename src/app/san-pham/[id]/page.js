'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getProduct, getShopByIdOrSlug } from '@/lib/db'
import { PRODUCT_CAT_MAP, fmtVnd, buildZalo, buildTel, buildMapsDir, isOpenNow, getSaleInfo, getStockInfo } from '@/lib/constants'
import ReviewSection from '@/components/ReviewSection'
import QuickOrderModal from '@/components/QuickOrderModal'
import ReportButton from '@/components/ReportButton'

export default function ProductDetailPage({ params }) {
  const { id } = params
  const [product, setProduct]     = useState(null)
  const [shop, setShop]           = useState(null)
  const [loading, setLoading]     = useState(true)
  const [imgIdx, setImgIdx]       = useState(0)
  const [showOrder, setShowOrder] = useState(false)

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      try {
        const p = await getProduct(id)
        if (!alive) return
        setProduct(p)
        if (p) {
          const s = await getShopByIdOrSlug(p.shopSlug || p.shopId || p.sellerId).catch(() => null)
          if (alive) setShop(s)
        }
      } catch {
        if (alive) setProduct(null)
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => { alive = false }
  }, [id])

  if (loading) return <div className="max-w-5xl mx-auto p-10 text-center text-zinc-400">⏳ Đang tải sản phẩm...</div>
  if (!product) return <div className="max-w-md mx-auto p-10 text-center"><p className="text-4xl mb-2">🪷</p><p className="font-bold mb-3">Không tìm thấy sản phẩm</p><Link href="/san-pham" className="text-pink-700 font-bold underline">← Sàn Chay</Link></div>

  const imgs = product.images || []
  const zalo = buildZalo(shop?.zalo || shop?.phone || product.shopPhone)
  const tel  = buildTel(shop?.phone || product.shopPhone)
  const open = isOpenNow(shop?.hours)
  const { finalPrice, strikePrice, discountPct, isOnSale, isFreeGift } = getSaleInfo(product)
  const stockInfo = getStockInfo(product)

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 py-4 space-y-4 pb-24 sm:pb-6">
      <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 flex-wrap">
        <div className="flex items-center gap-1.5 min-w-0">
          <Link href="/" className="hover:text-pink-700">Trang chủ</Link><span>/</span>
          <Link href="/san-pham" className="hover:text-pink-700">Sản phẩm chay</Link><span>/</span>
          <span className="text-zinc-600 truncate">{product.name}</span>
        </div>
        <ReportButton targetType="product" targetId={product.id} targetTitle={product.name} targetOwnerId={product.sellerId} label="🚩 Báo cáo gian lận" />
      </div>

      <div className="bg-white rounded-2xl border border-pink-100 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5 p-3 sm:p-4 bg-pink-50/30">
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-white border border-pink-100 flex items-center justify-center">
            {imgs[imgIdx] ? <img src={imgs[imgIdx]} alt={product.name} className="w-full h-full object-cover" /> : <span className="text-6xl">🪷</span>}
            {discountPct > 0 && <span className="absolute top-2.5 right-2.5 bg-yellow-300 text-rose-600 text-xs font-black px-2.5 py-1 rounded-full shadow">GIẢM {discountPct}%</span>}
          </div>
          {imgs.length > 1 && (
            <div className="flex gap-2 mt-2.5 overflow-x-auto no-scrollbar">
              {imgs.map((u, i) => (
                <button key={i} onClick={() => setImgIdx(i)} className={`w-14 h-14 rounded-xl overflow-hidden border-2 flex-shrink-0 ${i === imgIdx ? 'border-pink-600' : 'border-transparent'}`}>
                  <img src={u} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="md:col-span-7 p-4 sm:p-6 flex flex-col">
          <div className="flex items-center gap-1.5 flex-wrap mb-2">
            {isFreeGift && (
              <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-sm">
                🎁 SẢN PHẨM TẶNG TRI ÂN · 0Đ
              </span>
            )}
            {product.featured && !isFreeGift && <span className="text-[10px] font-black px-2 py-0.5 rounded bg-cta-gradient text-white">★ Nổi bật</span>}
            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-yellow-300 text-pink-950">💯 0đ Phí Sàn</span>
            {stockInfo.tracked && (
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                stockInfo.isOutOfStock ? 'bg-rose-100 text-rose-700' : stockInfo.isLowStock ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {stockInfo.isOutOfStock ? '⛔ Tạm hết hàng' : stockInfo.isLowStock ? `🔥 Chỉ còn ${stockInfo.count} trong kho` : `📦 Còn ${stockInfo.count} trong kho`}
              </span>
            )}
            <span className="text-[11px] font-bold text-zinc-400">{PRODUCT_CAT_MAP[product.category] || '📦 Khác'}</span>
          </div>

          <h1 className="text-lg sm:text-2xl font-black text-zinc-900 leading-snug">{product.name}</h1>

          <div className="flex items-center gap-3 text-xs text-zinc-500 mt-2 mb-3">
            <span className="text-amber-500 font-black">★ {product.rating || '5.0'} <span className="text-zinc-400 font-normal">({product.reviewCount || 0} đánh giá)</span></span>
            <span>|</span>
            <span>Đã bán <strong className="text-zinc-800">{product.soldCount || 0}</strong></span>
            {product.province && product.province !== 'Chưa phân loại' && <><span>|</span><span>📍 {product.province}</span></>}
          </div>

          <div className={`rounded-2xl p-4 mb-4 border-2 ${
            isFreeGift
              ? 'bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 border-amber-300 shadow-sm'
              : 'bg-gradient-to-r from-pink-50 to-pink-50 border-pink-100'
          }`}>
            {isFreeGift ? (
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600">
                    🎁 0đ · Quà Tặng Tri Ân
                  </span>
                  {product.unit && <span className="text-sm font-bold text-amber-800">/ {product.unit}</span>}
                </div>
                <p className="text-xs text-amber-900 font-bold">
                  💝 Sản phẩm gieo duyên / tặng tri ân hoàn toàn miễn phí (0đ) từ nhà hàng chay.
                </p>
              </div>
            ) : (
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-2xl sm:text-3xl font-black text-rose-600">{fmtVnd(finalPrice)}</span>
                {product.unit && finalPrice > 0 && <span className="text-sm font-bold text-zinc-500">/ {product.unit}</span>}
                {isOnSale && (
                  <>
                    <span className="text-sm sm:text-base text-zinc-400 line-through">{fmtVnd(strikePrice)}</span>
                    <span className="bg-yellow-300 text-rose-600 text-xs font-black px-2 py-0.5 rounded-md">-{discountPct}%</span>
                  </>
                )}
              </div>
            )}
            <p className="text-[11px] text-pink-800 font-semibold mt-1.5">
              💳 Thanh toán Tiền mặt hoặc Chuyển khoản (tự thoả thuận) · Chọn <strong>Nhận tại nhà hàng (0đ)</strong> hoặc <strong>Giao tận nơi (báo giá trước)</strong> khi bấm đặt hàng.
            </p>
          </div>

          <div className="mt-auto hidden md:flex gap-2.5">
            <button onClick={() => !stockInfo.isOutOfStock && setShowOrder(true)} disabled={stockInfo.isOutOfStock}
              className={`flex-1 py-3.5 rounded-xl font-black text-sm shadow-lg transition-all ${
                stockInfo.isOutOfStock
                  ? 'bg-zinc-200 text-zinc-500 cursor-not-allowed shadow-none'
                  : isFreeGift
                    ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:opacity-95 text-white shadow-amber-400/30'
                    : 'bg-cta-gradient hover:opacity-95 text-white shadow-pink-500/25'
              }`}>
              {stockInfo.isOutOfStock ? '⛔ Tạm hết hàng' : isFreeGift ? '🎁 Nhận Quà Tri Ân (0đ)' : '🛒 Đặt Hàng Ngay'}
            </button>
            {zalo && <a href={zalo} target="_blank" rel="noreferrer" className="px-5 py-3.5 rounded-xl bg-pink-50 text-pink-800 font-extrabold text-sm border-2 border-pink-200">💬 Zalo</a>}
            {tel && <a href={tel} className="px-4 py-3.5 rounded-xl bg-zinc-100 text-zinc-800 font-extrabold text-sm">📞 Gọi</a>}
          </div>
        </div>
      </div>

      {/* Integrated Restaurant / Seller Card */}
      <div className="bg-white rounded-2xl border border-pink-100 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-pink-100 overflow-hidden flex items-center justify-center flex-shrink-0 text-2xl border-2 border-pink-200">
            {shop?.logo ? <img src={shop.logo} alt="" className="w-full h-full object-cover" /> : '🏪'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="font-black text-sm sm:text-base text-zinc-900">{shop?.name || product.shopName || 'Nhà hàng chay'}</p>
              {shop?.verified && <span className="text-[10px] bg-pink-600 text-white font-black px-2 py-0.5 rounded-full">✓ Chính chủ</span>}
              {open !== null && <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${open ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{open ? '🟢 Đang mở' : '🔴 Đã đóng'}</span>}
            </div>
            {shop?.address && <p className="text-xs text-zinc-600 mt-0.5">📍 {shop.address}{shop.province ? `, ${shop.province}` : ''}</p>}
            {shop?.hours && <p className="text-[11px] text-zinc-400">🕐 {shop.hours}</p>}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {shop?.address && <a href={buildMapsDir(shop)} target="_blank" rel="noreferrer" className="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold">🧭 Chỉ đường</a>}
          {(shop?.slug || shop?.id || product.shopSlug) && (
            <Link href={`/shop/${shop?.slug || shop?.id || product.shopSlug}`} className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-extrabold">🏪 Xem Nhà Hàng &amp; Menu →</Link>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-pink-100 p-4 sm:p-5 shadow-sm">
        <h2 className="font-black text-base text-pink-950 mb-2">📋 Chi tiết sản phẩm</h2>
        <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-line">{product.description || 'Nhà hàng chưa cập nhật mô tả chi tiết.'}</p>
      </div>

      <ReviewSection targetType="product" targetId={product.id} />

      {/* Thanh Đặt Hàng cố định sát đáy trên mobile (không đụng BottomNav, hỗ trợ safe-area iPhone) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-pink-200 px-3 pt-2 pb-safe flex items-center gap-2 shadow-[0_-6px_18px_rgba(131,24,67,0.12)]">
        {zalo && <a href={zalo} target="_blank" rel="noreferrer" className="px-3 py-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-extrabold whitespace-nowrap">💬 Zalo</a>}
        {tel && <a href={tel} className="px-3 py-2.5 rounded-xl bg-zinc-100 text-zinc-800 text-xs font-extrabold whitespace-nowrap">📞 Gọi</a>}
        <button onClick={() => !stockInfo.isOutOfStock && setShowOrder(true)} disabled={stockInfo.isOutOfStock}
          className={`flex-1 py-3 rounded-xl font-black text-sm shadow-md ${
            stockInfo.isOutOfStock
              ? 'bg-zinc-200 text-zinc-500'
              : isFreeGift
                ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white'
                : 'bg-cta-gradient active:scale-[0.99] text-white'
          }`}>
          {stockInfo.isOutOfStock ? '⛔ Tạm hết hàng' : isFreeGift ? '🎁 Nhận Quà 0đ' : `🛒 Đặt hàng · ${fmtVnd(finalPrice)}`}
        </button>
      </div>

      {showOrder && <QuickOrderModal product={product} shop={shop} onClose={() => setShowOrder(false)} />}
    </div>
  )
}
