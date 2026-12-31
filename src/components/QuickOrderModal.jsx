'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { createOrder } from '@/lib/db'
import { fmtVnd, buildZalo } from '@/lib/constants'

export default function QuickOrderModal({ product, shop, onClose }) {
  const { user, profile } = useAuth()
  const [qty, setQty]           = useState(1)
  const [phone, setPhone]       = useState(profile?.phone || '')
  const [address, setAddress]   = useState('')
  const [note, setNote]         = useState('')
  const [payment, setPayment]   = useState('cod')
  const [saving, setSaving]     = useState(false)
  const [err, setErr]           = useState('')
  const [doneCode, setDoneCode] = useState('')

  const unitPrice   = Number(product.price) || 0
  const shippingFee = Number(product.shippingFee) || 0
  const subtotal    = unitPrice * qty
  const totalVnd    = subtotal + shippingFee
  const isPickup    = product.deliveryMode === 'pickup'
  const zaloUrl     = buildZalo(shop?.zalo || shop?.phone || product.sellerPhone)

  async function handleOrder(e) {
    e.preventDefault()
    if (!user) return setErr('Vui lòng đăng nhập để đặt hàng')
    if (!phone.trim()) return setErr('Vui lòng nhập số điện thoại')
    if (!isPickup && !address.trim()) return setErr('Vui lòng nhập địa chỉ giao hàng')

    setSaving(true); setErr('')
    try {
      const res = await createOrder({
        buyerId: user.uid,
        buyerName: profile?.displayName || user.displayName || 'Khách hàng',
        buyerPhone: phone.trim(),
        buyerAddress: isPickup ? 'Nhận tại cửa hàng' : address.trim(),
        buyerNote: note.trim(),
        sellerId: product.sellerId,
        sellerName: shop?.name || product.sellerName || 'Người bán',
        sellerPhone: shop?.phone || product.sellerPhone || '',
        items: [{
          productId: product.id,
          name: product.name,
          price: unitPrice,
          qty,
          unit: product.unit || '',
          image: product.images?.[0] || '',
        }],
        shippingFee,
        paymentMethod: payment,
        bankInfo: payment === 'transfer' ? {
          bank: shop?.bankName || '',
          account: shop?.bankAccount || '',
          owner: shop?.bankOwner || shop?.name || '',
        } : null,
      })
      setDoneCode(res.orderCode)
    } catch (ex) {
      setErr(ex.message || 'Lỗi tạo đơn hàng')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-black text-lg text-gray-900">🛒 Đặt hàng nhanh</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 text-gray-600 font-bold">✕</button>
        </div>

        {doneCode ? (
          <div className="text-center py-4 space-y-3">
            <div className="text-5xl">🎉</div>
            <h4 className="font-black text-lg text-green-700">Đặt hàng thành công!</h4>
            <p className="text-sm text-gray-600">
              Mã đơn: <strong className="text-gray-900 font-mono">{doneCode}</strong>
            </p>
            {payment === 'transfer' && shop?.bankAccount && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-left text-xs space-y-1">
                <p className="font-bold text-amber-800">🏦 Thông tin chuyển khoản cho shop:</p>
                <p>Ngân hàng: <strong>{shop.bankName}</strong></p>
                <p>Số TK: <strong className="text-sm">{shop.bankAccount}</strong></p>
                <p>Chủ TK: <strong>{shop.bankOwner || shop.name}</strong></p>
                <p>Nội dung: <strong>{doneCode}</strong></p>
              </div>
            )}
            <div className="flex flex-col gap-2 pt-2">
              {zaloUrl && (
                <a href={zaloUrl} target="_blank" rel="noreferrer"
                  className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm">
                  💬 Nhắn Zalo cho shop để xác nhận nhanh
                </a>
              )}
              <Link href="/don-hang" onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-green-600 text-white font-bold text-sm">
                📦 Xem đơn hàng của tôi
              </Link>
              <button onClick={onClose} className="w-full py-2.5 rounded-xl bg-gray-100 text-gray-700 font-bold text-sm">
                Đóng
              </button>
            </div>
          </div>
        ) : !user ? (
          <div className="text-center py-6 space-y-3">
            <p className="text-sm text-gray-600">Bạn cần đăng nhập để đặt hàng trên sàn.</p>
            <Link href="/dang-nhap" onClick={onClose}
              className="inline-block bg-green-600 text-white font-extrabold px-6 py-2.5 rounded-full text-sm">
              Đăng nhập ngay
            </Link>
          </div>
        ) : (
          <form onSubmit={handleOrder} className="space-y-3.5">
            {/* Sản phẩm + Số lượng */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-green-50 border border-green-100">
              {product.images?.[0] ? (
                <img src={product.images[0]} alt="" className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center text-2xl">🌿</div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-gray-900 line-clamp-1">{product.name}</p>
                <p className="text-sm font-black text-green-700">{fmtVnd(unitPrice)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setQty(q => Math.max(1, q - 1))}
                  className="w-7 h-7 rounded-lg bg-white border border-green-300 font-black text-green-700">−</button>
                <span className="font-black text-sm w-5 text-center">{qty}</span>
                <button type="button" onClick={() => setQty(q => q + 1)}
                  className="w-7 h-7 rounded-lg bg-green-600 text-white font-black">+</button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Số điện thoại nhận hàng *</label>
              <input value={phone} onChange={e => setPhone(e.target.value)} required inputMode="tel" placeholder="0901234567"
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-green-500" />
            </div>

            {!isPickup && (
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">Địa chỉ giao hàng *</label>
                <input value={address} onChange={e => setAddress(e.target.value)} required placeholder="Số nhà, đường, phường, quận, tỉnh/thành"
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-green-500" />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Ghi chú cho shop</label>
              <input value={note} onChange={e => setNote(e.target.value)} placeholder="Giao giờ hành chính, ít cay..."
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-green-500" />
            </div>

            {/* Thanh toán */}
            <div className="grid grid-cols-2 gap-2">
              {[
                ['cod', '💵 Tiền mặt (COD)'],
                ['transfer', '🏦 Chuyển khoản'],
              ].map(([k, l]) => (
                <button key={k} type="button" onClick={() => setPayment(k)}
                  className={`py-2.5 px-3 rounded-xl border-2 text-xs font-bold transition-colors ${payment === k ? 'border-green-600 bg-green-50 text-green-800' : 'border-gray-200 text-gray-600'}`}>
                  {l}
                </button>
              ))}
            </div>

            {payment === 'transfer' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                {shop?.bankAccount ? (
                  <>
                    <p><strong>{shop.bankName}</strong> · <span className="font-mono font-bold">{shop.bankAccount}</span></p>
                    <p>Chủ TK: <strong>{shop.bankOwner || shop.name}</strong></p>
                  </>
                ) : (
                  <p>Shop chưa nhập số TK — bạn đặt đơn xong nhắn Zalo shop để lấy thông tin chuyển khoản.</p>
                )}
              </div>
            )}

            {/* Tóm tắt */}
            <div className="border-t border-gray-100 pt-3 text-sm space-y-1">
              <div className="flex justify-between text-gray-500 text-xs">
                <span>Tiền hàng ({qty} {product.unit || 'sp'})</span>
                <span>{fmtVnd(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-500 text-xs">
                <span>Phí ship</span>
                <span>{shippingFee > 0 ? fmtVnd(shippingFee) : 'Miễn phí / Thoả thuận'}</span>
              </div>
              <div className="flex justify-between font-black text-base pt-1">
                <span>Tổng cộng</span>
                <span className="text-green-700">{fmtVnd(totalVnd)}</span>
              </div>
            </div>

            {err && <p className="text-xs text-red-600 font-bold">❌ {err}</p>}

            <button type="submit" disabled={saving}
              className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white font-black text-sm transition-colors">
              {saving ? '⏳ Đang gửi đơn...' : `Xác nhận đặt hàng · ${fmtVnd(totalVnd)}`}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
