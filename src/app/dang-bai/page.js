'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { getMyShop, countSellerProducts, createProduct, saveShopProfile, getAdminContact } from '@/lib/db'
import {
  PROVINCES, PRODUCT_CATS, SHIPPING_METHODS, SHOP_TYPES, VEGAN_TYPES, MENU_CATS,
  FREE_PRODUCT_LIMIT, PLATFORM_DISCLAIMER, isUserVip, buildZalo, buildTel,
} from '@/lib/constants'
import ImagePicker from '@/components/ImagePicker'

const inp = 'w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-600'
const lbl = 'block text-xs font-bold text-zinc-600 uppercase mb-1'

export default function DangBaiPage() {
  const { user, profile, loading } = useAuth()
  const [tab, setTab]           = useState('product')
  const [shop, setShop]         = useState(null)
  const [prodCount, setCnt]     = useState(0)
  const [adminCt, setAdminCt]   = useState({ zaloAdmin: '', phoneAdmin: '' })
  const [showVipModal, setPop]  = useState(false)
  const [saving, setSaving]     = useState(false)
  const [err, setErr]           = useState('')
  const [done, setDone]         = useState(null)

  const vip = isUserVip(profile)
  const reachedLimit = !vip && prodCount >= FREE_PRODUCT_LIMIT

  const [pForm, setPForm] = useState({
    name: '', category: 'food', price: '', originalPrice: '', unit: '',
    shippingMethods: ['pickup', 'delivery'],
    province: '', description: '', tags: '', shopPhone: '', images: [], isVegan: true,
  })

  const [sForm, setSForm] = useState({
    name: '', type: 'restaurant', veganType: 'thuần chay', address: '', province: '',
    phone: '', hours: '07:00 - 21:00', bio: '',
    pickupAvailable: true, deliveryAvailable: true,
    images: [], menuPhotos: [], sampleMenu: [{ name: '', price: '', category: 'Món chính' }],
  })

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('tab') === 'shop') setTab('shop')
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
      if (s) setPForm(p => ({ ...p, province: p.province || s.province || '', shopPhone: p.shopPhone || s.phone || '' }))
    })
  }, [user, profile])

  if (loading) return <div className="p-10 text-center text-zinc-400">⏳ Đang tải...</div>
  if (!user) return (
    <div className="max-w-md mx-auto p-6 mt-8 bg-white rounded-3xl border border-purple-100 text-center space-y-3">
      <div className="text-4xl">💯</div>
      <h1 className="font-black text-lg text-purple-950">Đăng nhập để bán hàng miễn phí</h1>
      <p className="text-sm text-zinc-500">Không thu phí sàn · Không hoa hồng · Mở gian hàng nhà hàng chay hoàn toàn miễn phí.</p>
      <Link href="/dang-nhap" className="inline-block bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-full">Đăng nhập ngay</Link>
    </div>
  )

  function toggleShip(val) {
    setPForm(p => {
      const has = p.shippingMethods.includes(val)
      const next = has ? p.shippingMethods.filter(x => x !== val) : [...p.shippingMethods, val]
      return { ...p, shippingMethods: next.length ? next : [val] }
    })
  }

  async function submitProduct(e) {
    e.preventDefault(); setErr('')
    if (reachedLimit) { setPop(true); return }
    if (!pForm.name.trim()) return setErr('Vui lòng nhập tên sản phẩm')
    if (!pForm.images.length) return setErr('Vui lòng thêm ít nhất 1 ảnh sản phẩm')
    if (!pForm.province) return setErr('Vui lòng chọn tỉnh / thành phố')
    setSaving(true)
    try {
      const id = await createProduct(user.uid, shop, {
        ...pForm,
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
    if (!sForm.name.trim() || !sForm.province) return setErr('Vui lòng nhập tên nhà hàng/shop và tỉnh thành')
    setSaving(true)
    try {
      const saved = await saveShopProfile(shop?.id || user.uid, user.uid, { ...sForm, logo: sForm.images[0] || '' })
      setShop(saved)
      setDone({ href: `/shop/${saved.slug}`, title: 'Lưu nhà hàng / gian hàng thành công!' })
    } catch (ex) { setErr(ex.message) }
    setSaving(false)
  }

  const zaloHref = adminCt.zaloAdmin?.startsWith('http') ? adminCt.zaloAdmin : buildZalo(adminCt.zaloAdmin || adminCt.phoneAdmin)
  const telHref  = buildTel(adminCt.phoneAdmin || adminCt.zaloAdmin)

  if (done) return (
    <div className="max-w-md mx-auto p-8 mt-8 bg-white rounded-3xl border border-purple-100 text-center space-y-4">
      <div className="text-5xl">🎉</div>
      <h2 className="font-black text-xl text-purple-700">{done.title}</h2>
      <div className="flex flex-col gap-2">
        <Link href={done.href} className="w-full py-3 rounded-xl bg-cta-gradient text-white font-black text-sm">Xem ngay →</Link>
        <button onClick={() => setDone(null)} className="w-full py-2.5 rounded-xl bg-purple-50 text-purple-800 font-bold text-sm">Đăng thêm sản phẩm</button>
      </div>
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      {/* POPUP CHỈ NỔI LÊN KHI ĐĂNG ĐỦ 10 SẢN PHẨM -> BẤM LIÊN HỆ ADMIN */}
      {showVipModal && reachedLimit && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setPop(false)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="text-5xl">⭐</div>
            <h2 className="font-black text-xl text-purple-950">Bạn đã đăng đủ {FREE_PRODUCT_LIMIT} sản phẩm miễn phí</h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Nhà hàng của bạn có nhiều hơn {FREE_PRODUCT_LIMIT} sản phẩm? Hãy <strong>liên hệ trực tiếp Admin</strong> để kích hoạt tài khoản VIP đăng không giới hạn (vẫn <strong>0đ hoa hồng</strong> giao dịch).
            </p>
            <div className="flex flex-col gap-2 pt-1">
              {zaloHref && (
                <a href={zaloHref} target="_blank" rel="noreferrer"
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-sm shadow">
                  💬 Nhắn Zalo Liên Hệ Admin Ngay
                </a>
              )}
              {telHref && (
                <a href={telHref}
                  className="w-full py-3 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">
                  📞 Gọi Admin: {adminCt.phoneAdmin}
                </a>
              )}
              <Link href="/nang-cap-vip"
                className="w-full py-2.5 rounded-xl bg-purple-50 text-purple-800 font-extrabold text-xs border border-purple-200">
                📝 Hoặc gửi thông tin yêu cầu mở rộng cho Admin
              </Link>
              <button onClick={() => setPop(false)} className="w-full py-2 text-xs text-zinc-400 font-bold">
                Đóng lại
              </button>
            </div>
          </div>
        </div>
      )}

      <div>
        <span className="inline-block bg-yellow-300 text-purple-950 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full mb-1.5">
          💯 0đ Phí Sàn · 0đ Hoa Hồng
        </span>
        <h1 className="text-xl sm:text-2xl font-black text-purple-950">➕ Đăng Bán Miễn Phí Trên Chợ Chay</h1>
        <p className="text-xs text-zinc-500">Bán trực tiếp tới khách hàng, tự thoả thuận thanh toán &amp; báo phí giao hàng</p>
      </div>

      <div className="grid grid-cols-2 gap-2 bg-white p-1.5 rounded-2xl border border-purple-100">
        {[['product', '🛍️ Đăng Sản Phẩm Chay'], ['shop', '🏪 Hồ Sơ Nhà Hàng / Shop']].map(([k, l]) => (
          <button key={k} type="button" onClick={() => { setTab(k); setErr('') }}
            className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold ${tab === k ? 'bg-cta-gradient text-white shadow-sm' : 'text-zinc-600 hover:bg-purple-50'}`}>
            {l}
          </button>
        ))}
      </div>

      {err && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold px-4 py-3 rounded-xl">❌ {err}</div>}

      {/* TAB 1: PRODUCT */}
      {tab === 'product' && (
        reachedLimit ? (
          <div className="bg-white rounded-3xl border-2 border-purple-300 p-6 sm:p-8 text-center space-y-4 shadow-sm">
            <div className="text-5xl">⭐</div>
            <h2 className="font-black text-xl text-purple-950">Gian hàng đã đăng {prodCount}/{FREE_PRODUCT_LIMIT} sản phẩm miễn phí</h2>
            <p className="text-sm text-zinc-600 max-w-md mx-auto leading-relaxed">
              Để đăng nhiều hơn {FREE_PRODUCT_LIMIT} sản phẩm, vui lòng bấm nút bên dưới để <strong>liên hệ Admin</strong> mở gói VIP (hoặc xoá bớt sản phẩm cũ trong Kênh Nhà Hàng).
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              {zaloHref ? (
                <a href={zaloHref} target="_blank" rel="noreferrer" className="px-6 py-3 rounded-xl bg-blue-600 text-white font-black text-sm shadow">
                  💬 Liên hệ Admin (Zalo)
                </a>
              ) : (
                <Link href="/nang-cap-vip" className="px-6 py-3 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">
                  💬 Liên hệ Admin mở thêm sản phẩm
                </Link>
              )}
              {telHref && (
                <a href={telHref} className="px-5 py-3 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">
                  📞 Gọi Admin
                </a>
              )}
              <Link href="/dashboard?tab=products" className="px-5 py-3 rounded-xl bg-purple-50 text-purple-800 font-extrabold text-sm">
                Quản lý {prodCount} SP cũ
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={submitProduct} className="bg-white rounded-2xl border border-purple-100 p-4 sm:p-5 space-y-4 shadow-sm">
            {!shop && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-center justify-between gap-2">
                <span>💡 Mẹo: Tạo hồ sơ Nhà hàng để khách xem địa chỉ ghé lấy miễn phí &amp; số TK chuyển khoản.</span>
                <button type="button" onClick={() => setTab('shop')} className="font-black text-purple-700 underline flex-shrink-0">Tạo ngay →</button>
              </div>
            )}

            <ImagePicker value={pForm.images} onChange={v => setPForm(p => ({ ...p, images: v }))} max={5} folder="products" label="Ảnh sản phẩm *" />

            <div>
              <label className={lbl}>Tên sản phẩm chay *</label>
              <input value={pForm.name} onChange={e => setPForm(p => ({ ...p, name: e.target.value }))} required placeholder="VD: Bún Huế Chay, Chả Lụa Chay 500g..." className={inp} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={lbl}>Danh mục</label>
                <select value={pForm.category} onChange={e => setPForm(p => ({ ...p, category: e.target.value }))} className={inp}>
                  {PRODUCT_CATS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className={lbl}>Tỉnh / Thành phố *</label>
                <select value={pForm.province} onChange={e => setPForm(p => ({ ...p, province: e.target.value }))} required className={inp}>
                  <option value="">-- Chọn tỉnh thành --</option>
                  {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div><label className={lbl}>Giá bán (VNĐ)</label><input value={pForm.price} onChange={e => setPForm(p => ({ ...p, price: e.target.value }))} inputMode="numeric" placeholder="55000" className={inp} /></div>
              <div><label className={lbl}>Giá gốc</label><input value={pForm.originalPrice} onChange={e => setPForm(p => ({ ...p, originalPrice: e.target.value }))} inputMode="numeric" placeholder="65000" className={inp} /></div>
              <div><label className={lbl}>Đơn vị</label><input value={pForm.unit} onChange={e => setPForm(p => ({ ...p, unit: e.target.value }))} placeholder="phần, gói, hộp" className={inp} /></div>
            </div>

            <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-3.5 space-y-2.5">
              <label className={lbl + ' text-purple-900'}>🚚 Hình thức giao nhận hỗ trợ *</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SHIPPING_METHODS.map(m => {
                  const on = pForm.shippingMethods.includes(m.value)
                  return (
                    <button key={m.value} type="button" onClick={() => toggleShip(m.value)}
                      className={`p-3 rounded-xl border-2 text-left transition-all ${on ? 'border-purple-600 bg-white shadow-sm' : 'border-purple-100 bg-white/50 opacity-65'}`}>
                      <p className="text-xs font-extrabold text-purple-950">{m.icon} {m.label}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{m.desc}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label className={lbl}>SĐT / Zalo nhận đơn</label>
              <input value={pForm.shopPhone} onChange={e => setPForm(p => ({ ...p, shopPhone: e.target.value }))} inputMode="tel" placeholder="0901234567" className={inp} />
            </div>

            <div>
              <label className={lbl}>Mô tả sản phẩm</label>
              <textarea value={pForm.description} onChange={e => setPForm(p => ({ ...p, description: e.target.value }))} rows={4} placeholder="Thành phần thuần chay, bảo quản, hạn sử dụng..." className={inp + ' resize-none'} />
            </div>

            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-[11px] text-zinc-600 leading-relaxed">
              ⚖️ <strong>Cam kết:</strong> {PLATFORM_DISCLAIMER.short}{' '}
              <Link href="/quy-dinh" className="text-purple-700 font-bold underline">Xem quy định</Link>
            </div>

            <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-cta-gradient hover:opacity-95 disabled:opacity-40 text-white font-black text-sm shadow-md">
              {saving ? '⏳ Đang đăng...' : '🛍️ Đăng Sản Phẩm Miễn Phí'}
            </button>
          </form>
        )
      )}

      {/* TAB 2: SHOP */}
      {tab === 'shop' && (
        <form onSubmit={submitShop} className="bg-white rounded-2xl border border-purple-100 p-4 sm:p-5 space-y-4 shadow-sm">
          <ImagePicker value={sForm.images} onChange={v => setSForm(p => ({ ...p, images: v }))} max={1} folder="shops" label="Logo / Ảnh Nhà hàng - Shop" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2"><label className={lbl}>Tên Nhà hàng / Gian hàng *</label><input value={sForm.name} onChange={e => setSForm(p => ({ ...p, name: e.target.value }))} required placeholder="VD: Veggie Saigon" className={inp} /></div>
            <div><label className={lbl}>Mô hình</label><select value={sForm.type} onChange={e => setSForm(p => ({ ...p, type: e.target.value }))} className={inp}>{SHOP_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
            <div><label className={lbl}>Loại chay</label><select value={sForm.veganType} onChange={e => setSForm(p => ({ ...p, veganType: e.target.value }))} className={inp}>{VEGAN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
            <div className="sm:col-span-2"><label className={lbl}>Địa chỉ quán / nơi nhận hàng *</label><input value={sForm.address} onChange={e => setSForm(p => ({ ...p, address: e.target.value }))} required placeholder="76 Thủ Khoa Huân, Sơn Trà" className={inp} /></div>
            <div><label className={lbl}>Tỉnh / Thành phố *</label><select value={sForm.province} onChange={e => setSForm(p => ({ ...p, province: e.target.value }))} required className={inp}><option value="">-- Chọn tỉnh --</option>{PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
            <div><label className={lbl}>SĐT / Zalo *</label><input value={sForm.phone} onChange={e => setSForm(p => ({ ...p, phone: e.target.value }))} required inputMode="tel" placeholder="0901234567" className={inp} /></div>
            <div className="sm:col-span-2"><label className={lbl}>Giờ mở cửa</label><input value={sForm.hours} onChange={e => setSForm(p => ({ ...p, hours: e.target.value }))} placeholder="07:00 - 21:00" className={inp} /></div>
          </div>

          <div className="border-t border-purple-50 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <label className={lbl + ' mb-0'}>📋 Menu tham khảo tại nhà hàng (tuỳ chọn)</label>
              <button type="button" onClick={() => setSForm(p => ({ ...p, sampleMenu: [...p.sampleMenu, { name: '', price: '', category: 'Món chính' }] }))} className="text-xs font-extrabold text-purple-700">+ Thêm món</button>
            </div>
            {sForm.sampleMenu.map((m, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input value={m.name} onChange={e => setSForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) }))} placeholder="Tên món" className={inp + ' col-span-6'} />
                <input value={m.price} onChange={e => setSForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, price: e.target.value } : x) }))} placeholder="Giá" className={inp + ' col-span-3'} />
                <select value={m.category} onChange={e => setSForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, category: e.target.value } : x) }))} className={inp + ' col-span-3 px-2'}>{MENU_CATS.map(c => <option key={c}>{c}</option>)}</select>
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
    </div>
  )
}
