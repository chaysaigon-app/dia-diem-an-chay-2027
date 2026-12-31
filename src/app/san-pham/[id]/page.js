'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getProduct, getShopByIdOrSlug } from '@/lib/db'
import { PRODUCT_CAT_MAP, SHIPPING_METHODS, fmtVnd, buildZalo, buildTel, buildMapsDir, isOpenNow } from '@/lib/constants'
import ReviewSection from '@/components/ReviewSection'
import QuickOrderModal from '@/components/QuickOrderModal'

export default function ProductDetailPage({ params }) {
  const { id } = params
  const [product, setProduct]       = useState(null)
  const [shop, setShop]             = useState(null)
  const [loading, setLoading]       = useState(true)
  const [imgIdx, setImgIdx]         = useState(0)
  const [pickedShip, setPickedShip] = useState('pickup')
  const [showOrder, setShowOrder]   = useState(false)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const p = await getProduct(id)
      setProduct(p)
      if (p) {
        const raw = p.shippingMethods?.length ? p.shippingMethods : ['pickup', 'delivery']
        const normMethods = [...new Set(raw.map(m => (m === 'express' || m === 'standard') ? 'delivery' : m))]
        setPickedShip(normMethods[0])
        const s = await getShopByIdOrSlug(p.shopId || p.shopSlug || p.sellerId).catch(() => null)
        setShop(s)
      }
      setLoading(false)
    }
    load()
  }, [id])

  if (loading) return <div className="max-w-5xl mx-auto p-10 text-center text-zinc-400">⏳ Đang tải sản phẩm...</div>
  if (!product) return <div className="max-w-md mx-auto p-10 text-center"><p className="text-4xl mb-2">🪷</p><p className="font-bold mb-3">Không tìm thấy sản phẩm</p><Link href="/san-pham" className="text-purple-700 font-bold underline">← Sàn Chay</Link></div>

  const imgs = product.images || []
  const raw = product.shippingMethods?.length ? product.shippingMethods : ['pickup', 'delivery']
  const methods = [...new Set(raw.map(m => (m === 'express' || m === 'standard') ? 'delivery' : m))]
  const zalo = buildZalo(shop?.zalo || shop?.phone || product.shopPhone)
  const tel  = buildTel(shop?.phone || product.shopPhone)
  const open = isOpenNow(shop?.hours)
  const hasDiscount = product.originalPrice > product.price && product.price > 0
  const discountPct = hasDiscount ? Math.round((1 - product.price / product.originalPrice) * 100) : 0

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 py-4 space-y-4 pb-24 sm:pb-6">
      <div className="text-xs text-zinc-400 flex items-center gap-1.5">
        <Link href="/" className="hover:text-purple-700">Trang chủ</Link><span>/</span>
        <Link href="/san-pham" className="hover:text-purple-700">Sản phẩm chay</Link><span>/</span>
        <span className="text-zinc-600 truncate">{product.name}</span>
      </div>

      <div className="bg-white rounded-2xl border border-purple-100 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5 p-3 sm:p-4 bg-purple-50/30">
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-white border border-purple-100 flex items-center justify-center">
            {imgs[imgIdx] ? <img src={imgs[imgIdx]} alt={product.name} className="w-full h-full object-cover" /> : <span className="text-6xl">🪷</span>}
            {discountPct > 0 && <span className="absolute top-2.5 right-2.5 bg-yellow-300 text-rose-600 text-xs font-black px-2.5 py-1 rounded-full shadow">GIẢM {discountPct}%</span>}
          </div>
          {imgs.length > 1 && (
            <div className="flex gap-2 mt-2.5 overflow-x-auto no-scrollbar">
              {imgs.map((u, i) => (
                <button key={i} onClick={() => setImgIdx(i)} className={`w-14 h-14 rounded-xl overflow-hidden border-2 flex-shrink-0 ${i === imgIdx ? 'border-purple-600' : 'border-transparent'}`}>
                  <img src={u} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="md:col-span-7 p-4 sm:p-6 flex flex-col">
          <div className="flex items-center gap-1.5 flex-wrap mb-2">
            {product.featured && <span className="text-[10px] font-black px-2 py-0.5 rounded bg-cta-gradient text-white">★ Nổi bật</span>}
            <span className="text-[11px] font-bold text-zinc-400">{PRODUCT_CAT_MAP[product.category] || '📦 Khác'}</span>
          </div>

          <h1 className="text-lg sm:text-2xl font-black text-zinc-900 leading-snug">{product.name}</h1>

          <div className="flex items-center gap-3 text-xs text-zinc-500 mt-2 mb-3">
            <span className="text-amber-500 font-black">★ {product.rating || '5.0'} <span className="text-zinc-400 font-normal">({product.reviewCount || 0} đánh giá)</span></span>
            <span>|</span>
            <span>Đã bán <strong className="text-zinc-800">{product.soldCount || 0}</strong></span>
          </div>

          <div className="bg-gradient-to-r from-purple-50 to-fuchsia-50 border border-purple-100 rounded-2xl p-4 mb-4">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-2xl sm:text-3xl font-black text-rose-600">{fmtVnd(product.price)}</span>
              {product.unit && product.price > 0 && <span className="text-sm font-bold text-zinc-500">/ {product.unit}</span>}
              {hasDiscount && <span className="text-sm text-zinc-400 line-through">{fmtVnd(product.originalPrice)}</span>}
            </div>
            <p className="text-[11px] text-purple-800 font-semibold mt-1">
              💳 Thanh toán: Tiền mặt hoặc Chuyển khoản (hai bên tự thoả thuận · web không thu phí)
            </p>
          </div>

          {/* 2 Hình thức giao nhận */}
          <div className="mb-5">
            <p className="text-xs font-extrabold text-zinc-500 uppercase mb-2">Chọn hình thức nhận hàng:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SHIPPING_METHODS.filter(m => methods.includes(m.value)).map(m => {
                const active = pickedShip === m.value
                return (
                  <button key={m.value} type="button" onClick={() => setPickedShip(m.value)}
                    className={`p-3 rounded-xl border-2 text-left transition-all ${active ? 'border-purple-600 bg-purple-50' : 'border-zinc-200 hover:border-purple-200'}`}>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-purple-950">{m.icon} {m.label}</span>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5">{m.desc}</p>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-auto hidden sm:flex gap-2.5">
            <button onClick={() => setShowOrder(true)}
              className="flex-1 py-3.5 rounded-xl bg-cta-gradient hover:opacity-95 text-white font-black text-sm shadow-lg shadow-purple-500/25">
              🛒 Đặt Hàng ({pickedShip === 'pickup' ? 'Nhận tại nhà hàng 0đ' : 'Giao tận nơi — Báo giá trước'})
            </button>
            {zalo && <a href={zalo} target="_blank" rel="noreferrer" className="px-5 py-3.5 rounded-xl bg-purple-50 text-purple-800 font-extrabold text-sm border-2 border-purple-200">💬 Zalo</a>}
            {tel && <a href={tel} className="px-4 py-3.5 rounded-xl bg-zinc-100 text-zinc-800 font-extrabold text-sm">📞 Gọi</a>}
          </div>
        </div>
      </div>

      {/* Integrated Restaurant / Seller Card */}
      <div className="bg-white rounded-2xl border border-purple-100 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-purple-100 overflow-hidden flex items-center justify-center flex-shrink-0 text-2xl border-2 border-purple-200">
            {shop?.logo ? <img src={shop.logo} alt="" className="w-full h-full object-cover" /> : '🏪'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="font-black text-sm sm:text-base text-zinc-900">{shop?.name || product.shopName || 'Nhà hàng chay'}</p>
              {shop?.verified && <span className="text-[10px] bg-purple-600 text-white font-black px-2 py-0.5 rounded-full">✓ Chính chủ</span>}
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

      <div className="bg-white rounded-2xl border border-purple-100 p-4 sm:p-5 shadow-sm">
        <h2 className="font-black text-base text-purple-950 mb-2">📋 Chi tiết sản phẩm</h2>
        <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-line">{product.description || 'Nhà hàng chưa cập nhật mô tả chi tiết.'}</p>
      </div>

      <ReviewSection targetType="product" targetId={product.id} />

      <div className="sm:hidden fixed bottom-14 inset-x-0 z-30 bg-white border-t border-purple-100 px-3 py-2 flex items-center gap-2 shadow-[0_-4px_12px_rgba(0,0,0,0.08)]">
        {zalo && <a href={zalo} target="_blank" rel="noreferrer" className="px-3.5 py-2.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-xs font-extrabold">💬 Zalo</a>}
        {tel && <a href={tel} className="px-3.5 py-2.5 rounded-xl bg-zinc-100 text-zinc-800 text-xs font-extrabold">📞 Gọi</a>}
        <button onClick={() => setShowOrder(true)} className="flex-1 py-2.5 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">
          🛒 Đặt · {fmtVnd(product.price)}
        </button>
      </div>

      {showOrder && <QuickOrderModal product={product} shop={shop} defaultShipping={pickedShip} onClose={() => setShowOrder(false)} />}
    </div>
  )
}
