'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getProduct, getShopByUid } from '@/lib/db'
import { PRODUCT_CAT_MAP, DELIVERY_MODES, fmtVnd, buildZalo, buildTel } from '@/lib/constants'
import ReviewSection from '@/components/ReviewSection'
import QuickOrderModal from '@/components/QuickOrderModal'

export default function ProductDetailPage({ params }) {
  const { id } = params
  const [product, setProduct]     = useState(null)
  const [shop, setShop]           = useState(null)
  const [loading, setLoading]     = useState(true)
  const [imgIdx, setImgIdx]       = useState(0)
  const [showOrder, setShowOrder] = useState(false)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const p = await getProduct(id)
      setProduct(p)
      if (p?.sellerId) {
        const s = await getShopByUid(p.sellerId).catch(() => null)
        setShop(s)
      }
      setLoading(false)
    }
    load()
  }, [id])

  if (loading) return <div className="max-w-4xl mx-auto p-6 text-center text-gray-400">⏳ Đang tải sản phẩm...</div>
  if (!product) return (
    <div className="max-w-md mx-auto p-10 text-center">
      <p className="text-4xl mb-2">🌿</p>
      <p className="font-bold text-gray-700 mb-3">Không tìm thấy sản phẩm</p>
      <Link href="/san-pham" className="text-green-700 font-bold underline">← Quay lại Chợ chay</Link>
    </div>
  )

  const imgs = product.images || []
  const zalo = buildZalo(shop?.zalo || shop?.phone || product.sellerPhone)
  const tel  = buildTel(shop?.phone || product.sellerPhone)
  const delivLabel = DELIVERY_MODES.find(d => d.value === product.deliveryMode)?.label || '🤝 Tại chỗ & Giao hàng'

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div className="text-xs text-gray-400 flex items-center gap-1.5">
        <Link href="/" className="hover:text-green-700">Trang chủ</Link>
        <span>/</span>
        <Link href="/san-pham" className="hover:text-green-700">Sản phẩm chay</Link>
        <span>/</span>
        <span className="text-gray-600 truncate">{product.name}</span>
      </div>

      <div className="bg-white rounded-2xl border border-green-100 overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Gallery */}
        <div className="p-3 sm:p-4 bg-green-50/40">
          <div className="aspect-square rounded-2xl overflow-hidden bg-white border border-green-100 flex items-center justify-center">
            {imgs[imgIdx] ? (
              <img src={imgs[imgIdx]} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-6xl">🌿</span>
            )}
          </div>
          {imgs.length > 1 && (
            <div className="flex gap-2 mt-2.5 overflow-x-auto">
              {imgs.map((u, i) => (
                <button key={i} onClick={() => setImgIdx(i)}
                  className={`w-14 h-14 rounded-xl overflow-hidden border-2 flex-shrink-0 ${i === imgIdx ? 'border-green-600' : 'border-transparent'}`}>
                  <img src={u} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="p-4 sm:p-5 flex flex-col">
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-green-50 text-green-700">
              {PRODUCT_CAT_MAP[product.category] || '📦 Khác'}
            </span>
            {product.isVegan !== false && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">🌱 Thuần chay</span>
            )}
          </div>

          <h1 className="text-xl font-black text-gray-900 leading-snug mb-2">{product.name}</h1>

          <div className="flex items-baseline gap-2.5 mb-2">
            <span className="text-2xl sm:text-3xl font-black text-green-700">{fmtVnd(product.price)}</span>
            {product.unit && product.price > 0 && <span className="text-sm text-gray-400">/ {product.unit}</span>}
            {product.originalPrice > product.price && (
              <span className="text-sm text-gray-400 line-through">{fmtVnd(product.originalPrice)}</span>
            )}
          </div>

          {product.reviewCount > 0 && (
            <p className="text-xs text-amber-600 font-bold mb-3">★ {product.rating} ({product.reviewCount} đánh giá)</p>
          )}

          <div className="bg-gray-50 rounded-xl p-3 text-xs space-y-1.5 mb-4">
            <div className="flex justify-between"><span className="text-gray-500">Giao nhận</span><span className="font-bold">{delivLabel}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Phí ship</span><span className="font-bold text-green-700">{product.shippingFee > 0 ? fmtVnd(product.shippingFee) : 'Miễn phí / Thoả thuận'}</span></div>
            {product.province && product.province !== 'Chưa phân loại' && (
              <div className="flex justify-between"><span className="text-gray-500">Khu vực</span><span className="font-bold">📍 {product.province}</span></div>
            )}
          </div>

          {/* Shop Info */}
          <div className="border border-green-100 rounded-xl p-3 mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-green-100 overflow-hidden flex items-center justify-center flex-shrink-0 font-black text-green-700">
                {shop?.logo ? <img src={shop.logo} alt="" className="w-full h-full object-cover" /> : '🏪'}
              </div>
              <div className="min-w-0">
                <p className="font-extrabold text-sm text-gray-900 truncate">
                  {shop?.name || product.sellerName || 'Người bán chay'}
                  {shop?.verified && <span className="ml-1 text-green-600 text-xs">✓</span>}
                </p>
                <p className="text-xs text-gray-400 truncate">{shop?.province || product.province || 'Giao hàng toàn quốc'}</p>
              </div>
            </div>
            {(shop?.slug || product.sellerSlug) && (
              <Link href={`/shop/${shop?.slug || product.sellerSlug}`}
                className="flex-shrink-0 text-xs font-extrabold text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full hover:bg-green-100">
                Xem shop →
              </Link>
            )}
          </div>

          {/* Actions */}
          <div className="mt-auto space-y-2">
            <button onClick={() => setShowOrder(true)}
              className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-black text-sm shadow-sm transition-colors">
              🛒 Đặt hàng ngay
            </button>
            <div className="grid grid-cols-2 gap-2">
              {zalo && (
                <a href={zalo} target="_blank" rel="noreferrer"
                  className="text-center py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-extrabold text-xs border border-blue-200">
                  💬 Nhắn Zalo shop
                </a>
              )}
              {tel && (
                <a href={tel}
                  className="text-center py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-extrabold text-xs">
                  📞 Gọi điện
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="bg-white rounded-2xl border border-green-100 p-4 sm:p-5">
        <h2 className="font-black text-base text-gray-900 mb-2">📋 Mô tả sản phẩm</h2>
        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
          {product.description || 'Người bán chưa cập nhật mô tả chi tiết.'}
        </p>
      </div>

      {/* Reviews */}
      <ReviewSection targetType="product" targetId={product.id} withRating={true} />

      {showOrder && <QuickOrderModal product={product} shop={shop} onClose={() => setShowOrder(false)} />}
    </div>
  )
}
