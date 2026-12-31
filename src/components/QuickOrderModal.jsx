'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { createOrder } from '@/lib/db'
import { SHIPPING_METHODS, PAYMENT_METHODS, PLATFORM_DISCLAIMER, MIN_PRODUCT_PRICE, fmtVnd, buildZalo, buildMapsDir, getSaleInfo, getStockInfo } from '@/lib/constants'
import { EMPTY_ADDRESS, enrichAddress, isAddressComplete, validateAddressError } from '@/lib/vn-address'
import AddressSelector from '@/components/AddressSelector'

export default function QuickOrderModal({ product, shop, defaultShipping, onClose }) {
  const { user, profile, updateMyProfile } = useAuth()
  const rawMethods = Array.isArray(product.shippingMethods) && product.shippingMethods.length
    ? product.shippingMethods
    : ['pickup', 'delivery']
  const supported = [...new Set(rawMethods.map(m => (m === 'express' || m === 'standard') ? 'delivery' : m))]

  const [shipping, setShipping]   = useState(defaultShipping && supported.includes(defaultShipping) ? defaultShipping : supported[0])
  const [qty, setQty]             = useState(1)
  const [recipient, setRecipient] = useState('')
  const [phone, setPhone]         = useState('')
  const [useSavedId, setSavedId]  = useState('') // '' = nhập mới bằng AddressSelector, hoặc id trong savedAddresses
  const [addrObj, setAddrObj]     = useState(EMPTY_ADDRESS)
  const [saveDefault, setSaveDef] = useState(true)
  const [note, setNote]           = useState('')
  const [payment, setPayment]     = useState('cash')
  const [saving, setSaving]       = useState(false)
  const [err, setErr]             = useState('')
  const [doneCode, setDoneCode]   = useState('')

  const savedList = Array.isArray(profile?.savedAddresses) && profile.savedAddresses.length > 0
    ? profile.savedAddresses
    : (profile?.defaultAddressObj && isAddressComplete(profile.defaultAddressObj)
        ? [{
            id: 'default',
            label: 'Mặc định',
            recipientName: profile.displayName || '',
            phone: profile.phone || '',
            addressDetail: profile.defaultAddressObj,
            fullAddress: profile.defaultAddressObj.fullAddress,
            isDefault: true,
          }]
        : [])

  useEffect(() => {
    if (!profile) return
    setRecipient(prev => prev || profile.displayName || user?.displayName || '')
    setPhone(prev => prev || profile.phone || profile.zalo || '')
    if (savedList.length > 0 && !useSavedId) {
      const def = savedList.find(a => a.isDefault) || savedList[0]
      setSavedId(def.id)
      if (def.recipientName) setRecipient(def.recipientName)
      if (def.phone) setPhone(def.phone)
    }
  }, [profile])

  const { finalPrice: unitPrice, strikePrice, isOnSale, isFreeGift } = getSaleInfo(product)
  const stockInfo    = getStockInfo(product)
  const maxQty       = stockInfo.tracked ? Math.max(0, stockInfo.count) : 999
  const subtotal     = unitPrice * qty
  const isPickup     = shipping === 'pickup'
  const zaloUrl      = buildZalo(shop?.zalo || shop?.phone || product.shopPhone)
  const invalidPrice = unitPrice < 0 || (unitPrice > 0 && unitPrice < MIN_PRODUCT_PRICE)

  const selectedSaved = savedList.find(a => a.id === useSavedId) || null

  async function handleOrder(e) {
    e.preventDefault()
    if (!user) return setErr('Vui lòng đăng nhập để đặt hàng')
    if (invalidPrice) return setErr('Sản phẩm này chưa có giá hợp lệ nên chưa thể đặt hàng.')
    if (stockInfo.isOutOfStock) return setErr('Sản phẩm này hiện đã hết hàng.')
    if (stockInfo.tracked && qty > stockInfo.count) return setErr(`Chỉ còn ${stockInfo.count} sản phẩm trong kho.`)

    let finalPhone   = phone.trim()
    let finalName    = recipient.trim() || profile?.displayName || user.displayName || 'Khách hàng'
    let finalAddrStr = ''
    let finalAddrObj = null

    if (isPickup) {
      if (!finalPhone) return setErr('Vui lòng nhập số điện thoại liên hệ')
      finalAddrStr = `Nhận tại nhà hàng: ${shop?.address || product.shopName}`
    } else if (selectedSaved) {
      finalPhone   = selectedSaved.phone || finalPhone
      finalName    = selectedSaved.recipientName || finalName
      finalAddrObj = enrichAddress(selectedSaved.addressDetail)
      finalAddrStr = finalAddrObj.fullAddress || selectedSaved.fullAddress
      if (!finalPhone) return setErr('Địa chỉ đã lưu thiếu SĐT — vui lòng nhập SĐT liên hệ')
    } else {
      if (!finalPhone) return setErr('Vui lòng nhập số điện thoại nhận hàng')
      const addrErr = validateAddressError(addrObj)
      if (addrErr) return setErr(addrErr)
      finalAddrObj = enrichAddress(addrObj)
      finalAddrStr = finalAddrObj.fullAddress
    }

    setSaving(true); setErr('')
    try {
      // Nếu khách nhập địa chỉ mới & chọn lưu vào Sổ địa chỉ -> lưu tự động như Shopee
      if (!isPickup && !selectedSaved && saveDefault && finalAddrObj) {
        const newEntry = {
          id: 'addr_' + Date.now(),
          label: savedList.length === 0 ? 'Nhà riêng' : 'Địa chỉ mới',
          recipientName: finalName,
          phone: finalPhone,
          addressDetail: finalAddrObj,
          fullAddress: finalAddrStr,
          isDefault: true,
        }
        const updatedList = [newEntry, ...savedList.map(a => ({ ...a, isDefault: false }))].slice(0, 6)
        await updateMyProfile({
          phone: profile?.phone || finalPhone,
          defaultAddress: finalAddrStr,
          defaultAddressObj: finalAddrObj,
          savedAddresses: updatedList,
        }).catch(() => {})
      }

      const res = await createOrder({
        buyerId: user.uid,
        buyerName: finalName,
        buyerPhone: finalPhone,
        buyerAddress: finalAddrStr,
        buyerAddressDetail: finalAddrObj,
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
      <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92dvh] overflow-y-auto p-4 sm:p-5 pb-safe">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-black text-lg text-pink-950">{isFreeGift ? '🎁 Nhận Quà Tặng Tri Ân (0đ)' : '🛒 Đặt Hàng Trực Tiếp'}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-pink-50 text-pink-700 font-bold">✕</button>
        </div>

        {doneCode ? (
          <div className="text-center py-4 space-y-3">
            <div className="text-5xl">🎉</div>
            <h4 className="font-black text-lg text-pink-700">Đã gửi đơn hàng thành công!</h4>
            <p className="text-sm text-zinc-600">Mã đơn: <strong className="text-zinc-900 font-mono">{doneCode}</strong></p>
            {isPickup ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 text-left">
                🏪 <strong>Nhận tại nhà hàng (Miễn phí):</strong> Nhà hàng sẽ xác nhận &amp; chuẩn bị đơn cho bạn ghé lấy.
              </div>
            ) : (
              <div className="bg-pink-50 border border-pink-200 rounded-xl p-3 text-xs text-pink-950 text-left space-y-1">
                <p className="font-extrabold">🚚 Giao tận nơi — Bước tiếp theo:</p>
                <p>1. Nhà hàng nhận địa chỉ chuẩn &amp; <strong>gọi báo giá phí ship</strong> vào mục <strong>Đơn mua</strong>.</p>
                <p>2. Bạn bấm <strong>Đồng ý phí ship</strong> → Nhà hàng chuẩn bị &amp; giao hàng → Hoàn thành.</p>
              </div>
            )}
            {payment === 'transfer' && shop?.bankAccount && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-left text-xs space-y-1">
                <p className="font-bold text-amber-800">🏦 Chuyển khoản cho nhà hàng (tự thoả thuận):</p>
                <p>Ngân hàng: <strong>{shop.bankName}</strong> · TK: <strong className="font-mono text-sm">{shop.bankAccount}</strong></p>
                <p>Chủ TK: <strong>{shop.bankOwner || shop.name}</strong> · Nội dung: <strong>{doneCode}</strong></p>
              </div>
            )}
            <div className="flex flex-col gap-2 pt-2">
              <Link href="/dashboard?tab=buying" onClick={onClose} className="w-full py-2.5 rounded-xl bg-cta-gradient text-white font-black text-sm">
                📦 Quản lý đơn mua &amp; Xác nhận phí ship
              </Link>
              {zaloUrl && <a href={zaloUrl} target="_blank" rel="noreferrer" className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm">💬 Nhắn Zalo nhà hàng</a>}
              <button onClick={onClose} className="w-full py-2.5 rounded-xl bg-zinc-100 text-zinc-700 font-bold text-sm">Đóng</button>
            </div>
          </div>
        ) : !user ? (
          <div className="text-center py-6 space-y-3">
            <p className="text-sm text-zinc-600">Đăng nhập trong 5 giây để đặt hàng &amp; lưu Sổ địa chỉ như Shopee.</p>
            <div className="flex gap-2 justify-center">
              <Link href={`/dang-nhap?redirect=${encodeURIComponent(`/san-pham/${product.id}`)}`} onClick={onClose} className="bg-cta-gradient text-white font-black px-5 py-2.5 rounded-full text-sm">Đăng nhập</Link>
              <Link href={`/dang-ky?redirect=${encodeURIComponent(`/san-pham/${product.id}`)}`} onClick={onClose} className="bg-pink-50 text-pink-800 border border-pink-200 font-extrabold px-5 py-2.5 rounded-full text-sm">Đăng ký mới</Link>
            </div>
          </div>
        ) : stockInfo.isOutOfStock ? (
          <div className="text-center py-6 space-y-3">
            <p className="text-4xl">⛔</p>
            <p className="text-sm font-black text-rose-600">Sản phẩm này hiện đã tạm hết hàng.</p>
            {zaloUrl && <a href={zaloUrl} target="_blank" rel="noreferrer" className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs">💬 Nhắn Zalo hỏi nhà hàng</a>}
          </div>
        ) : invalidPrice ? (
          <div className="text-center py-6 space-y-3">
            <p className="text-3xl">⚠️</p>
            <p className="text-sm font-bold text-rose-600">Sản phẩm này chưa có giá bán niêm yết hợp lệ.</p>
          </div>
        ) : (
          <form onSubmit={handleOrder} className="space-y-3.5">
            {/* Product summary */}
            <div className={`flex items-center gap-3 p-3 rounded-2xl border ${isFreeGift ? 'bg-amber-50 border-amber-300' : 'bg-pink-50 border-pink-100'}`}>
              {product.images?.[0]
                ? <img src={product.images[0]} alt="" className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
                : <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center text-2xl">🪷</div>
              }
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-zinc-900 line-clamp-1">{product.name}</p>
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <p className={`text-sm font-black ${isFreeGift ? 'text-amber-700' : 'text-rose-600'}`}>
                    {isFreeGift ? '🎁 0đ · Quà tặng tri ân' : fmtVnd(unitPrice)}
                  </p>
                  {isOnSale && <span className="text-[11px] text-zinc-400 line-through">{fmtVnd(strikePrice)}</span>}
                </div>
                {stockInfo.tracked && (
                  <p className="text-[10px] font-bold text-emerald-700 mt-0.5">📦 Kho còn {stockInfo.count} {product.unit || 'sp'}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setQty(q => Math.max(1, q - 1))} className="w-7 h-7 rounded-lg bg-white border border-pink-300 font-black text-pink-700">−</button>
                <span className="font-black text-sm w-5 text-center">{qty}</span>
                <button type="button" onClick={() => setQty(q => Math.min(maxQty, q + 1))} disabled={qty >= maxQty}
                  className="w-7 h-7 rounded-lg bg-pink-600 disabled:opacity-40 text-white font-black">+</button>
              </div>
            </div>

            {/* 1. Hình thức nhận hàng */}
            <div>
              <label className="block text-xs font-extrabold text-pink-900 uppercase mb-1.5">1. Hình thức nhận hàng *</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SHIPPING_METHODS.filter(m => supported.includes(m.value)).map(m => {
                  const active = shipping === m.value
                  return (
                    <button key={m.value} type="button" onClick={() => setShipping(m.value)}
                      className={`text-left p-2.5 rounded-xl border-2 transition-all ${active ? 'border-pink-600 bg-pink-50' : 'border-zinc-200 hover:border-pink-200'}`}>
                      <p className={`text-xs font-extrabold ${active ? 'text-pink-900' : 'text-zinc-800'}`}>{m.icon} {m.label}</p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">{m.desc}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            {isPickup ? (
              <div className="space-y-2.5">
                {shop?.address && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs flex items-center justify-between gap-2">
                    <span>📍 Nhận tại: <strong>{shop.address}</strong></span>
                    <a href={buildMapsDir(shop)} target="_blank" rel="noreferrer" className="text-pink-700 font-extrabold underline flex-shrink-0">Chỉ đường</a>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-500 mb-1">Tên người nhận *</label>
                    <input value={recipient} onChange={e => setRecipient(e.target.value)} required placeholder="Họ và tên"
                      className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm focus:outline-none focus:border-pink-600" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-500 mb-1">SĐT liên hệ *</label>
                    <input value={phone} onChange={e => setPhone(e.target.value)} required inputMode="tel" placeholder="0901234567"
                      className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm focus:outline-none focus:border-pink-600" />
                  </div>
                </div>
              </div>
            ) : (
              /* ── GIAO TẬN NƠI: CHỌN ĐỊA CHỈ ĐÃ LƯU HOẶC CHỌN TỪ DANH SÁCH NHƯ SHOPEE ── */
              <div className="space-y-2.5">
                {savedList.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-extrabold text-pink-900 uppercase">📍 Địa chỉ giao hàng đã lưu</label>
                      <button type="button" onClick={() => setSavedId(useSavedId ? '' : savedList[0].id)}
                        className="text-xs font-extrabold text-pink-700 hover:underline">
                        {useSavedId ? '+ Giao địa chỉ mới' : '← Dùng địa chỉ đã lưu'}
                      </button>
                    </div>
                    {useSavedId && savedList.map(a => (
                      <label key={a.id}
                        className={`block p-3 rounded-xl border-2 cursor-pointer text-xs transition-all ${useSavedId === a.id ? 'border-pink-600 bg-pink-50' : 'border-zinc-200'}`}>
                        <div className="flex items-start gap-2">
                          <input type="radio" name="savedAddr" checked={useSavedId === a.id} onChange={() => setSavedId(a.id)} className="mt-0.5 accent-pink-600" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <strong className="text-zinc-900">{a.recipientName || profile?.displayName}</strong>
                              <span className="text-zinc-500">· {a.phone || phone}</span>
                              {a.isDefault && <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-pink-600 text-white">Mặc định</span>}
                            </div>
                            <p className="text-zinc-700 mt-0.5">{a.fullAddress}</p>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                {!useSavedId && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-zinc-500 mb-1">Tên người nhận *</label>
                        <input value={recipient} onChange={e => setRecipient(e.target.value)} required placeholder="Họ và tên"
                          className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm focus:outline-none focus:border-pink-600" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-zinc-500 mb-1">SĐT người nhận *</label>
                        <input value={phone} onChange={e => setPhone(e.target.value)} required inputMode="tel" placeholder="0901234567"
                          className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm focus:outline-none focus:border-pink-600" />
                      </div>
                    </div>

                    <AddressSelector
                      value={addrObj}
                      onChange={setAddrObj}
                      label="Chọn địa chỉ giao tận nơi"
                      required={true}
                    />

                    <label className="flex items-center gap-2 text-xs font-bold text-pink-900 cursor-pointer">
                      <input type="checkbox" checked={saveDefault} onChange={e => setSaveDef(e.target.checked)} className="accent-pink-600" />
                      💾 Lưu địa chỉ này vào Sổ địa chỉ mặc định (lần sau đặt 1 chạm)
                    </label>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-zinc-500 mb-1">Ghi chú cho nhà hàng</label>
              <input value={note} onChange={e => setNote(e.target.value)} placeholder="Không hành tỏi, ít cay, giao giờ trưa..."
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm focus:outline-none focus:border-pink-600" />
            </div>

            {/* 2. Thanh toán */}
            <div>
              <label className="block text-xs font-extrabold text-pink-900 uppercase mb-1.5">2. Thanh toán (Tự thoả thuận)</label>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_METHODS.map(pm => (
                  <button key={pm.value} type="button" onClick={() => setPayment(pm.value)}
                    className={`py-2.5 px-3 rounded-xl border-2 text-xs font-extrabold ${payment === pm.value ? 'border-pink-600 bg-pink-50 text-pink-900' : 'border-zinc-200 text-zinc-600'}`}>
                    {pm.icon} {pm.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-pink-100 pt-3 text-sm space-y-1">
              <div className="flex justify-between text-zinc-500 text-xs">
                <span>Tiền hàng ({qty} {product.unit || 'sp'})</span>
                <span className="font-bold text-zinc-800">{fmtVnd(subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-500 text-xs">
                <span>Phí giao hàng</span>
                <span className="font-bold text-pink-700">{isPickup ? '0đ (Miễn phí)' : 'Nhà hàng báo giá trước khi giao'}</span>
              </div>
              <div className="flex justify-between font-black text-base pt-1">
                <span>Tạm tính</span>
                <span className="text-rose-600">{fmtVnd(subtotal)}</span>
              </div>
            </div>

            <p className="text-[11px] text-zinc-400 bg-zinc-50 rounded-xl p-2.5 leading-relaxed">⚖️ {PLATFORM_DISCLAIMER.short}</p>
            {err && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl font-bold">❌ {err}</p>}

            <button type="submit" disabled={saving}
              className="w-full py-3 rounded-xl bg-cta-gradient hover:opacity-95 disabled:opacity-40 text-white font-black text-sm shadow-md">
              {saving ? '⏳ Đang gửi đơn...' : (isFreeGift ? (isPickup ? '🎁 Xác nhận nhận quà tại quán (0đ)' : '🎁 Gửi đơn nhận quà (báo phí ship)') : (isPickup ? `Đặt nhận tại nhà hàng · ${fmtVnd(subtotal)}` : `Gửi đơn để nhà hàng báo giá ship`))}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
