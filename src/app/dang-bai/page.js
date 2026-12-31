'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { getMyShop, countSellerProducts, createProduct, saveShopProfile, createMemberArticle, getAdminContact } from '@/lib/db'
import {
  PROVINCES, PRODUCT_CATS, SHOP_TYPES, VEGAN_TYPES, MENU_CATS,
  WELLNESS_TOPICS, WELLNESS_RULES, FREE_PRODUCT_LIMIT, MIN_PRODUCT_PRICE, PLATFORM_DISCLAIMER, fmtMoney,
  isUserVip, buildZalo, buildTel,
} from '@/lib/constants'
import ImagePicker from '@/components/ImagePicker'
import AddressSelector from '@/components/AddressSelector'
import { EMPTY_ADDRESS, enrichAddress, validateAddressError } from '@/lib/vn-address'

const inp = 'w-full rounded-xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-pink-600'
const lbl = 'block text-xs font-bold text-zinc-600 uppercase mb-1'

export default function DangBaiPage() {
  const { user, profile, loading } = useAuth()
  const [tab, setTab]          = useState('product') // product | shop | article
  const [shop, setShop]        = useState(null)
  const [prodCount, setCnt]    = useState(0)
  const [adminCt, setAdminCt]  = useState({ zaloAdmin: '', phoneAdmin: '' })
  const [showVipModal, setPop] = useState(false)
  const [saving, setSaving]    = useState(false)
  const [err, setErr]          = useState('')
  const [done, setDone]        = useState(null)

  const vip = isUserVip(profile)
  const isBlocked = Boolean(profile?.banned || profile?.restricted)
  const reachedLimit = !vip && prodCount >= FREE_PRODUCT_LIMIT

  const [pForm, setPForm] = useState({
    name: '', category: 'food', price: '', salePrice: '', stock: '', unit: '',
    locationDetail: EMPTY_ADDRESS, province: '', ward: '', description: '', tags: '', shopPhone: '', images: [], isVegan: true,
  })

  const [sForm, setSForm] = useState({
    name: '', type: 'restaurant', veganType: 'thuần chay', addressDetail: EMPTY_ADDRESS,
    phone: '', hours: '07:00 - 21:00', bio: '',
    images: [], menuPhotos: [], sampleMenu: [{ name: '', price: '', category: 'Món chính' }],
  })

  const [aForm, setAForm] = useState({
    title: '', topic: 'dinh-duong', summary: '', content: '', tags: '', cover: [], agreed: false,
  })

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab')
    if (['product', 'shop', 'article'].includes(t)) setTab(t)
  }, [])

  useEffect(() => {
    if (!user) return
    Promise.all([
      getMyShop(user.uid).catch(() => null),
      countSellerProducts(user.uid).catch(() => 0),
      getAdminContact().catch(() => ({ zaloAdmin: '', phoneAdmin: '' })),
    ]).then(([s, cnt, ct]) => {
      setShop(s); setCnt(cnt); setAdminCt(ct)
      if (!isUserVip(profile) && cnt >= FREE_PRODUCT_LIMIT) setPop(true)
      if (s) {
        setPForm(p => ({
          ...p,
          locationDetail: p.locationDetail?.province ? p.locationDetail : (s.addressDetail || EMPTY_ADDRESS),
          province: p.province || s.province || '',
          ward: p.ward || s.ward || '',
          shopPhone: p.shopPhone || s.phone || '',
        }))
        setSForm(sf => sf.name ? sf : {
          ...sf,
          name: s.name || '',
          type: s.type || 'restaurant',
          veganType: s.veganType || 'thuần chay',
          addressDetail: s.addressDetail || EMPTY_ADDRESS,
          phone: s.phone || '',
          hours: s.hours || '07:00 - 21:00',
          bio: s.bio || '',
          images: s.logo ? [s.logo] : [],
          menuPhotos: s.menuPhotos || [],
          sampleMenu: s.sampleMenu?.length ? s.sampleMenu : [{ name: '', price: '', category: 'Món chính' }],
        })
      }
    })
  }, [user, profile])

  if (loading) return <div className="p-10 text-center text-zinc-400">⏳ Đang tải...</div>
  if (!user) return (
    <div className="max-w-md mx-auto p-6 mt-8 bg-white rounded-3xl border border-pink-100 text-center space-y-3">
      <div className="text-4xl">💯</div>
      <h1 className="font-black text-lg text-pink-950">Đăng nhập để đăng bán miễn phí</h1>
      <p className="text-sm text-zinc-500">Không thu phí sàn · Không hoa hồng · Mở gian hàng nhà hàng chay &amp; chia sẻ bài viết Sống Khoẻ.</p>
      <Link href="/dang-nhap" className="inline-block bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-full">Đăng nhập ngay</Link>
    </div>
  )

  if (isBlocked) return (
    <div className="max-w-md mx-auto p-7 mt-8 bg-white rounded-3xl border-2 border-rose-200 text-center space-y-3">
      <div className="text-4xl">⛔</div>
      <h1 className="font-black text-lg text-rose-700">
        {profile?.banned ? 'Tài khoản đã bị khoá' : 'Tài khoản đang bị hạn chế đăng bài'}
      </h1>
      <p className="text-sm text-zinc-600 leading-relaxed">
        Tài khoản của bạn đang bị Admin hạn chế quyền đăng bán / viết bài do vi phạm quy định cộng đồng hoặc có báo cáo gian lận. Vui lòng liên hệ Admin nếu cần giải trình.
      </p>
      <Link href="/" className="inline-block px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-bold">Về trang chủ</Link>
    </div>
  )

  async function submitProduct(e) {
    e.preventDefault(); setErr('')
    if (reachedLimit) { setPop(true); return }
    if (!pForm.name.trim()) return setErr('Vui lòng nhập tên sản phẩm')
    const rawPriceStr = String(pForm.price ?? '').replace(/\D/g, '')
    if (rawPriceStr === '') return setErr(`Vui lòng nhập giá bán (0đ cho quà tặng tri ân, hoặc từ ${fmtMoney(MIN_PRODUCT_PRICE)} trở lên)`)
    const priceNum = parseInt(rawPriceStr, 10) || 0
    const saleNum  = parseInt(String(pForm.salePrice || 0).replace(/\D/g, ''), 10) || 0
    if (priceNum > 0 && priceNum < MIN_PRODUCT_PRICE) return setErr(`Giá bán phải là 0đ (quà tặng tri ân) hoặc từ ${fmtMoney(MIN_PRODUCT_PRICE)} trở lên`)
    if (priceNum > 0 && saleNum > 0 && saleNum < MIN_PRODUCT_PRICE) return setErr(`Giá khuyến mãi tối thiểu ${fmtMoney(MIN_PRODUCT_PRICE)} (hoặc để trống nếu không giảm giá)`)
    if (priceNum > 0 && saleNum >= priceNum) return setErr('Giá khuyến mãi phải nhỏ hơn Giá bán thường để tạo gạch giá')
    if (!pForm.images.length) return setErr('Vui lòng thêm ít nhất 1 ảnh sản phẩm')
    const prodProv = pForm.locationDetail?.canonicalProvince || pForm.locationDetail?.province || pForm.province
    const prodWard = pForm.locationDetail?.ward || pForm.ward
    if (!prodProv) return setErr('Vui lòng chọn Tỉnh / Thành phố từ danh sách')
    if (!prodWard) return setErr('Vui lòng chọn Phường / Xã / Đặc khu từ danh sách')
    setSaving(true)
    try {
      const id = await createProduct(user.uid, shop, {
        ...pForm,
        province: prodProv,
        ward: prodWard,
        shopName: shop?.name || profile?.displayName || user.displayName || 'Nhà hàng chay',
        shopPhone: pForm.shopPhone || shop?.phone || profile?.phone || '',
      }, true, vip)
      setCnt(c => c + 1)
      setDone({ href: `/san-pham/${id}`, title: 'Đăng sản phẩm chay thành công!' })
    } catch (ex) {
      if (ex.message?.includes('tối đa')) setPop(true)
      else setErr(ex.message)
    }
    setSaving(false)
  }

  async function submitShop(e) {
    e.preventDefault(); setErr('')
    if (!sForm.name.trim()) return setErr('Vui lòng nhập tên nhà hàng / gian hàng')
    const addrErr = validateAddressError(sForm.addressDetail)
    if (addrErr) return setErr(addrErr)
    const cleanAddr = enrichAddress(sForm.addressDetail)
    setSaving(true)
    try {
      const saved = await saveShopProfile(shop?.id || user.uid, user.uid, {
        ...sForm,
        address: cleanAddr.fullAddress,
        addressDetail: cleanAddr,
        province: cleanAddr.canonicalProvince || cleanAddr.province,
        logo: sForm.images[0] || '',
      })
      setShop(saved)
      setDone({ href: `/shop/${saved.slug}`, title: 'Lưu nhà hàng / gian hàng thành công!' })
    } catch (ex) { setErr(ex.message) }
    setSaving(false)
  }

  async function submitArticle(e) {
    e.preventDefault(); setErr('')
    if (!aForm.agreed) return setErr('Vui lòng xác nhận cam kết không đăng quảng cáo bán hàng hay nội dung sai chủ đề')
    if (aForm.title.trim().length < 8) return setErr('Tiêu đề bài viết cần ít nhất 8 ký tự')
    if (aForm.content.trim().length < 80) return setErr('Nội dung chia sẻ cần chi tiết hơn (tối thiểu 80 ký tự)')
    setSaving(true)
    try {
      const slug = await createMemberArticle(user.uid, profile?.displayName || user.displayName, shop, {
        ...aForm, coverImage: aForm.cover[0] || '',
      })
      setDone({ href: `/tin-tuc/${slug}`, title: 'Đăng bài Ăn Chay Sống Khoẻ thành công!' })
    } catch (ex) { setErr(ex.message) }
    setSaving(false)
  }

  const zaloHref = adminCt.zaloAdmin?.startsWith('http') ? adminCt.zaloAdmin : buildZalo(adminCt.zaloAdmin || adminCt.phoneAdmin)
  const telHref  = buildTel(adminCt.phoneAdmin || adminCt.zaloAdmin)

  if (done) return (
    <div className="max-w-md mx-auto p-8 mt-8 bg-white rounded-3xl border border-pink-100 text-center space-y-4">
      <div className="text-5xl">🎉</div>
      <h2 className="font-black text-xl text-pink-700">{done.title}</h2>
      <div className="flex flex-col gap-2">
        <Link href={done.href} className="w-full py-3 rounded-xl bg-cta-gradient text-white font-black text-sm">Xem ngay →</Link>
        <button onClick={() => setDone(null)} className="w-full py-2.5 rounded-xl bg-pink-50 text-pink-800 font-bold text-sm">Đăng thêm</button>
      </div>
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      {/* POPUP CHỈ HIỆN KHI ĐĂNG ĐỦ 10 SẢN PHẨM -> LIÊN HỆ ADMIN */}
      {showVipModal && reachedLimit && tab === 'product' && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setPop(false)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="text-5xl">⭐</div>
            <h2 className="font-black text-xl text-pink-950">Bạn đã đăng đủ {FREE_PRODUCT_LIMIT} sản phẩm miễn phí</h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Muốn đăng nhiều hơn {FREE_PRODUCT_LIMIT} sản phẩm? Hãy <strong>liên hệ trực tiếp Admin</strong> để kích hoạt tài khoản VIP đăng không giới hạn (vẫn <strong>0đ hoa hồng</strong> giao dịch).
            </p>
            <div className="flex flex-col gap-2 pt-1">
              {zaloHref && <a href={zaloHref} target="_blank" rel="noreferrer" className="w-full py-3 rounded-xl bg-blue-600 text-white font-black text-sm shadow">💬 Nhắn Zalo Liên Hệ Admin</a>}
              {telHref && <a href={telHref} className="w-full py-3 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">📞 Gọi Admin: {adminCt.phoneAdmin}</a>}
              <Link href="/nang-cap-vip" className="w-full py-2.5 rounded-xl bg-pink-50 text-pink-800 font-extrabold text-xs border border-pink-200">📝 Gửi thông tin yêu cầu cho Admin</Link>
              <button onClick={() => setPop(false)} className="w-full py-2 text-xs text-zinc-400 font-bold">Đóng lại</button>
            </div>
          </div>
        </div>
      )}

      <div>
        <span className="inline-block bg-yellow-300 text-pink-950 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full mb-1.5">
          💯 0đ Phí Sàn · Mua Bán Miễn Phí 100%
        </span>
        <h1 className="text-xl sm:text-2xl font-black text-pink-950">➕ Đăng Bài Lên Chợ Chay Hoa Sen Việt Nam</h1>
      </div>

      {/* 3 Tabs */}
      <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-2xl border border-pink-100">
        {[
          ['product', '🛍️ Sản Phẩm'],
          ['shop',    '🏪 Nhà Hàng'],
          ['article', '🌿 Sống Khoẻ'],
        ].map(([k, l]) => (
          <button key={k} type="button" onClick={() => { setTab(k); setErr('') }}
            className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold ${tab === k ? 'bg-cta-gradient text-white shadow-sm' : 'text-zinc-600 hover:bg-pink-50'}`}>
            {l}
          </button>
        ))}
      </div>

      {err && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold px-4 py-3 rounded-xl">❌ {err}</div>}

      {/* TAB 1: PRODUCT */}
      {tab === 'product' && (
        reachedLimit ? (
          <div className="bg-white rounded-3xl border-2 border-pink-300 p-6 sm:p-8 text-center space-y-4 shadow-sm">
            <div className="text-5xl">⭐</div>
            <h2 className="font-black text-xl text-pink-950">Gian hàng đã đăng {prodCount}/{FREE_PRODUCT_LIMIT} sản phẩm miễn phí</h2>
            <p className="text-sm text-zinc-600 max-w-md mx-auto">Bấm liên hệ Admin để mở đăng không giới hạn sản phẩm (hoặc xoá bớt sản phẩm cũ trong Kênh Nhà Hàng).</p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              {zaloHref ? <a href={zaloHref} target="_blank" rel="noreferrer" className="px-6 py-3 rounded-xl bg-blue-600 text-white font-black text-sm shadow">💬 Liên hệ Admin (Zalo)</a>
                : <Link href="/nang-cap-vip" className="px-6 py-3 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">💬 Liên hệ Admin</Link>}
              {telHref && <a href={telHref} className="px-5 py-3 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">📞 Gọi Admin</a>}
              <Link href="/dashboard?tab=products" className="px-5 py-3 rounded-xl bg-pink-50 text-pink-800 font-extrabold text-sm">Quản lý {prodCount} SP cũ</Link>
            </div>
          </div>
        ) : (
          <form onSubmit={submitProduct} className="bg-white rounded-2xl border border-pink-100 p-4 sm:p-5 space-y-4 shadow-sm">
            <ImagePicker value={pForm.images} onChange={v => setPForm(p => ({ ...p, images: v }))} max={5} folder="products" label="Ảnh sản phẩm *" />
            <div><label className={lbl}>Tên sản phẩm chay *</label><input value={pForm.name} onChange={e => setPForm(p => ({ ...p, name: e.target.value }))} required placeholder="VD: Bún Huế Chay, Chả Lụa Chay 500g..." className={inp} /></div>
            <div>
              <label className={lbl}>Danh mục sản phẩm</label>
              <select value={pForm.category} onChange={e => setPForm(p => ({ ...p, category: e.target.value }))} className={inp}>
                {PRODUCT_CATS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <AddressSelector
              value={pForm.locationDetail}
              onChange={v => setPForm(p => ({ ...p, locationDetail: v, province: v.canonicalProvince || v.province, ward: v.ward }))}
              label="Khu vực bán (Chọn Tỉnh/Thành & Phường/Xã)"
              showStreet={false}
              required={true}
            />
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-pink-950">💰 Giá bán &amp; Số lượng tồn kho</span>
                <button type="button"
                  onClick={() => setPForm(p => p.price === '0' ? { ...p, price: '' } : { ...p, price: '0', salePrice: '' })}
                  className={`text-xs font-black px-3 py-1 rounded-full border transition-all ${
                    pForm.price === '0'
                      ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white border-amber-500 shadow-sm'
                      : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                  }`}>
                  {pForm.price === '0' ? '✓ Đang là Quà Tặng Tri Ân (0đ)' : '🎁 Đặt làm Quà Tặng Tri Ân (0đ)'}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className={lbl}>Giá bán (VNĐ) <span className="text-rose-500">*</span></label>
                  <input value={pForm.price} onChange={e => setPForm(p => ({ ...p, price: e.target.value.replace(/\D/g, ''), ...(e.target.value.replace(/\D/g, '') === '0' ? { salePrice: '' } : {}) }))} required inputMode="numeric" placeholder="0 hoặc 65000" className={inp + ' font-bold text-zinc-900'} />
                </div>
                <div>
                  <label className={lbl}>Giá khuyến mãi</label>
                  <input value={pForm.salePrice} disabled={pForm.price === '0'} onChange={e => setPForm(p => ({ ...p, salePrice: e.target.value.replace(/\D/g, '') }))} inputMode="numeric" placeholder={pForm.price === '0' ? 'Không áp dụng' : '55000'} className={inp + ' font-bold text-rose-600 disabled:bg-zinc-50'} />
                </div>
                <div>
                  <label className={lbl}>📦 SL Tồn kho</label>
                  <input value={pForm.stock} onChange={e => setPForm(p => ({ ...p, stock: e.target.value.replace(/\D/g, '') }))} inputMode="numeric" placeholder="Trống = ∞" className={inp + ' font-bold text-emerald-800'} />
                </div>
                <div>
                  <label className={lbl}>Đơn vị</label>
                  <input value={pForm.unit} onChange={e => setPForm(p => ({ ...p, unit: e.target.value }))} placeholder="phần, gói, hộp" className={inp} />
                </div>
              </div>
              {pForm.price === '0' ? (
                <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 border-2 border-amber-300 rounded-xl px-3 py-2 flex items-center gap-2 flex-wrap text-xs">
                  <span className="bg-gradient-to-r from-amber-500 to-rose-500 text-white font-black px-2 py-0.5 rounded-md">🎁 TẶNG TRI ÂN · 0Đ</span>
                  <span className="text-amber-900 font-bold">Sản phẩm sẽ được tô màu nổi bật trên sàn như quà tặng tri ân!</span>
                </div>
              ) : Number(pForm.price) >= MIN_PRODUCT_PRICE ? (
                <div className="bg-pink-50/70 border border-pink-100 rounded-xl px-3 py-2 flex items-center gap-2 flex-wrap text-xs">
                  <span className="text-zinc-500 font-semibold">Hiển thị trên sàn:</span>
                  {Number(pForm.salePrice) >= MIN_PRODUCT_PRICE && Number(pForm.salePrice) < Number(pForm.price) ? (
                    <>
                      <span className="font-black text-rose-600 text-sm">{fmtMoney(pForm.salePrice)}</span>
                      <span className="text-zinc-400 line-through">{fmtMoney(pForm.price)}</span>
                      <span className="bg-yellow-300 text-rose-600 text-[10px] font-black px-1.5 py-0.5 rounded">
                        -{Math.round((1 - Number(pForm.salePrice) / Number(pForm.price)) * 100)}%
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-black text-rose-600 text-sm">{fmtMoney(pForm.price)}</span>
                      {Number(pForm.salePrice) >= Number(pForm.price) && (
                        <span className="text-rose-600 font-bold">⚠️ Giá khuyến mãi phải nhỏ hơn giá bán</span>
                      )}
                    </>
                  )}
                </div>
              ) : null}
            </div>
            <div><label className={lbl}>SĐT / Zalo nhận đơn</label><input value={pForm.shopPhone} onChange={e => setPForm(p => ({ ...p, shopPhone: e.target.value }))} inputMode="tel" placeholder="0901234567" className={inp} /></div>
            <div><label className={lbl}>Mô tả sản phẩm</label><textarea value={pForm.description} onChange={e => setPForm(p => ({ ...p, description: e.target.value }))} rows={4} placeholder="Thành phần thuần chay, bảo quản, hạn sử dụng..." className={inp + ' resize-none'} /></div>
            <p className="text-[11px] text-pink-800 bg-pink-50 rounded-xl p-3">
              🚚 Khi khách đặt mua, khách sẽ chọn <strong>Nhận tại nhà hàng (Miễn phí)</strong> hoặc <strong>Giao tận nơi</strong> (bạn sẽ gọi &amp; báo phí ship trực tiếp trên Kênh Nhà Hàng).
            </p>
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-[11px] text-zinc-600 leading-relaxed">
              ⚖️ {PLATFORM_DISCLAIMER.short}
            </div>
            <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-cta-gradient text-white font-black text-sm shadow-md">
              {saving ? '⏳ Đang đăng...' : '🛍️ Đăng Sản Phẩm Miễn Phí'}
            </button>
          </form>
        )
      )}

      {/* TAB 2: SHOP */}
      {tab === 'shop' && (
        <form onSubmit={submitShop} className="bg-white rounded-2xl border border-pink-100 p-4 sm:p-5 space-y-4 shadow-sm">
          <p className="text-xs text-pink-800 bg-pink-50 rounded-xl p-3 font-semibold">
            🏪 Hồ sơ Nhà hàng / Shop sau khi lưu sẽ tự động hiển thị trên mục <strong>Nhà Hàng &amp; Shop</strong> theo khu vực &amp; tỉnh thành của bạn.
          </p>
          <ImagePicker value={sForm.images} onChange={v => setSForm(p => ({ ...p, images: v }))} max={1} folder="shops" label="Logo / Ảnh Nhà hàng - Shop" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2"><label className={lbl}>Tên Nhà hàng / Gian hàng *</label><input value={sForm.name} onChange={e => setSForm(p => ({ ...p, name: e.target.value }))} required placeholder="VD: Veggie Saigon" className={inp} /></div>
            <div><label className={lbl}>Mô hình</label><select value={sForm.type} onChange={e => setSForm(p => ({ ...p, type: e.target.value }))} className={inp}>{SHOP_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
            <div><label className={lbl}>Loại chay</label><select value={sForm.veganType} onChange={e => setSForm(p => ({ ...p, veganType: e.target.value }))} className={inp}>{VEGAN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
            <div><label className={lbl}>SĐT / Zalo *</label><input value={sForm.phone} onChange={e => setSForm(p => ({ ...p, phone: e.target.value }))} required inputMode="tel" placeholder="0901234567" className={inp} /></div>
            <div><label className={lbl}>Giờ mở cửa</label><input value={sForm.hours} onChange={e => setSForm(p => ({ ...p, hours: e.target.value }))} placeholder="07:00 - 21:00" className={inp} /></div>
            <div className="sm:col-span-2">
              <AddressSelector
                value={sForm.addressDetail}
                onChange={v => setSForm(p => ({ ...p, addressDetail: v }))}
                label="Địa chỉ Nhà hàng / Nơi nhận hàng"
                streetPlaceholder="VD: 76 Thủ Khoa Huân"
                required={true}
              />
            </div>
          </div>
          <div className="border-t border-pink-50 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <label className={lbl + ' mb-0'}>📋 Menu tham khảo (tuỳ chọn)</label>
              <button type="button" onClick={() => setSForm(p => ({ ...p, sampleMenu: [...p.sampleMenu, { name: '', price: '', category: 'Món chính' }] }))} className="text-xs font-extrabold text-pink-700">+ Thêm món</button>
            </div>
            {sForm.sampleMenu.map((m, idx) => (
              <div key={idx} className="grid grid-cols-2 sm:grid-cols-12 gap-2 bg-pink-50/40 sm:bg-transparent p-2 sm:p-0 rounded-xl">
                <input value={m.name} onChange={e => setSForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) }))} placeholder="Tên món" className={inp + ' col-span-2 sm:col-span-6'} />
                <input value={m.price} onChange={e => setSForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, price: e.target.value } : x) }))} inputMode="numeric" placeholder="Giá (VNĐ)" className={inp + ' sm:col-span-3'} />
                <select value={m.category} onChange={e => setSForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, category: e.target.value } : x) }))} className={inp + ' sm:col-span-3 px-2'}>{MENU_CATS.map(c => <option key={c}>{c}</option>)}</select>
              </div>
            ))}
          </div>
          <ImagePicker value={sForm.menuPhotos} onChange={v => setSForm(p => ({ ...p, menuPhotos: v }))} max={4} folder="menus" label="Ảnh chụp thực đơn (tuỳ chọn)" />
          <textarea value={sForm.bio} onChange={e => setSForm(p => ({ ...p, bio: e.target.value }))} rows={3} placeholder="Giới thiệu nhà hàng..." className={inp + ' resize-none'} />
          <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-cta-gradient text-white font-black text-sm shadow-md">
            {saving ? '⏳ Đang lưu...' : '🏪 Lưu Hồ Sơ Nhà Hàng Miễn Phí'}
          </button>
        </form>
      )}

      {/* TAB 3: VIẾT BÀI ĂN CHAY SỐNG KHOẺ (Với hướng dẫn giới hạn đề tài rõ ràng) */}
      {tab === 'article' && (
        <form onSubmit={submitArticle} className="bg-white rounded-2xl border border-pink-100 p-4 sm:p-5 space-y-4 shadow-sm">
          {/* Hướng dẫn giới hạn đề tài & cảnh báo chế tài */}
          <div className="bg-rose-50 border-2 border-rose-200 rounded-2xl p-4 text-xs text-rose-950 space-y-1.5">
            <p className="font-black text-rose-800 text-sm">{WELLNESS_RULES.title}</p>
            <p className="text-emerald-800 font-bold">✅ Được phép: {WELLNESS_RULES.allowed}</p>
            <ul className="list-disc pl-4 space-y-1 text-rose-900">
              {WELLNESS_RULES.forbidden.map((rule, i) => <li key={i}>{rule}</li>)}
            </ul>
          </div>

          <ImagePicker value={aForm.cover} onChange={v => setAForm(p => ({ ...p, cover: v }))} max={1} folder="articles" label="Ảnh minh hoạ bài viết (tuỳ chọn)" />

          <div>
            <label className={lbl}>Chủ đề bài viết *</label>
            <select value={aForm.topic} onChange={e => setAForm(p => ({ ...p, topic: e.target.value }))} className={inp}>
              {WELLNESS_TOPICS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>

          <div>
            <label className={lbl}>Tiêu đề bài viết *</label>
            <input value={aForm.title} onChange={e => setAForm(p => ({ ...p, title: e.target.value }))} required placeholder="VD: Cách bổ sung đạm thực vật đủ chất cho người mới ăn chay" className={inp} />
          </div>

          <div>
            <label className={lbl}>Tóm tắt ngắn (1–2 câu)</label>
            <input value={aForm.summary} onChange={e => setAForm(p => ({ ...p, summary: e.target.value }))} placeholder="Ý chính của bài chia sẻ..." className={inp} />
          </div>

          <div>
            <label className={lbl}>Nội dung chia sẻ *</label>
            <textarea value={aForm.content} onChange={e => setAForm(p => ({ ...p, content: e.target.value }))} rows={8} required
              placeholder="Viết nội dung chia sẻ kiến thức dinh dưỡng, sức khoẻ, lối sống chay lành mạnh (không chèn quảng cáo bán hàng)..."
              className={inp} />
          </div>

          <div>
            <label className={lbl}>Từ khoá (cách nhau dấu phẩy)</label>
            <input value={aForm.tags} onChange={e => setAForm(p => ({ ...p, tags: e.target.value }))} placeholder="dinh dưỡng, đạm thực vật, sống khoẻ" className={inp} />
          </div>

          <label className="flex items-start gap-2.5 bg-pink-50 border border-pink-200 rounded-xl p-3 text-xs text-pink-950 cursor-pointer">
            <input type="checkbox" checked={aForm.agreed} onChange={e => setAForm(p => ({ ...p, agreed: e.target.checked }))} className="mt-0.5 accent-pink-600" />
            <span>Tôi cam kết bài viết chia sẻ kiến thức <strong>Ăn Chay Sống Khoẻ</strong>, không quảng cáo bán hàng, không spam và chấp nhận bị Admin gỡ bài / hạn chế tài khoản nếu vi phạm.</span>
          </label>

          <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-black text-sm shadow-md">
            {saving ? '⏳ Đang đăng bài...' : '🌿 Đăng Bài Ăn Chay Sống Khoẻ'}
          </button>
        </form>
      )}
    </div>
  )
}
