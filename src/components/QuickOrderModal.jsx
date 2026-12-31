'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { createOrder } from '@/lib/db'
import { SHIPPING_METHODS, PAYMENT_METHODS, PLATFORM_DISCLAIMER, MIN_PRODUCT_PRICE, fmtVnd, buildZalo, buildMapsDir, getSaleInfo } from '@/lib/constants'

export default function QuickOrderModal({ product, shop, defaultShipping, onClose }) {
  const { user, profile } = useAuth()
  const rawMethods = Array.isArray(product.shippingMethods) && product.shippingMethods.length
    ? product.shippingMethods
    : ['pickup', 'delivery']
  const supported = [...new Set(rawMethods.map(m => (m === 'express' || m === 'standard') ? 'delivery' : m))]

  const [shipping, setShipping] = useState(
    defaultShipping && supported.includes(defaultShipping) ? defaultShipping : supported[0]
  )
  const [qty, setQty]           = useState(1)
  const [phone, setPhone]       = useState('')
  const [address, setAddress]   = useState('')
  const [note, setNote]         = useState('')
  const [payment, setPayment]   = useState('cash')
  const [saving, setSaving]     = useState(false)
  const [err, setErr]           = useState('')
  const [doneCode, setDoneCode] = useState('')

  useEffect(() => {
    if (!profile) return
    setPhone(prev => prev || profile.phone || profile.zalo || '')
    setAddress(prev => prev || profile.defaultAddress || '')
  }, [profile])

  const { finalPrice: unitPrice, strikePrice, isOnSale } = getSaleInfo(product)
  const subtotal  = unitPrice * qty
  const isPickup  = shipping === 'pickup'
  const zaloUrl   = buildZalo(shop?.zalo || shop?.phone || product.shopPhone)
  const invalidPrice = unitPrice < MIN_PRODUCT_PRICE

  async function handleOrder(e) {
    e.preventDefault()
    if (!user) return setErr('Vui lòng đăng nhập để đặt hàng')
    if (invalidPrice) return setErr('Sản phẩm này chưa có giá hợp lệ nên chưa thể đặt hàng.')
    if (!phone.trim()) return setErr('Vui lòng nhập số điện thoại để nhà hàng liên hệ')
    if (!isPickup && !address.trim()) return setErr('Vui lòng nhập địa chỉ giao tận nơi')

    setSaving(true); setErr('')
    try {
      const res = await createOrder({
        buyerId: user.uid,
        buyerName: profile?.displayName || user.displayName || 'Khách hàng',
        buyerPhone: phone.trim(),
        buyerAddress: isPickup ? `Nhận tại nhà hàng: ${shop?.address || product.shopName}` : address.trim(),
        buyerNote: note.trim(),
        sellerId: product.sellerId,
        shopId: shop?.id || product.shopId || product.sellerId,
        shopName: shop?.name || product.shopName || 'Nhà hàng chay',
        shopPhone: shop?.phone || product.shopPhone || '',
        items: [{
          productId: product.id, name: product.name, price: unitPrice,
          qty, unit: product.unit || '', image: product.images?.[0] || '',
        }],
        shippingMethod: shipping,
        paymentMethod: payment,
        bankInfo: payment === 'transfer' ? {
          bank: shop?.bankName || '', account: shop?.bankAccount || '', owner: shop?.bankOwner || shop?.name || '',
        } : null,
      })
      setDoneCode(res.orderCode)
    } catch (ex) { setErr(ex.message || 'Lỗi tạo đơn hàng') }
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-black text-lg text-purple-950">🛒 Đặt Hàng Trực Tiếp</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-purple-50 text-purple-700 font-bold">✕</button>
        </div>

        {doneCode ? (
          <div className="text-center py-4 space-y-3">
            <div className="text-5xl">🎉</div>
            <h4 className="font-black text-lg text-purple-700">Đã gửi đơn hàng thành công!</h4>
            <p className="text-sm text-zinc-600">
              Mã đơn: <strong className="text-zinc-900 font-mono">{doneCode}</strong>
            </p>
            {isPickup ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 text-left">
                🏪 <strong>Nhận tại nhà hàng (Miễn phí):</strong> Nhà hàng sẽ xác nhận &amp; chuẩn bị đơn cho bạn ghé lấy.
              </div>
            ) : (
              <div className="bg-fuchsia-50 border border-fuchsia-200 rounded-xl p-3 text-xs text-fuchsia-950 text-left space-y-1">
                <p className="font-extrabold">🚚 Giao tận nơi — Bước tiếp theo:</p>
                <p>1. Nhà hàng sẽ <strong>gọi điện &amp; gửi báo giá phí giao hàng</strong> vào mục <strong>Đơn mua của tôi</strong>.</p>
                <p>2. Bạn bấm <strong>Đồng ý phí ship</strong> → Nhà hàng chuẩn bị &amp; giao hàng → Hoàn thành.</p>
              </div>
            )}
            {payment === 'transfer' && shop?.bankAccount && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-left text-xs space-y-1">
                <p className="font-bold text-amber-800">🏦 Thông tin chuyển khoản của nhà hàng (tự thoả thuận):</p>
                <p>Ngân hàng: <strong>{shop.bankName}</strong> · TK: <strong className="font-mono text-sm">{shop.bankAccount}</strong></p>
                <p>Chủ TK: <strong>{shop.bankOwner || shop.name}</strong> · Nội dung: <strong>{doneCode}</strong></p>
              </div>
            )}
            <div className="flex flex-col gap-2 pt-2">
              <Link href="/dashboard?tab=buying" onClick={onClose} className="w-full py-2.5 rounded-xl bg-cta-gradient text-white font-black text-sm">
                📦 Quản lý đơn mua &amp; Xác nhận phí ship
              </Link>
              {zaloUrl && (
                <a href={zaloUrl} target="_blank" rel="noreferrer" className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm">
                  💬 Nhắn Zalo nhà hàng ngay
                </a>
              )}
              <button onClick={onClose} className="w-full py-2.5 rounded-xl bg-zinc-100 text-zinc-700 font-bold text-sm">Đóng</button>
            </div>
          </div>
        ) : !user ? (
          <div className="text-center py-6 space-y-3">
            <p className="text-sm text-zinc-600">Đăng nhập trong 5 giây để đặt hàng &amp; theo dõi lịch sử mua sắm.</p>
            <div className="flex gap-2 justify-center">
              <Link href={`/dang-nhap?redirect=${encodeURIComponent(`/san-pham/${product.id}`)}`} onClick={onClose}
                className="bg-cta-gradient text-white font-black px-5 py-2.5 rounded-full text-sm">
                Đăng nhập
              </Link>
              <Link href={`/dang-ky?redirect=${encodeURIComponent(`/san-pham/${product.id}`)}`} onClick={onClose}
                className="bg-purple-50 text-purple-800 border border-purple-200 font-extrabold px-5 py-2.5 rounded-full text-sm">
                Đăng ký mới
              </Link>
            </div>
          </div>
        ) : invalidPrice ? (
          <div className="text-center py-6 space-y-3">
            <p className="text-3xl">⚠️</p>
            <p className="text-sm font-bold text-rose-600">Sản phẩm này chưa có giá bán niêm yết hợp lệ.</p>
            {zaloUrl && <a href={zaloUrl} target="_blank" rel="noreferrer" className="inline-block bg-blue-600 text-white font-bold text-xs px-5 py-2.5 rounded-xl">💬 Nhắn Zalo hỏi nhà hàng</a>}
          </div>
        ) : (
          <form onSubmit={handleOrder} className="space-y-3.5">
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-purple-50 border border-purple-100">
              {product.images?.[0]
                ? <img src={product.images[0]} alt="" className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
                : <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center text-2xl">🪷</div>
              }
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-zinc-900 line-clamp-1">{product.name}</p>
                <div className="flex items-baseline gap-1.5">
                  <p className="text-sm font-black text-rose-600">{fmtVnd(unitPrice)}</p>
                  {isOnSale && <span className="text-[11px] text-zinc-400 line-through">{fmtVnd(strikePrice)}</span>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setQty(q => Math.max(1, q - 1))}
                  className="w-7 h-7 rounded-lg bg-white border border-purple-300 font-black text-purple-700">−</button>
                <span className="font-black text-sm w-5 text-center">{qty}</span>
                <button type="button" onClick={() => setQty(q => q + 1)}
                  className="w-7 h-7 rounded-lg bg-purple-600 text-white font-black">+</button>
              </div>
            </div>

            {/* 2 Hình thức giao nhận */}
            <div>
              <label className="block text-xs font-extrabold text-purple-900 uppercase mb-1.5">1. Hình thức nhận hàng *</label>
              <div className="space-y-1.5">
                {SHIPPING_METHODS.filter(m => supported.includes(m.value)).map(m => {
                  const active = shipping === m.value
                  return (
                    <button key={m.value} type="button" onClick={() => setShipping(m.value)}
                      className={`w-full text-left p-3 rounded-xl border-2 transition-all ${
                        active ? 'border-purple-600 bg-purple-50' : 'border-zinc-200 hover:border-purple-200'
                      }`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-extrabold ${active ? 'text-purple-900' : 'text-zinc-800'}`}>
                          {m.icon} {m.label}
                        </span>
                        <span className={`text-[11px] font-black flex-shrink-0 ${m.value === 'pickup' ? 'text-emerald-600' : 'text-purple-700'}`}>
                          {m.value === 'pickup' ? 'Miễn phí' : 'Báo giá trước'}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{m.desc}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            {isPickup && shop?.address && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs flex items-center justify-between gap-2">
                <span>📍 Nhận tại: <strong>{shop.address}</strong></span>
                <a href={buildMapsDir(shop)} target="_blank" rel="noreferrer" className="text-purple-700 font-extrabold underline flex-shrink-0">Chỉ đường</a>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-zinc-500 mb-1">Số điện thoại liên hệ *</label>
              <input value={phone} onChange={e => setPhone(e.target.value)} required inputMode="tel" placeholder="0901234567"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-500" />
            </div>

            {!isPickup && (
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-1">Địa chỉ giao tận nơi *</label>
                <input value={address} onChange={e => setAddress(e.target.value)} required placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-500" />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-zinc-500 mb-1">Ghi chú cho nhà hàng</label>
              <input value={note} onChange={e => setNote(e.target.value)} placeholder="Không hành tỏi, ít cay, giao lúc 12h..."
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-500" />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-purple-900 uppercase mb-1.5">2. Hình thức thanh toán (Tự thoả thuận)</label>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_METHODS.map(pm => (
                  <button key={pm.value} type="button" onClick={() => setPayment(pm.value)}
                    className={`py-2.5 px-3 rounded-xl border-2 text-xs font-extrabold ${
                      payment === pm.value ? 'border-purple-600 bg-purple-50 text-purple-900' : 'border-zinc-200 text-zinc-600'
                    }`}>
                    {pm.icon} {pm.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-purple-100 pt-3 text-sm space-y-1">
              <div className="flex justify-between text-zinc-500 text-xs">
                <span>Tiền hàng ({qty} {product.unit || 'sp'})</span>
                <span className="font-bold text-zinc-800">{fmtVnd(subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-500 text-xs">
                <span>Phí giao hàng</span>
                <span className="font-bold text-purple-700">{isPickup ? '0đ (Miễn phí)' : 'Nhà hàng báo giá trước khi giao'}</span>
              </div>
              <div className="flex justify-between font-black text-base pt-1">
                <span>Tạm tính</span>
                <span className="text-rose-600">{fmtVnd(subtotal)}</span>
              </div>
            </div>

            <p className="text-[11px] text-zinc-400 bg-zinc-50 rounded-xl p-2.5 leading-relaxed">⚖️ {PLATFORM_DISCLAIMER.short}</p>
            {err && <p className="text-xs text-rose-600 font-bold">❌ {err}</p>}

            <button type="submit" disabled={saving}
              className="w-full py-3 rounded-xl bg-cta-gradient hover:opacity-95 disabled:opacity-40 text-white font-black text-sm shadow-md">
              {saving ? '⏳ Đang gửi đơn...' : (isPickup ? `Đặt nhận tại nhà hàng · ${fmtVnd(subtotal)}` : `Gửi đơn để nhà hàng báo giá ship`)}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
