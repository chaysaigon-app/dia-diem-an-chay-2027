'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { getShopByUid, createProduct, createRestaurant, createRecipe } from '@/lib/db'
import { PROVINCES, PRODUCT_CATS, DELIVERY_MODES, RESTAURANT_TYPES, RECIPE_CATS, MENU_CATS } from '@/lib/constants'
import ImagePicker from '@/components/ImagePicker'

const inp = 'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-green-500'
const lbl = 'block text-xs font-bold text-gray-600 uppercase mb-1'

export default function DangBaiHubPage() {
  const { user, profile, loading } = useAuth()
  const [tab, setTab]   = useState('product') // product | restaurant | recipe
  const [shop, setShop] = useState(null)
  const [saving, setSaving] = useState(false)
  const [err, setErr]       = useState('')
  const [done, setDone]     = useState(null) // { href, title }

  // 1. Product form
  const [pForm, setPForm] = useState({
    name: '', category: 'food', price: '', originalPrice: '', unit: '',
    shippingFee: '0', deliveryMode: 'both', province: '', description: '',
    tags: '', sellerPhone: '', images: [], isVegan: true,
  })
  // 2. Restaurant form (1-screen, NO lat/lng required!)
  const [rForm, setRForm] = useState({
    name: '', address: '', province: '', phone: '', zalo: '', hours: '07:00 - 21:00',
    type: 'thuần chay', priceRange: '2', description: '', facebookPage: '',
    images: [], menuPhotos: [],
    sampleMenu: [{ name: '', price: '', category: 'Món chính' }],
  })
  // 3. Recipe form
  const [cForm, setCForm] = useState({
    title: '', subtitle: '', category: 'com-bun-chao', cookTime: '30 phút',
    ingredients: '', steps: '', tips: '', tags: '', images: [],
  })

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab')
    if (['product', 'restaurant', 'recipe'].includes(t)) setTab(t)
  }, [])

  useEffect(() => {
    if (!user) return
    getShopByUid(user.uid).then(s => {
      setShop(s)
      if (s) setPForm(p => ({ ...p, province: p.province || s.province || '', sellerPhone: p.sellerPhone || s.phone || '' }))
    }).catch(() => {})
  }, [user])

  if (loading) return <div className="p-10 text-center text-gray-400">⏳ Đang tải...</div>
  if (!user) return (
    <div className="max-w-md mx-auto p-6 mt-8 bg-white rounded-3xl border border-green-100 text-center space-y-3">
      <div className="text-4xl">🔒</div>
      <h1 className="font-black text-lg">Đăng nhập để đăng bài</h1>
      <p className="text-sm text-gray-500">Đăng sản phẩm chay, thêm quán chay hoặc chia sẻ công thức nấu chay miễn phí.</p>
      <Link href="/dang-nhap" className="inline-block bg-green-600 text-white font-extrabold text-sm px-6 py-2.5 rounded-full">
        Đăng nhập ngay
      </Link>
    </div>
  )

  async function submitProduct(e) {
    e.preventDefault(); setErr('')
    if (!pForm.name.trim()) return setErr('Vui lòng nhập tên sản phẩm')
    if (!pForm.images.length) return setErr('Vui lòng tải lên ít nhất 1 ảnh sản phẩm')
    if (!pForm.province) return setErr('Vui lòng chọn tỉnh / thành phố')
    setSaving(true)
    try {
      const id = await createProduct(user.uid, shop, {
        ...pForm,
        sellerName: shop?.name || profile?.displayName || user.displayName || 'Người bán',
        sellerPhone: pForm.sellerPhone || shop?.phone || profile?.phone || '',
      }, true)
      setDone({ href: `/san-pham/${id}`, title: 'Đăng sản phẩm chay thành công!' })
    } catch (ex) { setErr(ex.message) }
    setSaving(false)
  }

  async function submitRestaurant(e) {
    e.preventDefault(); setErr('')
    if (!rForm.name.trim() || !rForm.address.trim() || !rForm.province) {
      return setErr('Vui lòng nhập tên quán, địa chỉ và tỉnh thành')
    }
    setSaving(true)
    try {
      const res = await createRestaurant({
        ...rForm,
        sampleMenu: rForm.sampleMenu
          .filter(m => m.name.trim())
          .map(m => ({ name: m.name.trim(), price: parseInt(String(m.price).replace(/\D/g, '')) || 0, category: m.category || 'Món chính' })),
      }, user.uid)
      setDone({ href: `/quan-an/${res.slug}`, title: 'Thêm quán chay thành công!' })
    } catch (ex) { setErr(ex.message) }
    setSaving(false)
  }

  async function submitRecipe(e) {
    e.preventDefault(); setErr('')
    if (!cForm.title.trim()) return setErr('Vui lòng nhập tên món chay')
    if (!cForm.ingredients.trim() || !cForm.steps.trim()) return setErr('Vui lòng nhập nguyên liệu và các bước nấu')
    setSaving(true)
    try {
      const slug = await createRecipe(user.uid, profile?.displayName || user.displayName, cForm)
      setDone({ href: `/mon-chay/${slug}`, title: 'Chia sẻ công thức món chay thành công!' })
    } catch (ex) { setErr(ex.message) }
    setSaving(false)
  }

  if (done) return (
    <div className="max-w-md mx-auto p-8 mt-8 bg-white rounded-3xl border border-green-100 text-center space-y-4">
      <div className="text-5xl">🎉</div>
      <h2 className="font-black text-xl text-green-700">{done.title}</h2>
      <div className="flex flex-col gap-2">
        <Link href={done.href} className="w-full py-3 rounded-xl bg-green-600 text-white font-black text-sm">Xem bài vừa đăng →</Link>
        <button onClick={() => setDone(null)} className="w-full py-2.5 rounded-xl bg-gray-100 text-gray-700 font-bold text-sm">Đăng bài khác</button>
      </div>
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-gray-900">➕ Đăng Bài Lên Cộng Đồng</h1>
        <p className="text-xs text-gray-500">Chọn 1 trong 3 mục bên dưới — đăng nhanh trên 1 màn hình</p>
      </div>

      {/* 3 Pillar Tabs */}
      <div className="grid grid-cols-3 gap-2 bg-white p-1.5 rounded-2xl border border-green-100">
        {[
          ['product', '🛒 Sản phẩm chay'],
          ['restaurant', '🍽️ Quán chay'],
          ['recipe', '🍳 Món chay'],
        ].map(([k, l]) => (
          <button key={k} type="button" onClick={() => { setTab(k); setErr('') }}
            className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${tab === k ? 'bg-green-600 text-white shadow-sm' : 'text-gray-600 hover:bg-green-50'}`}>
            {l}
          </button>
        ))}
      </div>

      {err && <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold px-4 py-3 rounded-xl">❌ {err}</div>}

      {/* TAB 1: SẢN PHẨM CHAY */}
      {tab === 'product' && (
        <form onSubmit={submitProduct} className="bg-white rounded-2xl border border-green-100 p-4 sm:p-5 space-y-4">
          {!shop && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-center justify-between gap-2">
              <span>💡 Mẹo: Thiết lập gian hàng để có trang <strong>/shop/ten-shop</strong> và nhận chuyển khoản tự động.</span>
              <Link href="/dashboard?tab=shop" className="font-black text-amber-800 underline flex-shrink-0">Tạo shop →</Link>
            </div>
          )}
          <ImagePicker value={pForm.images} onChange={v => setPForm(p => ({ ...p, images: v }))} max={5} folder="products" label="Ảnh sản phẩm *" />
          <div>
            <label className={lbl}>Tên sản phẩm *</label>
            <input value={pForm.name} onChange={e => setPForm(p => ({ ...p, name: e.target.value }))} required placeholder="VD: Chả lụa chay lá chuối 500g" className={inp} />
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
            <div>
              <label className={lbl}>Giá bán (VNĐ)</label>
              <input value={pForm.price} onChange={e => setPForm(p => ({ ...p, price: e.target.value }))} inputMode="numeric" placeholder="65000 (0=Thoả thuận)" className={inp} />
            </div>
            <div>
              <label className={lbl}>Giá gốc</label>
              <input value={pForm.originalPrice} onChange={e => setPForm(p => ({ ...p, originalPrice: e.target.value }))} inputMode="numeric" placeholder="75000" className={inp} />
            </div>
            <div>
              <label className={lbl}>Đơn vị</label>
              <input value={pForm.unit} onChange={e => setPForm(p => ({ ...p, unit: e.target.value }))} placeholder="gói, chai, hộp..." className={inp} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className={lbl}>Giao hàng</label>
              <select value={pForm.deliveryMode} onChange={e => setPForm(p => ({ ...p, deliveryMode: e.target.value }))} className={inp}>
                {DELIVERY_MODES.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Phí ship (0=Miễn phí)</label>
              <input value={pForm.shippingFee} onChange={e => setPForm(p => ({ ...p, shippingFee: e.target.value }))} inputMode="numeric" placeholder="0" className={inp} />
            </div>
            <div>
              <label className={lbl}>SĐT / Zalo bán hàng</label>
              <input value={pForm.sellerPhone} onChange={e => setPForm(p => ({ ...p, sellerPhone: e.target.value }))} inputMode="tel" placeholder="0901234567" className={inp} />
            </div>
          </div>
          <div>
            <label className={lbl}>Mô tả sản phẩm</label>
            <textarea value={pForm.description} onChange={e => setPForm(p => ({ ...p, description: e.target.value }))} rows={4} placeholder="Thành phần thuần chay, hạn sử dụng, cách bảo quản..." className={inp + ' resize-none'} />
          </div>
          <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white font-black text-sm">
            {saving ? '⏳ Đang đăng...' : '🛒 Đăng sản phẩm chay'}
          </button>
        </form>
      )}

      {/* TAB 2: QUÁN CHAY */}
      {tab === 'restaurant' && (
        <form onSubmit={submitRestaurant} className="bg-white rounded-2xl border border-green-100 p-4 sm:p-5 space-y-4">
          <ImagePicker value={rForm.images} onChange={v => setRForm(p => ({ ...p, images: v }))} max={4} folder="restaurants" label="Ảnh quán / món ăn" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className={lbl}>Tên quán chay *</label>
              <input value={rForm.name} onChange={e => setRForm(p => ({ ...p, name: e.target.value }))} required placeholder="VD: Quán Chay Bình An" className={inp} />
            </div>
            <div className="sm:col-span-2">
              <label className={lbl}>Địa chỉ chi tiết *</label>
              <input value={rForm.address} onChange={e => setRForm(p => ({ ...p, address: e.target.value }))} required placeholder="76 Thủ Khoa Huân, Sơn Trà" className={inp} />
              <p className="text-[11px] text-gray-400 mt-1">Không cần nhập toạ độ — hệ thống tự tạo nút Chỉ đường Google Maps từ địa chỉ.</p>
            </div>
            <div>
              <label className={lbl}>Tỉnh / Thành phố *</label>
              <select value={rForm.province} onChange={e => setRForm(p => ({ ...p, province: e.target.value }))} required className={inp}>
                <option value="">-- Chọn tỉnh thành --</option>
                {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Loại hình chay</label>
              <select value={rForm.type} onChange={e => setRForm(p => ({ ...p, type: e.target.value }))} className={inp}>
                {RESTAURANT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Số điện thoại / Zalo</label>
              <input value={rForm.phone} onChange={e => setRForm(p => ({ ...p, phone: e.target.value }))} inputMode="tel" placeholder="0901234567" className={inp} />
            </div>
            <div>
              <label className={lbl}>Giờ mở cửa</label>
              <input value={rForm.hours} onChange={e => setRForm(p => ({ ...p, hours: e.target.value }))} placeholder="07:00 - 21:00" className={inp} />
            </div>
          </div>

          {/* Menu tham khảo */}
          <div className="border-t border-gray-100 pt-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className={lbl + ' mb-0'}>📋 Menu tham khảo (món tiêu biểu)</label>
              <button type="button" onClick={() => setRForm(p => ({ ...p, sampleMenu: [...p.sampleMenu, { name: '', price: '', category: 'Món chính' }] }))}
                className="text-xs font-extrabold text-green-700 hover:underline">+ Thêm món</button>
            </div>
            {rForm.sampleMenu.map((m, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input value={m.name} onChange={e => setRForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) }))}
                  placeholder="Tên món (VD: Phở chay)" className={inp + ' col-span-6'} />
                <input value={m.price} onChange={e => setRForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, price: e.target.value } : x) }))}
                  placeholder="Giá (45000)" inputMode="numeric" className={inp + ' col-span-3'} />
                <select value={m.category} onChange={e => setRForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, category: e.target.value } : x) }))}
                  className={inp + ' col-span-3 px-2'}>
                  {MENU_CATS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            ))}
          </div>

          <ImagePicker value={rForm.menuPhotos} onChange={v => setRForm(p => ({ ...p, menuPhotos: v }))} max={4} folder="menus" label="Ảnh chụp tờ menu thực tế (tuỳ chọn)" />

          <div>
            <label className={lbl}>Giới thiệu quán</label>
            <textarea value={rForm.description} onChange={e => setRForm(p => ({ ...p, description: e.target.value }))} rows={3} placeholder="Không gian, món ngon nổi bật..." className={inp + ' resize-none'} />
          </div>
          <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white font-black text-sm">
            {saving ? '⏳ Đang lưu...' : '🍽️ Đăng quán chay'}
          </button>
        </form>
      )}

      {/* TAB 3: MÓN CHAY / CÔNG THỨC */}
      {tab === 'recipe' && (
        <form onSubmit={submitRecipe} className="bg-white rounded-2xl border border-green-100 p-4 sm:p-5 space-y-4">
          <ImagePicker value={cForm.images} onChange={v => setCForm(p => ({ ...p, images: v }))} max={4} folder="recipes" label="Ảnh món ăn thành phẩm" />
          <div>
            <label className={lbl}>Tên món chay *</label>
            <input value={cForm.title} onChange={e => setCForm(p => ({ ...p, title: e.target.value }))} required placeholder="VD: Bún Huế Chay Nước Dùng Rau Củ" className={inp} />
          </div>
          <div>
            <label className={lbl}>Mô tả ngắn</label>
            <input value={cForm.subtitle} onChange={e => setCForm(p => ({ ...p, subtitle: e.target.value }))} placeholder="Thuần chay không ngũ vị tân, nước dùng ngọt thanh..." className={inp} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Nhóm món</label>
              <select value={cForm.category} onChange={e => setCForm(p => ({ ...p, category: e.target.value }))} className={inp}>
                {RECIPE_CATS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Thời gian nấu</label>
              <input value={cForm.cookTime} onChange={e => setCForm(p => ({ ...p, cookTime: e.target.value }))} placeholder="30 phút" className={inp} />
            </div>
          </div>
          <div>
            <label className={lbl}>Nguyên liệu (mỗi dòng 1 nguyên liệu) *</label>
            <textarea value={cForm.ingredients} onChange={e => setCForm(p => ({ ...p, ingredients: e.target.value }))} rows={5} required
              placeholder={'2 bìa đậu hũ trắng\n200g nấm đùi gà\n2 muỗng nước tương chay\n1 củ cà rốt'} className={inp} />
          </div>
          <div>
            <label className={lbl}>Các bước làm (mỗi dòng 1 bước) *</label>
            <textarea value={cForm.steps} onChange={e => setCForm(p => ({ ...p, steps: e.target.value }))} rows={5} required
              placeholder={'Sơ chế nấm và rau củ, rửa sạch cắt miếng vừa ăn.\nPhi thơm gừng/sả, xào săn nấm với nước tương.\nNấu nước dùng 30 phút rồi nêm vừa ăn.'} className={inp} />
          </div>
          <div>
            <label className={lbl}>Mẹo nhỏ (tuỳ chọn)</label>
            <input value={cForm.tips} onChange={e => setCForm(p => ({ ...p, tips: e.target.value }))} placeholder="VD: Nướng sơ gừng giúp nước dùng thơm hơn..." className={inp} />
          </div>
          <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white font-black text-sm">
            {saving ? '⏳ Đang đăng...' : '🍳 Chia sẻ công thức món chay'}
          </button>
        </form>
      )}
    </div>
  )
}
