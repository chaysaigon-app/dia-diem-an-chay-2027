'use client'
import { useState } from 'react'
import Link from 'next/link'
import {
  PRODUCT_CATS, SHOP_TYPES, VEGAN_TYPES, MENU_CATS,
  MIN_PRODUCT_PRICE, FREE_PRODUCT_LIMIT, fmtMoney, slugify, buildZalo, buildTel,
} from '@/lib/constants'
import { EMPTY_ADDRESS, enrichAddress, isAddressComplete, validateAddressError } from '@/lib/vn-address'
import { saveShopProfile, createProduct, updateProduct, deleteShopWithProducts } from '@/lib/db'
import ImagePicker from '@/components/ImagePicker'
import AddressSelector from '@/components/AddressSelector'

const inp = 'w-full rounded-xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-pink-600'
const lbl = 'block text-xs font-bold text-zinc-600 uppercase mb-1'

// ── 1. MODAL THÊM / SỬA GIAN HÀNG ────────────────────────────────────────────
export function ShopFormModal({ mode = 'edit', shop, ownerId, isAdmin = false, onSaved, onClose }) {
  const isNew = mode === 'create'
  const [form, setForm] = useState({
    name:        isNew ? '' : (shop?.name || ''),
    slug:        isNew ? '' : (shop?.slug || ''),
    type:        isNew ? 'restaurant' : (shop?.type || 'restaurant'),
    veganType:   isNew ? 'thuần chay' : (shop?.veganType || 'thuần chay'),
    phone:       isNew ? (shop?.phone || '') : (shop?.phone || ''),
    zalo:        isNew ? (shop?.zalo || shop?.phone || '') : (shop?.zalo || shop?.phone || ''),
    hours:       isNew ? '07:00 - 21:00' : (shop?.hours || '07:00 - 21:00'),
    facebook:    isNew ? '' : (shop?.facebook || ''),
    bio:         isNew ? '' : (shop?.bio || ''),
    bankName:    isNew ? (shop?.bankName || '') : (shop?.bankName || ''),
    bankAccount: isNew ? (shop?.bankAccount || '') : (shop?.bankAccount || ''),
    bankOwner:   isNew ? (shop?.bankOwner || '') : (shop?.bankOwner || ''),
    address:       isNew ? '' : (shop?.address || ''),
    province:      isNew ? '' : (shop?.province || ''),
    addressDetail: isNew ? EMPTY_ADDRESS : (shop?.addressDetail || EMPTY_ADDRESS),
    logo:        isNew ? [] : (shop?.logo ? [shop.logo] : []),
    cover:       isNew ? [] : (shop?.cover ? [shop.cover] : []),
    menuPhotos:  isNew ? [] : (shop?.menuPhotos || []),
    spaceImages: isNew ? [] : (shop?.spaceImages || []),
    sampleMenu:  isNew ? [] : (shop?.sampleMenu || []),
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr]       = useState('')

  async function handleSubmit(e) {
    e.preventDefault(); setErr('')
    if (!form.name.trim()) return setErr('Vui lòng nhập tên nhà hàng / gian hàng')
    if (!form.phone.trim()) return setErr('Vui lòng nhập số điện thoại / Zalo')

    const hasStruct = isAddressComplete(form.addressDetail)
    if (isNew || !form.address) {
      const aErr = validateAddressError(form.addressDetail)
      if (aErr) return setErr(aErr)
    }
    const cleanAddr = hasStruct ? enrichAddress(form.addressDetail) : null

    setSaving(true)
    try {
      const saved = await saveShopProfile(
        isNew ? null : shop.id,
        ownerId,
        {
          ...form,
          slug: form.slug.trim() || slugify(form.name),
          address: cleanAddr ? cleanAddr.fullAddress : form.address,
          addressDetail: cleanAddr || form.addressDetail || null,
          province: cleanAddr ? (cleanAddr.canonicalProvince || cleanAddr.province) : form.province,
          logo: form.logo[0] || '',
          cover: form.cover[0] || '',
        },
        isAdmin
      )
      onSaved(saved, isNew)
    } catch (ex) {
      setErr(ex.message || 'Lỗi lưu gian hàng')
    }
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white w-full max-w-2xl rounded-t-3xl sm:rounded-3xl max-h-[92dvh] overflow-y-auto p-4 sm:p-6 pb-safe shadow-2xl">
        <div className="flex items-center justify-between mb-4 sticky top-0 bg-white pb-2 border-b border-pink-100 z-10">
          <h3 className="font-black text-lg text-pink-950">
            {isNew ? '➕ Mở Thêm Gian Hàng / Chi Nhánh Mới' : `✏️ Sửa Gian Hàng: ${shop?.name}`}
          </h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-pink-50 text-pink-700 font-bold">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {err && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold px-3.5 py-2.5 rounded-xl">❌ {err}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ImagePicker value={form.logo} onChange={v => setForm(p => ({ ...p, logo: v }))} max={1} folder="shops" label="Logo / Ảnh đại diện" />
            <ImagePicker value={form.cover} onChange={v => setForm(p => ({ ...p, cover: v }))} max={1} folder="shops" label="Ảnh bìa gian hàng" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Tên nhà hàng / gian hàng *</label>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value, slug: isNew ? slugify(e.target.value) : p.slug }))}
                required placeholder="VD: Veggie Saigon — Chi nhánh 2" className={inp} />
            </div>
            <div>
              <label className={lbl}>Đường dẫn (/shop/...)</label>
              <input value={form.slug} onChange={e => setForm(p => ({ ...p, slug: slugify(e.target.value) }))}
                placeholder="tu-dong-tao-tu-ten" className={inp} />
            </div>
            <div>
              <label className={lbl}>Mô hình</label>
              <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} className={inp}>
                {SHOP_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Loại chay</label>
              <select value={form.veganType} onChange={e => setForm(p => ({ ...p, veganType: e.target.value }))} className={inp}>
                {VEGAN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>SĐT / Zalo *</label>
              <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value, zalo: e.target.value }))}
                required inputMode="tel" placeholder="0901234567" className={inp} />
            </div>
            <div>
              <label className={lbl}>Giờ mở cửa</label>
              <input value={form.hours} onChange={e => setForm(p => ({ ...p, hours: e.target.value }))} placeholder="07:00 - 21:00" className={inp} />
            </div>
          </div>

          <AddressSelector
            value={form.addressDetail}
            onChange={v => setForm(p => ({ ...p, addressDetail: v, address: v.fullAddress || p.address, province: v.canonicalProvince || p.province }))}
            label="Địa chỉ Nhà hàng / Gian hàng (Chọn từ danh sách)"
            legacyAddress={!isNew && !form.addressDetail?.provinceCode ? form.address : ''}
            streetPlaceholder="VD: 76 Thủ Khoa Huân"
            required={isNew || !form.address}
          />

          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className={lbl}>Link Facebook</label>
              <input value={form.facebook} onChange={e => setForm(p => ({ ...p, facebook: e.target.value }))} placeholder="https://facebook.com/..." className={inp} />
            </div>
            <div>
              <label className={lbl}>Giới thiệu nhà hàng</label>
              <textarea value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))} rows={2} placeholder="Món đặc trưng, phong cách thuần chay..." className={inp + ' resize-none'} />
            </div>
          </div>

          <div className="border-t border-pink-100 pt-3">
            <p className="font-bold text-xs text-pink-950 uppercase mb-2">🏦 Số tài khoản nhận chuyển khoản (tuỳ chọn)</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input value={form.bankName} onChange={e => setForm(p => ({ ...p, bankName: e.target.value }))} placeholder="Ngân hàng" className={inp} />
              <input value={form.bankAccount} onChange={e => setForm(p => ({ ...p, bankAccount: e.target.value }))} placeholder="Số tài khoản" className={inp} />
              <input value={form.bankOwner} onChange={e => setForm(p => ({ ...p, bankOwner: e.target.value }))} placeholder="Tên chủ TK" className={inp} />
            </div>
          </div>

          <ImagePicker value={form.menuPhotos} onChange={v => setForm(p => ({ ...p, menuPhotos: v }))} max={6} folder="menus" label="Ảnh chụp thực đơn quán" />
          <ImagePicker value={form.spaceImages} onChange={v => setForm(p => ({ ...p, spaceImages: v }))} max={6} folder="spaces" label="Ảnh không gian quán" />

          <div className="border-t border-pink-100 pt-3 space-y-2">
            <div className="flex justify-between items-center">
              <p className="font-bold text-xs text-pink-950 uppercase">📋 Menu tham khảo tại quán ({form.sampleMenu.length})</p>
              <button type="button" onClick={() => setForm(p => ({ ...p, sampleMenu: [...p.sampleMenu, { name: '', price: '', category: 'Món chính' }] }))}
                className="text-xs font-extrabold text-pink-700 hover:underline">+ Thêm món</button>
            </div>
            {form.sampleMenu.map((m, idx) => (
              <div key={idx} className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center bg-pink-50/40 sm:bg-transparent p-2 sm:p-0 rounded-xl">
                <input value={m.name} onChange={e => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) }))} placeholder="Tên món" className={inp + ' col-span-2 sm:col-span-5'} />
                <input value={m.price} onChange={e => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, price: e.target.value } : x) }))} inputMode="numeric" placeholder="Giá" className={inp + ' sm:col-span-3'} />
                <div className="flex items-center gap-1.5 sm:col-span-4">
                  <select value={m.category} onChange={e => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, category: e.target.value } : x) }))} className={inp + ' px-2 flex-1'}>
                    {MENU_CATS.map(c => <option key={c}>{c}</option>)}
                  </select>
                  <button type="button" onClick={() => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.filter((_, i) => i !== idx) }))} className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 font-bold flex-shrink-0">✕</button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-2 sticky bottom-0 bg-white border-t border-pink-50 py-2">
            <button type="submit" disabled={saving} className="flex-1 py-3 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">
              {saving ? '⏳ Đang lưu...' : (isNew ? '🏪 Tạo Gian Hàng Mới' : '💾 Lưu Thay Đổi Gian Hàng')}
            </button>
            <button type="button" onClick={onClose} className="px-5 py-3 rounded-xl bg-zinc-100 text-zinc-700 font-bold text-sm">Huỷ</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── 2. MODAL THÊM / SỬA SẢN PHẨM NGAY TẠI SHOP ──────────────────────────────
export function ProductFormModal({ product = null, shop, sellerId, isVip = false, onSaved, onLimitReached, onClose }) {
  const isEdit = Boolean(product?.id)
  const initialLoc = product?.province
    ? { ...EMPTY_ADDRESS, province: product.province, ward: product.ward || '' }
    : (shop?.addressDetail || { ...EMPTY_ADDRESS, province: shop?.province || '', ward: shop?.ward || '' })

  const [form, setForm] = useState({
    name:        product?.name || '',
    category:    product?.category || 'food',
    price:       product?.price !== undefined && product?.price !== null && product?.price !== '' ? String(product.price) : '',
    salePrice:   product?.salePrice ? String(product.salePrice) : '',
    stock:       product?.stock !== undefined && product?.stock !== null && product?.stock !== '' ? String(product.stock) : '',
    unit:        product?.unit || '',
    description: product?.description || '',
    shopPhone:   product?.shopPhone || shop?.phone || '',
    images:      product?.images || [],
    tags:        Array.isArray(product?.tags) ? product.tags.join(', ') : '',
    isVegan:     product?.isVegan !== false,
    locationDetail: initialLoc,
    province:    product?.province || shop?.province || '',
    ward:        product?.ward || shop?.ward || '',
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr]       = useState('')

  async function handleSubmit(e) {
    e.preventDefault(); setErr('')
    if (!form.name.trim()) return setErr('Vui lòng nhập tên sản phẩm')
    const rawPriceStr = String(form.price ?? '').replace(/\D/g, '')
    if (rawPriceStr === '') return setErr(`Vui lòng nhập giá bán (0đ cho quà tặng tri ân, hoặc từ ${fmtMoney(MIN_PRODUCT_PRICE)} trở lên)`)
    const priceNum = parseInt(rawPriceStr, 10) || 0
    const saleNum  = parseInt(String(form.salePrice || 0).replace(/\D/g, ''), 10) || 0
    if (priceNum > 0 && priceNum < MIN_PRODUCT_PRICE) return setErr(`Giá bán phải là 0đ (quà tặng tri ân) hoặc từ ${fmtMoney(MIN_PRODUCT_PRICE)} trở lên`)
    if (priceNum > 0 && saleNum > 0 && saleNum < MIN_PRODUCT_PRICE) return setErr(`Giá khuyến mãi tối thiểu ${fmtMoney(MIN_PRODUCT_PRICE)} (hoặc để trống)`)
    if (priceNum > 0 && saleNum >= priceNum) return setErr('Giá khuyến mãi phải nhỏ hơn Giá bán thường')
    const stockVal = String(form.stock ?? '').replace(/\D/g, '') === '' ? null : Math.max(0, parseInt(String(form.stock).replace(/\D/g, ''), 10) || 0)
    if (!form.images.length) return setErr('Vui lòng tải lên ít nhất 1 ảnh sản phẩm')

    const prov = form.locationDetail?.canonicalProvince || form.locationDetail?.province || form.province || shop?.province || ''
    const ward = form.locationDetail?.ward || form.ward || shop?.ward || ''
    if (!prov) return setErr('Vui lòng chọn Tỉnh / Thành phố')

    setSaving(true)
    try {
      if (isEdit) {
        await updateProduct(product.id, {
          name: form.name.trim(),
          category: form.category,
          price: priceNum,
          salePrice: priceNum === 0 ? 0 : saleNum,
          stock: stockVal,
          unit: form.unit.trim(),
          description: form.description.trim(),
          shopPhone: form.shopPhone.trim(),
          images: form.images,
          tags: form.tags,
          isVegan: form.isVegan,
          province: prov,
          ward,
          shopName: shop?.name || product.shopName || '',
        })
      } else {
        await createProduct(sellerId, shop, {
          ...form,
          price: priceNum,
          salePrice: priceNum === 0 ? 0 : saleNum,
          stock: stockVal,
          province: prov,
          ward,
          shopName: shop?.name || 'Nhà hàng chay',
          shopPhone: form.shopPhone.trim() || shop?.phone || '',
        }, true, isVip)
      }
      onSaved(isEdit)
    } catch (ex) {
      if (!isEdit && ex.message?.includes('tối đa')) {
        onLimitReached?.()
        onClose()
      } else {
        setErr(ex.message || 'Lỗi lưu sản phẩm')
      }
    }
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white w-full max-w-xl rounded-t-3xl sm:rounded-3xl max-h-[92dvh] overflow-y-auto p-4 sm:p-6 pb-safe shadow-2xl">
        <div className="flex items-center justify-between mb-4 sticky top-0 bg-white pb-2 border-b border-pink-100 z-10">
          <h3 className="font-black text-lg text-pink-950">
            {isEdit ? '✏️ Sửa Sản Phẩm' : `➕ Thêm Sản Phẩm Cho ${shop?.name}`}
          </h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-pink-50 text-pink-700 font-bold">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {err && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold px-3.5 py-2.5 rounded-xl">❌ {err}</div>}

          <ImagePicker value={form.images} onChange={v => setForm(p => ({ ...p, images: v }))} max={5} folder="products" label="Ảnh sản phẩm *" />

          <div>
            <label className={lbl}>Tên sản phẩm chay *</label>
            <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required placeholder="VD: Bún Huế Chay, Chả Lụa Chay 500g..." className={inp} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Danh mục</label>
              <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} className={inp}>
                {PRODUCT_CATS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Đơn vị</label>
              <input value={form.unit} onChange={e => setForm(p => ({ ...p, unit: e.target.value }))} placeholder="phần, gói, hộp, kg..." className={inp} />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-extrabold text-pink-950">💰 Giá bán &amp; Tồn kho</span>
              <button type="button"
                onClick={() => setForm(p => p.price === '0' ? { ...p, price: '' } : { ...p, price: '0', salePrice: '' })}
                className={`text-xs font-black px-3 py-1 rounded-full border transition-all ${
                  form.price === '0'
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white border-amber-500 shadow-sm'
                    : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                }`}>
                {form.price === '0' ? '✓ Đang là Quà Tặng Tri Ân (0đ)' : '🎁 Đặt làm Quà Tặng Tri Ân (0đ)'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className={lbl}>Giá bán (VNĐ) *</label>
                <input value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value.replace(/\D/g, ''), ...(e.target.value.replace(/\D/g, '') === '0' ? { salePrice: '' } : {}) }))}
                  required inputMode="numeric" placeholder="0 hoặc 65000" className={inp + ' font-bold'} />
              </div>
              <div>
                <label className={lbl}>Giá khuyến mãi</label>
                <input value={form.salePrice} disabled={form.price === '0'}
                  onChange={e => setForm(p => ({ ...p, salePrice: e.target.value.replace(/\D/g, '') }))}
                  inputMode="numeric" placeholder={form.price === '0' ? 'Không áp dụng' : '55000'} className={inp + ' font-bold text-rose-600 disabled:bg-zinc-50'} />
              </div>
              <div>
                <label className={lbl}>📦 SL Tồn kho</label>
                <input value={form.stock} onChange={e => setForm(p => ({ ...p, stock: e.target.value.replace(/\D/g, '') }))}
                  inputMode="numeric" placeholder="Trống = không giới hạn" className={inp + ' font-bold text-emerald-800'} />
              </div>
            </div>

            {form.price === '0' ? (
              <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 border-2 border-amber-300 rounded-xl px-3 py-2 flex items-center gap-2 flex-wrap text-xs">
                <span className="bg-gradient-to-r from-amber-500 to-rose-500 text-white font-black px-2 py-0.5 rounded-md">🎁 TẶNG TRI ÂN · 0Đ</span>
                <span className="text-amber-900 font-bold">Sản phẩm sẽ được tô màu nổi bật trên sàn như quà tặng tri ân!</span>
              </div>
            ) : Number(form.price) >= MIN_PRODUCT_PRICE ? (
              <div className="bg-pink-50/70 border border-pink-100 rounded-xl px-3 py-2 flex items-center gap-2 flex-wrap text-xs">
                <span className="text-zinc-500 font-semibold">Hiển thị trên sàn:</span>
                {Number(form.salePrice) >= MIN_PRODUCT_PRICE && Number(form.salePrice) < Number(form.price) ? (
                  <>
                    <span className="font-black text-rose-600 text-sm">{fmtMoney(form.salePrice)}</span>
                    <span className="text-zinc-400 line-through">{fmtMoney(form.price)}</span>
                    <span className="bg-yellow-300 text-rose-600 text-[10px] font-black px-1.5 py-0.5 rounded">
                      -{Math.round((1 - Number(form.salePrice) / Number(form.price)) * 100)}%
                    </span>
                  </>
                ) : (
                  <span className="font-black text-rose-600 text-sm">{fmtMoney(form.price)}</span>
                )}
              </div>
            ) : null}
          </div>

          <AddressSelector
            value={form.locationDetail}
            onChange={v => setForm(p => ({ ...p, locationDetail: v, province: v.canonicalProvince || v.province, ward: v.ward }))}
            label="Khu vực bán (Tỉnh/Thành → Phường/Xã)"
            showStreet={false}
            required={!form.province}
            compact={true}
          />

          <div>
            <label className={lbl}>SĐT / Zalo nhận đơn</label>
            <input value={form.shopPhone} onChange={e => setForm(p => ({ ...p, shopPhone: e.target.value }))} inputMode="tel" placeholder="0901234567" className={inp} />
          </div>

          <div>
            <label className={lbl}>Mô tả sản phẩm</label>
            <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={3} placeholder="Thành phần thuần chay, bảo quản, hạn sử dụng..." className={inp + ' resize-none'} />
          </div>

          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={saving} className="flex-1 py-3 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">
              {saving ? '⏳ Đang lưu...' : (isEdit ? '💾 Lưu Sản Phẩm' : '🛍️ Đăng Sản Phẩm Lên Gian Hàng')}
            </button>
            <button type="button" onClick={onClose} className="px-5 py-3 rounded-xl bg-zinc-100 text-zinc-700 font-bold text-sm">Huỷ</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── 3. MODAL XÁC NHẬN XOÁ GIAN HÀNG ──────────────────────────────────────────
export function DeleteShopModal({ shop, productCount, ownerId, onDeleted, onClose }) {
  const [delProds, setDelProds] = useState(true)
  const [busy, setBusy]         = useState(false)
  const [err, setErr]           = useState('')

  async function handleConfirm() {
    setBusy(true); setErr('')
    try {
      const res = await deleteShopWithProducts(shop.id, ownerId, delProds)
      onDeleted(res.remainingShops || [])
    } catch (ex) {
      setErr(ex.message || 'Không thể xoá gian hàng')
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
        <div className="text-center space-y-1">
          <div className="text-4xl">🗑️</div>
          <h3 className="font-black text-lg text-rose-700">Xoá Gian Hàng &quot;{shop?.name}&quot;?</h3>
          <p className="text-xs text-zinc-500">Hành động này không thể hoàn tác. Thông tin gian hàng sẽ bị gỡ khỏi sàn.</p>
        </div>

        {productCount > 0 && (
          <label className="flex items-start gap-2.5 bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-900 cursor-pointer">
            <input type="checkbox" checked={delProds} onChange={e => setDelProds(e.target.checked)} className="mt-0.5 accent-rose-600" />
            <span>Xoá luôn toàn bộ <strong>{productCount} sản phẩm</strong> đang thuộc gian hàng này</span>
          </label>
        )}

        {err && <p className="text-xs text-rose-600 font-bold">❌ {err}</p>}

        <div className="flex gap-2">
          <button type="button" onClick={handleConfirm} disabled={busy}
            className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white font-black text-xs">
            {busy ? '⏳ Đang xoá...' : 'Xác nhận xoá gian hàng'}
          </button>
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-700 font-bold text-xs">Huỷ</button>
        </div>
      </div>
    </div>
  )
}

// ── 4. MODAL THÔNG BÁO ĐẠT GIỚI HẠN 10 SP MIỄN PHÍ ──────────────────────────
export function VipLimitModal({ adminCt, onClose }) {
  const zaloHref = adminCt?.zaloAdmin?.startsWith('http') ? adminCt.zaloAdmin : buildZalo(adminCt?.zaloAdmin || adminCt?.phoneAdmin)
  const telHref  = buildTel(adminCt?.phoneAdmin || adminCt?.zaloAdmin)

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="text-5xl">⭐</div>
        <h3 className="font-black text-lg text-pink-950">Bạn đã đăng đủ {FREE_PRODUCT_LIMIT} sản phẩm miễn phí</h3>
        <p className="text-sm text-zinc-600 leading-relaxed">
          Muốn đăng nhiều hơn {FREE_PRODUCT_LIMIT} sản phẩm? Hãy <strong>liên hệ trực tiếp Admin</strong> để nâng cấp tài khoản VIP đăng không giới hạn (vẫn <strong>0đ hoa hồng</strong> giao dịch).
        </p>
        <div className="flex flex-col gap-2">
          {zaloHref && <a href={zaloHref} target="_blank" rel="noreferrer" className="w-full py-3 rounded-xl bg-blue-600 text-white font-black text-sm shadow">💬 Nhắn Zalo Liên Hệ Admin</a>}
          {telHref && <a href={telHref} className="w-full py-3 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">📞 Gọi Admin: {adminCt.phoneAdmin}</a>}
          <Link href="/nang-cap-vip" className="w-full py-2.5 rounded-xl bg-pink-50 text-pink-800 font-extrabold text-xs border border-pink-200">📝 Gửi yêu cầu nâng cấp trực tuyến</Link>
          <button onClick={onClose} className="text-xs text-zinc-400 font-bold pt-1">Đóng</button>
        </div>
      </div>
    </div>
  )
}
