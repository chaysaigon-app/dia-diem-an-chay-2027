'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import {
  getMyShop, saveShopProfile, listProducts, updateProduct, deleteProduct,
  listOrdersBySeller, listOrdersByBuyer, sendShippingQuote, buyerConfirmShippingQuote,
  updateOrderStatus, completeOrder, cancelOrder, createProduct, parseBulkFile, getAdminContact,
} from '@/lib/db'
import {
  PROVINCES, SHOP_TYPES, VEGAN_TYPES, MENU_CATS, ORDER_STATUS, PAYMENT_MAP,
  CANCEL_REASONS_BUYER, CANCEL_REASONS_SELLER, FREE_PRODUCT_LIMIT, MIN_PRODUCT_PRICE,
  isUserVip, fmtVnd, fmtMoney, fmtDate, slugify, buildZalo, buildTel, getSaleInfo,
} from '@/lib/constants'
import ImagePicker from '@/components/ImagePicker'

const inp = 'w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-600'

const ORDER_FILTER_TABS = [
  { key: 'all',       label: 'Tất cả' },
  { key: 'pending',   label: 'Chờ xác nhận' },
  { key: 'quoted',    label: 'Báo phí ship' },
  { key: 'preparing', label: 'Chuẩn bị' },
  { key: 'shipping',  label: 'Đang giao' },
  { key: 'completed', label: 'Hoàn thành' },
  { key: 'cancelled', label: 'Đã huỷ' },
]

export default function DashboardPage() {
  const router = useRouter()
  const { user, profile, loading, updateMyProfile, resetPassword, logout } = useAuth()
  const [tab, setTab]                 = useState('buying') // buying | selling | products | shop | account
  const [buyFilter, setBuyFilter]     = useState('all')
  const [sellFilter, setSellFilter]   = useState('all')
  const [shop, setShop]               = useState(null)
  const [buyOrders, setBuyOrders]     = useState([])
  const [sellOrders, setSellOrders]   = useState([])
  const [products, setProducts]       = useState([])
  const [msg, setMsg]                 = useState('')
  const [quoteInputs, setQuoteInputs] = useState({})
  const [quotingId, setQuotingId]     = useState('')
  const [adminCt, setAdminCt]         = useState({ zaloAdmin: '', phoneAdmin: '' })
  const [showVipPop, setShowVipPop]   = useState(false)

  // Cancel Order Modal: { order, role: 'buyer' | 'seller' }
  const [cancelModal, setCancelModal] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelBusy, setCancelBusy]   = useState(false)

  // Inline Edit Price Modal for product
  const [priceEdit, setPriceEdit]     = useState(null) // { id, name, price }

  // Personal Account Form (Shopee-style)
  const [accForm, setAccForm]         = useState({ displayName: '', phone: '', zalo: '', defaultAddress: '', avatar: [] })
  const [savingAcc, setSavingAcc]     = useState(false)

  // Shop Form
  const [sForm, setSForm] = useState({
    name: '', slug: '', type: 'restaurant', veganType: 'thuần chay', bio: '',
    phone: '', zalo: '', facebook: '', province: '', address: '', hours: '07:00 - 21:00',
    pickupAvailable: true, deliveryAvailable: true,
    bankName: '', bankAccount: '', bankOwner: '',
    logo: [], cover: [], menuPhotos: [], spaceImages: [], sampleMenu: [],
  })
  const [savingShop, setSavingShop] = useState(false)

  // Bulk Import
  const [showImport, setShowImport] = useState(false)
  const [bulkText, setBulkText]     = useState('')
  const [bulkFile, setBulkFile]     = useState(null)
  const [bulkBusy, setBulkBusy]     = useState(false)
  const [bulkRes, setBulkRes]       = useState('')

  const vip = isUserVip(profile)
  const remainingFree = Math.max(0, FREE_PRODUCT_LIMIT - products.length)

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab')
    if (t === 'orders') setTab('selling')
    else if (['buying', 'selling', 'products', 'shop', 'account'].includes(t)) setTab(t)
    else if (t === 'import') { setTab('products'); setShowImport(true) }
  }, [])

  async function loadAll() {
    if (!user) return
    const [s, bo, so, p, ct] = await Promise.all([
      getMyShop(user.uid).catch(() => null),
      listOrdersByBuyer(user.uid).catch(() => []),
      listOrdersBySeller(user.uid).catch(() => []),
      listProducts({ sellerId: user.uid, status: 'all', pageSize: 100 }).then(r => r.items).catch(() => []),
      getAdminContact().catch(() => ({ zaloAdmin: '', phoneAdmin: '' })),
    ])
    setShop(s); setBuyOrders(bo); setSellOrders(so); setProducts(p); setAdminCt(ct)
    if (s) {
      setSForm({
        name: s.name || '', slug: s.slug || '', type: s.type || 'restaurant', veganType: s.veganType || 'thuần chay',
        bio: s.bio || '', phone: s.phone || '', zalo: s.zalo || '', facebook: s.facebook || '',
        province: s.province || '', address: s.address || '', hours: s.hours || '',
        pickupAvailable: s.pickupAvailable !== false, deliveryAvailable: s.deliveryAvailable !== false,
        bankName: s.bankName || '', bankAccount: s.bankAccount || '', bankOwner: s.bankOwner || '',
        logo: s.logo ? [s.logo] : [], cover: s.cover ? [s.cover] : [],
        menuPhotos: s.menuPhotos || [], spaceImages: s.spaceImages || [], sampleMenu: s.sampleMenu || [],
      })
    } else if (profile) {
      setSForm(f => ({ ...f, name: profile.displayName || '', slug: slugify(profile.displayName || ''), phone: profile.phone || '' }))
    }
    if (profile) {
      setAccForm({
        displayName: profile.displayName || user.displayName || '',
        phone: profile.phone || '',
        zalo: profile.zalo || profile.phone || '',
        defaultAddress: profile.defaultAddress || '',
        avatar: profile.photoURL ? [profile.photoURL] : [],
      })
    }
  }
  useEffect(() => { loadAll() }, [user, profile])

  const flash = m => { setMsg(m); setTimeout(() => setMsg(''), 4500) }

  if (loading) return <div className="p-10 text-center text-zinc-400">⏳ Đang tải khu vực thành viên...</div>
  if (!user) return (
    <div className="max-w-md mx-auto p-8 mt-8 bg-white rounded-3xl text-center space-y-3 border border-purple-100 shadow-sm">
      <div className="text-4xl">👤</div>
      <p className="font-black text-lg text-purple-950">Đăng nhập vào Khu Vực Thành Viên</p>
      <p className="text-xs text-zinc-500">Xem lịch sử mua hàng, tổng tiền đã mua, đơn bán &amp; doanh thu của bạn.</p>
      <div className="flex gap-2 justify-center pt-1">
        <Link href="/dang-nhap?redirect=/dashboard" className="bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-full">Đăng nhập</Link>
        <Link href="/dang-ky?redirect=/dashboard" className="bg-purple-50 text-purple-800 border border-purple-200 font-extrabold text-sm px-5 py-2.5 rounded-full">Đăng ký</Link>
      </div>
    </div>
  )

  // ── Financial & Order Analytics (Shopee Member + Seller KPIs) ──
  const totalSpent = buyOrders
    .filter(o => o.status === 'completed')
    .reduce((sum, o) => sum + (Number(o.totalVnd) || 0), 0)
  const buyingActiveCount = buyOrders.filter(o => ['pending', 'quoted', 'preparing', 'shipping'].includes(o.status)).length
  const buyingQuotedCount = buyOrders.filter(o => o.status === 'quoted').length
  const buyingCompletedCount = buyOrders.filter(o => o.status === 'completed').length

  const totalRevenue = sellOrders
    .filter(o => o.status === 'completed')
    .reduce((sum, o) => sum + (Number(o.totalVnd) || 0), 0)
  const pendingRevenue = sellOrders
    .filter(o => ['pending', 'quoted', 'preparing', 'shipping'].includes(o.status))
    .reduce((sum, o) => sum + (Number(o.totalVnd) || 0), 0)
  const sellingActiveCount = sellOrders.filter(o => ['pending', 'quoted', 'preparing', 'shipping'].includes(o.status)).length
  const sellingCompletedCount = sellOrders.filter(o => o.status === 'completed').length

  const filteredBuy  = buyFilter === 'all'  ? buyOrders  : buyOrders.filter(o => o.status === buyFilter)
  const filteredSell = sellFilter === 'all' ? sellOrders : sellOrders.filter(o => o.status === sellFilter)

  function setQ(oid, field, val) {
    setQuoteInputs(prev => ({ ...prev, [oid]: { ...(prev[oid] || { fee: '', note: '' }), [field]: val } }))
  }

  async function handleSendQuote(o) {
    const q = quoteInputs[o.id] || { fee: o.shippingFee ?? '', note: o.shippingQuoteNote || '' }
    if (q.fee === '' || q.fee === undefined) return alert('Vui lòng nhập phí giao hàng (nhập 0 nếu miễn phí ship)')
    setQuotingId(o.id)
    try {
      await sendShippingQuote(o.id, o.subtotal, q.fee, q.note)
      flash(`✅ Đã gửi báo giá phí ship ${fmtMoney(q.fee)} cho đơn #${o.orderCode} — Chờ khách xác nhận!`)
      await loadAll()
    } catch (ex) { alert('Lỗi: ' + ex.message) }
    setQuotingId('')
  }

  function openCancel(order, role) {
    const presets = role === 'buyer' ? CANCEL_REASONS_BUYER : CANCEL_REASONS_SELLER
    setCancelReason(presets[0])
    setCancelModal({ order, role })
  }

  async function confirmCancel() {
    if (!cancelModal) return
    setCancelBusy(true)
    try {
      await cancelOrder(cancelModal.order.id, cancelReason, cancelModal.role)
      flash(`❌ Đã huỷ đơn #${cancelModal.order.orderCode}`)
      setCancelModal(null)
      await loadAll()
    } catch (ex) { alert('Lỗi huỷ đơn: ' + ex.message) }
    setCancelBusy(false)
  }

  async function handleComplete(order, actor) {
    if (!confirm(`Xác nhận hoàn thành đơn #${order.orderCode} (${fmtMoney(order.totalVnd)})?`)) return
    await completeOrder(order, actor)
    flash(`🎉 Đơn #${order.orderCode} đã hoàn thành! Đã cập nhật doanh thu & lịch sử.`)
    await loadAll()
  }

  async function handleSaveAccount(e) {
    e.preventDefault(); setSavingAcc(true)
    try {
      await updateMyProfile({
        displayName: accForm.displayName.trim(),
        phone: accForm.phone.trim(),
        zalo: accForm.zalo.trim() || accForm.phone.trim(),
        defaultAddress: accForm.defaultAddress.trim(),
        photoURL: accForm.avatar[0] || '',
      })
      flash('✅ Đã lưu thông tin tài khoản cá nhân!')
    } catch (ex) { flash('❌ ' + ex.message) }
    setSavingAcc(false)
  }

  async function handleSaveShop(e) {
    e.preventDefault(); setSavingShop(true)
    try {
      const saved = await saveShopProfile(shop?.id || user.uid, user.uid, { ...sForm, logo: sForm.logo[0] || '', cover: sForm.cover[0] || '' })
      setShop(saved); flash('✅ Đã lưu hồ sơ Nhà hàng & Gian hàng!')
    } catch (ex) { flash('❌ ' + ex.message) }
    setSavingShop(false)
  }

  async function handleSavePrice(e) {
    e.preventDefault()
    const p  = parseInt(String(priceEdit.price || 0).replace(/\D/g, '')) || 0
    const sp = parseInt(String(priceEdit.salePrice || 0).replace(/\D/g, '')) || 0
    if (p < MIN_PRODUCT_PRICE) return alert(`Giá bán bắt buộc tối thiểu ${fmtMoney(MIN_PRODUCT_PRICE)}`)
    if (sp > 0 && sp < MIN_PRODUCT_PRICE) return alert(`Giá khuyến mãi tối thiểu ${fmtMoney(MIN_PRODUCT_PRICE)} (hoặc để trống để tắt giảm giá)`)
    if (sp >= p) return alert('Giá khuyến mãi phải nhỏ hơn Giá bán thường')
    await updateProduct(priceEdit.id, { price: p, salePrice: sp })
    setPriceEdit(null); flash('✅ Đã cập nhật giá bán & khuyến mãi'); loadAll()
  }

  async function handleBulkImport() {
    setBulkBusy(true); setBulkRes('')
    try {
      const rows = await parseBulkFile(bulkFile || bulkText)
      const maxCanAdd = vip ? rows.length : Math.max(0, FREE_PRODUCT_LIMIT - products.length)
      if (!vip && maxCanAdd === 0) {
        setShowVipPop(true)
        setBulkRes(`Bạn đã đạt ${FREE_PRODUCT_LIMIT} sản phẩm miễn phí — hãy liên hệ Admin để mở không giới hạn.`)
        setBulkBusy(false); return
      }
      let ok = 0, skippedPrice = 0, fail = 0
      for (const row of rows.slice(0, maxCanAdd)) {
        const name = row.name || row.ten || row['tên']
        const priceNum = parseInt(String(row.price || row.gia || row['giá'] || 0).replace(/\D/g, '')) || 0
        if (!name) { fail++; continue }
        if (priceNum < MIN_PRODUCT_PRICE) { skippedPrice++; continue }
        await createProduct(user.uid, shop, {
          name, description: row.description || row.moTa || '', category: row.category || 'food',
          unit: row.unit || row.donVi || '', price: priceNum,
          salePrice: row.salePrice || row.giaKhuyenMai || row['giá khuyến mãi'] || 0,
          province: row.province || shop?.province || 'Chưa phân loại',
          images: row.images ? (Array.isArray(row.images) ? row.images : [String(row.images)]) : [],
        }, true, vip)
        ok++
      }
      const notes = []
      if (skippedPrice) notes.push(`bỏ qua ${skippedPrice} dòng thiếu giá (<1.000đ)`)
      if (fail) notes.push(`bỏ qua ${fail} dòng thiếu tên`)
      if (!vip && rows.length > maxCanAdd) notes.push(`giới hạn ${FREE_PRODUCT_LIMIT} SP miễn phí`)
      setBulkRes(`✅ Đã nhập ${ok} sản phẩm${notes.length ? ` (${notes.join(', ')})` : ''}`)
      setBulkText(''); setBulkFile(null); loadAll()
    } catch (ex) { setBulkRes('❌ ' + ex.message) }
    setBulkBusy(false)
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      {/* POPUP VIP (>10 SP) */}
      {showVipPop && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setShowVipPop(false)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="text-5xl">⭐</div>
            <h3 className="font-black text-lg text-purple-950">Mở đăng không giới hạn (&gt;{FREE_PRODUCT_LIMIT} sản phẩm)</h3>
            <p className="text-sm text-zinc-600">Bấm liên hệ Admin bên dưới để kích hoạt VIP cho gian hàng của bạn (vẫn miễn phí 0đ hoa hồng giao dịch).</p>
            <div className="flex flex-col gap-2">
              {(adminCt.zaloAdmin?.startsWith('http') ? adminCt.zaloAdmin : buildZalo(adminCt.zaloAdmin || adminCt.phoneAdmin)) && (
                <a href={adminCt.zaloAdmin?.startsWith('http') ? adminCt.zaloAdmin : buildZalo(adminCt.zaloAdmin || adminCt.phoneAdmin)} target="_blank" rel="noreferrer"
                  className="w-full py-3 rounded-xl bg-blue-600 text-white font-black text-sm">💬 Nhắn Zalo Admin</a>
              )}
              {buildTel(adminCt.phoneAdmin || adminCt.zaloAdmin) && (
                <a href={buildTel(adminCt.phoneAdmin || adminCt.zaloAdmin)} className="w-full py-3 rounded-xl bg-cta-gradient text-white font-black text-sm">
                  📞 Gọi Admin: {adminCt.phoneAdmin}
                </a>
              )}
              <Link href="/nang-cap-vip" className="w-full py-2.5 rounded-xl bg-purple-50 text-purple-800 font-bold text-xs">📝 Gửi yêu cầu trực tuyến</Link>
              <button onClick={() => setShowVipPop(false)} className="text-xs text-zinc-400 font-bold pt-1">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL ORDER MODAL WITH REASONS */}
      {cancelModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setCancelModal(null)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-3.5 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-black text-base text-rose-700">❌ Xác nhận huỷ đơn #{cancelModal.order.orderCode}</h3>
            <p className="text-xs text-zinc-500">Chọn lý do huỷ (hiển thị cho bên còn lại):</p>
            <div className="space-y-1.5">
              {(cancelModal.role === 'buyer' ? CANCEL_REASONS_BUYER : CANCEL_REASONS_SELLER).map(r => (
                <label key={r} className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${cancelReason === r ? 'border-rose-500 bg-rose-50 font-bold text-rose-900' : 'border-zinc-200'}`}>
                  <input type="radio" name="cancelReason" checked={cancelReason === r} onChange={() => setCancelReason(r)} />
                  <span>{r}</span>
                </label>
              ))}
            </div>
            <input value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="Hoặc nhập lý do khác..."
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs" />
            <div className="flex gap-2 pt-1">
              <button onClick={confirmCancel} disabled={cancelBusy} className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-black text-xs">
                {cancelBusy ? '⏳ Đang huỷ...' : 'Xác nhận huỷ đơn'}
              </button>
              <button onClick={() => setCancelModal(null)} className="px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-700 font-bold text-xs">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* INLINE EDIT PRICE + SALE PRICE MODAL */}
      {priceEdit && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setPriceEdit(null)}>
          <form onSubmit={handleSavePrice} onClick={e => e.stopPropagation()} className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3 shadow-2xl">
            <h3 className="font-black text-base text-purple-950">💰 Cập nhật giá &amp; khuyến mãi</h3>
            <p className="text-xs text-zinc-500 line-clamp-1">{priceEdit.name}</p>
            <div>
              <label className="block text-[11px] font-bold text-zinc-500 mb-1">Giá bán thường (VNĐ) *</label>
              <input type="number" min={MIN_PRODUCT_PRICE} required value={priceEdit.price}
                onChange={e => setPriceEdit(p => ({ ...p, price: e.target.value }))}
                placeholder="VD: 65000" className={inp + ' font-bold'} />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-500 mb-1">Giá khuyến mãi (để trống = không giảm giá)</label>
              <input type="number" min="0" value={priceEdit.salePrice}
                onChange={e => setPriceEdit(p => ({ ...p, salePrice: e.target.value }))}
                placeholder="VD: 55000 (nhỏ hơn giá bán)" className={inp + ' font-black text-rose-600'} />
            </div>
            {Number(priceEdit.salePrice) >= MIN_PRODUCT_PRICE && Number(priceEdit.salePrice) < Number(priceEdit.price) && (
              <div className="bg-purple-50 rounded-xl px-3 py-2 text-xs flex items-center gap-2">
                <span className="font-black text-rose-600">{fmtMoney(priceEdit.salePrice)}</span>
                <span className="text-zinc-400 line-through">{fmtMoney(priceEdit.price)}</span>
                <span className="bg-yellow-300 text-rose-600 text-[10px] font-black px-1.5 py-0.5 rounded">
                  -{Math.round((1 - Number(priceEdit.salePrice) / Number(priceEdit.price)) * 100)}%
                </span>
              </div>
            )}
            <div className="flex gap-2 pt-1">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-cta-gradient text-white font-black text-xs">Lưu giá</button>
              <button type="button" onClick={() => setPriceEdit(null)} className="px-4 py-2.5 rounded-xl bg-zinc-100 font-bold text-xs">Huỷ</button>
            </div>
          </form>
        </div>
      )}

      {/* ── SHOPEE MEMBER PROFILE HEADER ── */}
      <div className="bg-mall-gradient text-white rounded-3xl p-5 shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white/20 border-2 border-white/40 overflow-hidden flex items-center justify-center text-2xl font-black flex-shrink-0">
              {profile?.photoURL ? <img src={profile.photoURL} alt="" className="w-full h-full object-cover" /> : (profile?.displayName || user.email || 'U')[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black truncate">{profile?.displayName || user.displayName || user.email}</h1>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-yellow-400 text-purple-950">
                  {vip ? '⭐ VIP Member' : '💯 Miễn phí 0đ phí'}
                </span>
              </div>
              <p className="text-xs text-purple-100/85 truncate">{user.email}{profile?.phone ? ` · 📞 ${profile.phone}` : ''}</p>
              {shop?.name && <p className="text-xs text-yellow-200 font-bold mt-0.5">🏪 Gian hàng: {shop.name}</p>}
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            {shop?.slug && <Link href={`/shop/${shop.slug}`} className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3.5 py-2 rounded-full">🏪 Xem Shop →</Link>}
            <Link href="/dang-bai" className="bg-yellow-400 hover:bg-yellow-300 text-purple-950 text-xs font-black px-4 py-2 rounded-full">+ Đăng Bán 0đ</Link>
          </div>
        </div>

        {/* 4 FINANCIAL & ORDER SUMMARY CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button onClick={() => setTab('selling')} className="text-left bg-white/12 hover:bg-white/20 backdrop-blur rounded-2xl p-3.5 border border-white/15 transition-colors">
            <p className="text-[11px] text-purple-100 font-semibold">💰 Doanh thu bán hàng</p>
            <p className="text-lg sm:text-xl font-black text-yellow-300 mt-0.5">{fmtMoney(totalRevenue)}</p>
            <p className="text-[10px] text-purple-100/80 mt-0.5">{sellingCompletedCount} đơn hoàn thành</p>
          </button>

          <button onClick={() => setTab('buying')} className="text-left bg-white/12 hover:bg-white/20 backdrop-blur rounded-2xl p-3.5 border border-white/15 transition-colors">
            <p className="text-[11px] text-purple-100 font-semibold">🛍️ Số tiền đã mua</p>
            <p className="text-lg sm:text-xl font-black text-white mt-0.5">{fmtMoney(totalSpent)}</p>
            <p className="text-[10px] text-purple-100/80 mt-0.5">{buyingCompletedCount} đơn đã mua xong</p>
          </button>

          <button onClick={() => setTab('selling')} className="text-left bg-white/12 hover:bg-white/20 backdrop-blur rounded-2xl p-3.5 border border-white/15 transition-colors">
            <p className="text-[11px] text-purple-100 font-semibold">📦 Đơn bán đang xử lý</p>
            <p className="text-lg sm:text-xl font-black text-white mt-0.5">{sellingActiveCount} đơn</p>
            <p className="text-[10px] text-yellow-200 mt-0.5">Chờ thu: {fmtMoney(pendingRevenue)}</p>
          </button>

          <button onClick={() => setTab('buying')} className="text-left bg-white/12 hover:bg-white/20 backdrop-blur rounded-2xl p-3.5 border border-white/15 transition-colors">
            <p className="text-[11px] text-purple-100 font-semibold">🧾 Đơn mua đang giao</p>
            <p className="text-lg sm:text-xl font-black text-white mt-0.5">{buyingActiveCount} đơn</p>
            <p className="text-[10px] text-yellow-200 mt-0.5">
              {buyingQuotedCount > 0 ? `💬 ${buyingQuotedCount} đơn chờ duyệt ship!` : `${buyOrders.length} tổng đơn mua`}
            </p>
          </button>
        </div>
      </div>

      {/* 5 SHOPEE-STYLE NAVIGATION TABS */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar bg-white p-1.5 rounded-2xl border border-purple-100 shadow-sm">
        {[
          ['buying',   `🛍️ Đơn mua & Lịch sử (${buyOrders.length})`],
          ['selling',  `📦 Đơn bán & Doanh thu (${sellOrders.length})`],
          ['products', `🛒 Sản phẩm (${products.length})`],
          ['shop',     '🏪 Hồ sơ Nhà hàng'],
          ['account',  '👤 Tài khoản của tôi'],
        ].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors ${tab === k ? 'bg-cta-gradient text-white shadow-sm' : 'text-zinc-600 hover:bg-purple-50'}`}>
            {l}
          </button>
        ))}
      </div>

      {msg && <div className="bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold px-4 py-3 rounded-xl">{msg}</div>}

      {/* ════════ TAB 1: ĐƠN MUA & LỊCH SỬ MUA HÀNG (BUYER) ════════ */}
      {tab === 'buying' && (
        <div className="space-y-3">
          {/* Sub-status filter pills like Shopee */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {ORDER_FILTER_TABS.map(ft => {
              const cnt = ft.key === 'all' ? buyOrders.length : buyOrders.filter(o => o.status === ft.key).length
              return (
                <button key={ft.key} onClick={() => setBuyFilter(ft.key)}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold ${buyFilter === ft.key ? 'bg-purple-900 text-yellow-300' : 'bg-white border border-purple-100 text-zinc-600'}`}>
                  {ft.label} ({cnt})
                </button>
              )
            })}
          </div>

          {filteredBuy.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-purple-100 space-y-2">
              <p className="text-4xl">🛍️</p>
              <p className="text-sm font-bold text-zinc-600">Chưa có đơn mua nào ở mục này</p>
              <Link href="/san-pham" className="inline-block bg-cta-gradient text-white text-xs font-black px-5 py-2.5 rounded-xl">Đi mua sắm ngay →</Link>
            </div>
          ) : filteredBuy.map(o => {
            const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending
            const isPickup = o.shippingMethod === 'pickup'
            const pm = PAYMENT_MAP[o.paymentMethod] || PAYMENT_MAP.cash
            const firstProdId = o.items?.[0]?.productId

            return (
              <div key={o.id} className={`bg-white rounded-2xl border-2 p-4 space-y-3 shadow-sm ${o.status === 'quoted' ? 'border-fuchsia-400' : 'border-purple-100'}`}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-black text-sm">#{o.orderCode}</span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isPickup ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-900'}`}>
                      {isPickup ? '🏪 Tại nhà hàng (0đ)' : '🚚 Giao tận nơi'}
                    </span>
                    <span className="text-xs text-zinc-400">{fmtDate(o.createdAt)} · <strong>{o.shopName}</strong></span>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.cls}`}>{st.label}</span>
                </div>

                <div className="text-xs space-y-1 bg-purple-50/50 p-3 rounded-xl">
                  {(o.items || []).map((it, i) => (
                    <div key={i} className="flex justify-between"><span>{it.name} × {it.qty}</span><span className="font-bold">{fmtMoney(it.price * it.qty)}</span></div>
                  ))}
                  <div className="flex justify-between text-zinc-500 pt-1 border-t border-purple-100">
                    <span>Phí giao hàng</span>
                    <span className="font-bold text-purple-800">
                      {isPickup ? '0đ (Miễn phí)' : (o.status === 'pending' ? '⏳ Chờ nhà hàng báo giá' : fmtMoney(o.shippingFee))}
                    </span>
                  </div>
                  <div className="flex justify-between font-black text-sm">
                    <span>Tổng thanh toán ({pm.icon} {pm.label})</span>
                    <span className="text-rose-600">{fmtMoney(o.totalVnd)}</span>
                  </div>
                </div>

                {/* Hộp xác nhận phí giao hàng */}
                {o.status === 'quoted' && (
                  <div className="bg-fuchsia-50 border-2 border-fuchsia-300 rounded-2xl p-3.5 space-y-2">
                    <p className="text-sm font-black text-fuchsia-950">💬 Nhà hàng đã báo phí ship: <span className="text-rose-600">{fmtMoney(o.shippingFee)}</span></p>
                    {o.shippingQuoteNote && <p className="text-xs text-fuchsia-900">Ghi chú: <strong>{o.shippingQuoteNote}</strong></p>}
                    <div className="flex gap-2 flex-wrap pt-1">
                      <button onClick={async () => { await buyerConfirmShippingQuote(o.id); flash(`✅ Đã đồng ý phí ship đơn #${o.orderCode}!`); loadAll() }}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-cta-gradient text-white font-black text-xs shadow">
                        ✅ Đồng ý phí ship &amp; Xác nhận giao hàng
                      </button>
                      <button onClick={() => openCancel(o, 'buyer')} className="py-2.5 px-4 rounded-xl bg-white border border-rose-200 text-rose-600 font-bold text-xs">
                        ❌ Không đồng ý / Huỷ
                      </button>
                    </div>
                  </div>
                )}

                {o.status === 'cancelled' && o.cancelReason && (
                  <p className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-xl">
                    ❌ <strong>Đã huỷ{o.cancelledBy === 'seller' ? ' bởi Nhà hàng' : o.cancelledBy === 'buyer' ? ' bởi Bạn' : ''}:</strong> {o.cancelReason}
                  </p>
                )}

                <div className="flex gap-2 flex-wrap pt-1">
                  {buildZalo(o.shopPhone) && <a href={buildZalo(o.shopPhone)} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">💬 Zalo quán</a>}
                  {o.shopPhone && <a href={`tel:${o.shopPhone}`} className="px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200">📞 Gọi quán</a>}

                  {/* Nút Hoàn thành đơn đầy đủ */}
                  {['preparing', 'shipping'].includes(o.status) && (
                    <button onClick={() => handleComplete(o, 'buyer')} className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black">
                      🎉 Đã nhận hàng — Hoàn thành
                    </button>
                  )}

                  {/* Nút Huỷ đơn đầy đủ ở mọi bước chưa hoàn thành */}
                  {['pending', 'preparing', 'shipping'].includes(o.status) && (
                    <button onClick={() => openCancel(o, 'buyer')} className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold">
                      ❌ Huỷ đơn
                    </button>
                  )}

                  {o.status === 'completed' && firstProdId && (
                    <Link href={`/san-pham/${firstProdId}`} className="px-3.5 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold">
                      ⭐ Đánh giá &amp; Mua lại
                    </Link>
                  )}
                  {o.status === 'cancelled' && firstProdId && (
                    <Link href={`/san-pham/${firstProdId}`} className="px-3.5 py-1.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-extrabold">
                      🛒 Đặt lại
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ════════ TAB 2: ĐƠN BÁN & DOANH THU (SELLER) ════════ */}
      {tab === 'selling' && (
        <div className="space-y-3">
          {/* Revenue summary strip */}
          <div className="bg-white rounded-2xl border border-purple-100 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center shadow-sm">
            <div><p className="text-[11px] text-zinc-400 font-bold">Doanh thu hoàn thành</p><p className="text-lg font-black text-emerald-600">{fmtMoney(totalRevenue)}</p></div>
            <div><p className="text-[11px] text-zinc-400 font-bold">Đơn đang xử lý</p><p className="text-lg font-black text-purple-700">{fmtMoney(pendingRevenue)}</p></div>
            <div><p className="text-[11px] text-zinc-400 font-bold">Hoàn thành</p><p className="text-lg font-black text-zinc-900">{sellingCompletedCount} đơn</p></div>
            <div><p className="text-[11px] text-zinc-400 font-bold">Đã huỷ</p><p className="text-lg font-black text-rose-600">{sellOrders.filter(o => o.status === 'cancelled').length} đơn</p></div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {ORDER_FILTER_TABS.map(ft => {
              const cnt = ft.key === 'all' ? sellOrders.length : sellOrders.filter(o => o.status === ft.key).length
              return (
                <button key={ft.key} onClick={() => setSellFilter(ft.key)}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold ${sellFilter === ft.key ? 'bg-purple-900 text-yellow-300' : 'bg-white border border-purple-100 text-zinc-600'}`}>
                  {ft.label} ({cnt})
                </button>
              )
            })}
          </div>

          {filteredSell.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center text-zinc-400 text-sm border border-purple-100">Chưa có đơn bán hàng nào ở trạng thái này.</div>
          ) : filteredSell.map(o => {
            const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending
            const isPickup = o.shippingMethod === 'pickup'
            const pm = PAYMENT_MAP[o.paymentMethod] || PAYMENT_MAP.cash
            const qVal = quoteInputs[o.id] || { fee: o.shippingFee ? String(o.shippingFee) : '', note: o.shippingQuoteNote || '' }

            return (
              <div key={o.id} className="bg-white rounded-2xl border-2 border-purple-100 p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-black text-sm">#{o.orderCode}</span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isPickup ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-900'}`}>
                      {isPickup ? '🏪 NHẬN TẠI QUÁN (0đ)' : '🚚 GIAO TẬN NƠI'}
                    </span>
                    <span className="text-xs text-zinc-400">{fmtDate(o.createdAt)}</span>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.cls}`}>{st.label}</span>
                </div>

                <div className="text-xs text-zinc-700 space-y-1 bg-purple-50/50 p-3 rounded-xl">
                  <p>
                    <strong>Khách:</strong> {o.buyerName} ·{' '}
                    <a href={`tel:${o.buyerPhone}`} className="text-purple-700 font-black underline">📞 {o.buyerPhone}</a>
                    {buildZalo(o.buyerPhone) && <a href={buildZalo(o.buyerPhone)} target="_blank" rel="noreferrer" className="ml-2 text-blue-600 font-bold">💬 Zalo</a>}
                  </p>
                  <p><strong>Địa chỉ:</strong> {o.buyerAddress}</p>
                  {o.buyerNote && <p><strong>Ghi chú:</strong> {o.buyerNote}</p>}
                  <p><strong>Thanh toán (tự thoả thuận):</strong> {pm.icon} <strong>{pm.label}</strong></p>
                </div>

                <div className="text-xs space-y-1 px-1">
                  {(o.items || []).map((it, i) => (
                    <div key={i} className="flex justify-between"><span>{it.name} × {it.qty}</span><span className="font-bold">{fmtMoney(it.price * it.qty)}</span></div>
                  ))}
                  <div className="flex justify-between text-zinc-500 pt-1 border-t border-purple-50">
                    <span>Phí giao hàng</span>
                    <span className="font-bold text-purple-800">{isPickup ? '0đ (Miễn phí)' : (o.status === 'pending' ? 'Chưa báo giá' : fmtMoney(o.shippingFee))}</span>
                  </div>
                  <div className="flex justify-between font-black text-sm">
                    <span>Tổng đơn</span>
                    <span className="text-rose-600">{fmtMoney(o.totalVnd)}</span>
                  </div>
                </div>

                {/* Công cụ báo giá giao hàng */}
                {!isPickup && (o.status === 'pending' || o.status === 'quoted') && (
                  <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-3.5 space-y-2">
                    <p className="text-xs font-black text-amber-900">
                      💬 {o.status === 'pending' ? 'Gọi khách & nhập phí ship gửi báo giá:' : 'Đã gửi báo giá — Chờ khách xác nhận (có thể cập nhật lại):'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input type="number" min="0" value={qVal.fee} onChange={e => setQ(o.id, 'fee', e.target.value)}
                        placeholder="Phí ship (VD: 25000)" className="sm:col-span-4 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold" />
                      <input value={qVal.note} onChange={e => setQ(o.id, 'note', e.target.value)}
                        placeholder="Ghi chú (VD: Giao 30p qua Grab)" className="sm:col-span-5 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs" />
                      <button type="button" disabled={quotingId === o.id} onClick={() => handleSendQuote(o)}
                        className="sm:col-span-3 py-2 px-3 rounded-xl bg-cta-gradient text-white text-xs font-black">
                        {quotingId === o.id ? '⏳...' : (o.status === 'quoted' ? '🔄 Sửa giá' : '📤 Gửi báo giá')}
                      </button>
                    </div>
                  </div>
                )}

                {o.status === 'cancelled' && o.cancelReason && (
                  <p className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-xl">
                    ❌ <strong>Đã huỷ{o.cancelledBy === 'buyer' ? ' bởi Khách' : o.cancelledBy === 'seller' ? ' bởi Nhà hàng' : ''}:</strong> {o.cancelReason}
                  </p>
                )}

                {/* Nút chuyển bước + Hoàn thành + Huỷ đầy đủ */}
                <div className="flex gap-2 flex-wrap pt-1">
                  {isPickup && o.status === 'pending' && (
                    <button onClick={() => updateOrderStatus(o.id, 'preparing').then(loadAll)} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-black">
                      ✅ Xác nhận &amp; Chuẩn bị hàng
                    </button>
                  )}
                  {o.status === 'preparing' && (
                    <>
                      <button onClick={() => updateOrderStatus(o.id, 'shipping').then(loadAll)} className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-black">
                        {isPickup ? '📦 Hàng đã xong — Báo khách lấy' : '🚚 Bắt đầu giao hàng'}
                      </button>
                      <button onClick={() => handleComplete(o, 'seller')} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black">
                        🎉 Hoàn thành ngay
                      </button>
                    </>
                  )}
                  {o.status === 'shipping' && (
                    <button onClick={() => handleComplete(o, 'seller')} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black">
                      🎉 Xác nhận Hoàn thành
                    </button>
                  )}
                  {['pending', 'quoted', 'preparing', 'shipping'].includes(o.status) && (
                    <button onClick={() => openCancel(o, 'seller')} className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold">
                      ❌ Huỷ đơn
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ════════ TAB 3: SẢN PHẨM & IMPORT ════════ */}
      {tab === 'products' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-xs text-zinc-500">Mọi sản phẩm bắt buộc có giá bán (tối thiểu {fmtMoney(MIN_PRODUCT_PRICE)}).</p>
            <div className="flex gap-2">
              <button onClick={() => setShowImport(v => !v)} className="px-3.5 py-2 rounded-xl bg-white border border-purple-200 text-purple-800 text-xs font-extrabold">
                📥 {showImport ? 'Đóng Import' : 'Import Excel/JSON'}
              </button>
              <Link href="/dang-bai" className="px-4 py-2 rounded-xl bg-cta-gradient text-white text-xs font-black">+ Thêm sản phẩm</Link>
            </div>
          </div>

          {!vip && products.length >= FREE_PRODUCT_LIMIT && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-black text-amber-950">⭐ Bạn đã đăng {products.length} / {FREE_PRODUCT_LIMIT} sản phẩm miễn phí</p>
                <p className="text-amber-900">Muốn đăng nhiều hơn {FREE_PRODUCT_LIMIT} sản phẩm? Liên hệ Admin để mở VIP không giới hạn.</p>
              </div>
              <button onClick={() => setShowVipPop(true)} className="px-4 py-2 rounded-xl bg-cta-gradient text-white font-black">💬 Liên hệ Admin</button>
            </div>
          )}

          {showImport && (
            <div className="bg-white rounded-2xl border border-purple-200 p-4 space-y-3">
              <p className="font-black text-sm text-purple-950">📥 Import hàng loạt (JSON / CSV / Excel — BẮT BUỘC có cột price ≥ 1000)</p>
              <input type="file" accept=".json,.csv,.xlsx,.xls" onChange={e => setBulkFile(e.target.files?.[0] || null)} className="text-xs" />
              <textarea value={bulkText} onChange={e => setBulkText(e.target.value)} rows={5}
                placeholder={'[{"name":"Phở chay đặc biệt","price":65000,"salePrice":55000,"category":"food","unit":"tô"}]'}
                className={inp + ' font-mono text-xs'} />
              {bulkRes && <p className="text-xs font-bold text-purple-800 bg-purple-50 p-3 rounded-xl">{bulkRes}</p>}
              <button onClick={handleBulkImport} disabled={bulkBusy || (!bulkFile && !bulkText.trim())}
                className="bg-cta-gradient text-white font-black text-xs px-5 py-2.5 rounded-xl disabled:opacity-40">
                {bulkBusy ? '⏳ Đang import...' : '🚀 Chạy Import'}
              </button>
            </div>
          )}

          {products.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center text-zinc-400 text-sm border border-purple-100">
              Chưa có sản phẩm. <Link href="/dang-bai" className="text-purple-700 font-bold underline">Đăng miễn phí ngay →</Link>
            </div>
          ) : products.map(p => {
            const { finalPrice, strikePrice, discountPct, isOnSale } = getSaleInfo(p)
            return (
            <div key={p.id} className="bg-white rounded-2xl border border-purple-100 p-3 flex items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-purple-50 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {p.images?.[0] ? <img src={p.images[0]} alt="" className="w-full h-full object-cover" /> : '🪷'}
              </div>
              <div className="flex-1 min-w-0">
                <Link href={`/san-pham/${p.id}`} className="font-bold text-sm text-zinc-900 hover:text-purple-700 line-clamp-1">{p.name}</Link>
                <div className="flex items-center gap-1.5 text-xs mt-0.5 flex-wrap">
                  <span className="font-black text-rose-600">{fmtVnd(finalPrice)}</span>
                  {isOnSale && <span className="text-[11px] text-zinc-400 line-through">{fmtVnd(strikePrice)}</span>}
                  {isOnSale && <span className="text-[10px] bg-yellow-300 text-rose-600 font-black px-1.5 py-0.5 rounded">-{discountPct}%</span>}
                  <span className="text-zinc-400">· Bán {p.soldCount || 0}</span>
                  <span className="text-[10px] bg-purple-50 text-purple-700 font-bold px-1.5 py-0.5 rounded">{p.status}</span>
                </div>
              </div>
              <div className="flex gap-1.5 flex-wrap justify-end">
                <button onClick={() => setPriceEdit({ id: p.id, name: p.name, price: p.price || '', salePrice: p.salePrice || '' })} className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 text-xs font-bold">Sửa giá / KM</button>
                <button onClick={() => updateProduct(p.id, { status: p.status === 'paused' ? 'active' : 'paused' }).then(loadAll)} className="px-2.5 py-1.5 rounded-lg bg-purple-50 text-purple-700 text-xs font-bold">{p.status === 'paused' ? 'Hiện' : 'Ẩn'}</button>
                <button onClick={() => confirm(`Xoá "${p.name}"?`) && deleteProduct(p.id).then(loadAll)} className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold">Xoá</button>
              </div>
            </div>
          )})}
        </div>
      )}

      {/* ════════ TAB 4: HỒ SƠ NHÀ HÀNG / SHOP ════════ */}
      {tab === 'shop' && (
        <form onSubmit={handleSaveShop} className="bg-white rounded-2xl border border-purple-100 p-5 space-y-4 shadow-sm">
          <h2 className="font-black text-base text-purple-950">🏪 Hồ Sơ Nhà Hàng &amp; Số Tài Khoản</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ImagePicker value={sForm.logo} onChange={v => setSForm(p => ({ ...p, logo: v }))} max={1} folder="shops" label="Logo / Ảnh đại diện" />
            <ImagePicker value={sForm.cover} onChange={v => setSForm(p => ({ ...p, cover: v }))} max={1} folder="shops" label="Ảnh bìa nhà hàng" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="text-xs font-bold text-zinc-500">Tên nhà hàng / shop *</label><input value={sForm.name} onChange={e => setSForm(p => ({ ...p, name: e.target.value }))} required className={inp} /></div>
            <div><label className="text-xs font-bold text-zinc-500">Đường dẫn (/shop/...)</label><input value={sForm.slug} onChange={e => setSForm(p => ({ ...p, slug: slugify(e.target.value) }))} required className={inp} /></div>
            <div><label className="text-xs font-bold text-zinc-500">Mô hình</label><select value={sForm.type} onChange={e => setSForm(p => ({ ...p, type: e.target.value }))} className={inp}>{SHOP_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
            <div><label className="text-xs font-bold text-zinc-500">Loại chay</label><select value={sForm.veganType} onChange={e => setSForm(p => ({ ...p, veganType: e.target.value }))} className={inp}>{VEGAN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
            <div><label className="text-xs font-bold text-zinc-500">SĐT / Zalo *</label><input value={sForm.phone} onChange={e => setSForm(p => ({ ...p, phone: e.target.value, zalo: e.target.value }))} required className={inp} /></div>
            <div><label className="text-xs font-bold text-zinc-500">Tỉnh / Thành phố *</label><select value={sForm.province} onChange={e => setSForm(p => ({ ...p, province: e.target.value }))} required className={inp}><option value="">-- Chọn tỉnh --</option>{PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
            <div className="sm:col-span-2"><label className="text-xs font-bold text-zinc-500">Địa chỉ nhà hàng</label><input value={sForm.address} onChange={e => setSForm(p => ({ ...p, address: e.target.value }))} className={inp} /></div>
            <div><label className="text-xs font-bold text-zinc-500">Giờ mở cửa</label><input value={sForm.hours} onChange={e => setSForm(p => ({ ...p, hours: e.target.value }))} placeholder="07:00 - 21:00" className={inp} /></div>
            <div><label className="text-xs font-bold text-zinc-500">Link Facebook</label><input value={sForm.facebook} onChange={e => setSForm(p => ({ ...p, facebook: e.target.value }))} className={inp} /></div>
            <div className="sm:col-span-2"><label className="text-xs font-bold text-zinc-500">Giới thiệu</label><textarea value={sForm.bio} onChange={e => setSForm(p => ({ ...p, bio: e.target.value }))} rows={2} className={inp} /></div>
          </div>

          <div className="border-t border-purple-50 pt-3">
            <p className="font-bold text-sm text-purple-950 mb-2">🏦 Số tài khoản (hiển thị cho khách chọn Chuyển khoản)</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input value={sForm.bankName} onChange={e => setSForm(p => ({ ...p, bankName: e.target.value }))} placeholder="Ngân hàng" className={inp} />
              <input value={sForm.bankAccount} onChange={e => setSForm(p => ({ ...p, bankAccount: e.target.value }))} placeholder="Số tài khoản" className={inp} />
              <input value={sForm.bankOwner} onChange={e => setSForm(p => ({ ...p, bankOwner: e.target.value }))} placeholder="Tên chủ TK" className={inp} />
            </div>
          </div>

          <ImagePicker value={sForm.menuPhotos} onChange={v => setSForm(p => ({ ...p, menuPhotos: v }))} max={6} folder="menus" label="Ảnh chụp thực đơn" />
          <ImagePicker value={sForm.spaceImages} onChange={v => setSForm(p => ({ ...p, spaceImages: v }))} max={6} folder="spaces" label="Ảnh không gian quán" />

          <div className="border-t border-purple-50 pt-3 space-y-2">
            <div className="flex justify-between items-center">
              <p className="font-bold text-sm">📋 Menu tham khảo tại quán ({sForm.sampleMenu.length})</p>
              <button type="button" onClick={() => setSForm(p => ({ ...p, sampleMenu: [...p.sampleMenu, { name: '', price: 0, category: 'Món chính' }] }))} className="text-xs font-extrabold text-purple-700">+ Thêm món</button>
            </div>
            {sForm.sampleMenu.map((m, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input value={m.name} onChange={e => setSForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) }))} placeholder="Tên món" className={inp + ' col-span-5'} />
                <input value={m.price} onChange={e => setSForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, price: e.target.value } : x) }))} placeholder="Giá" className={inp + ' col-span-3'} />
                <select value={m.category} onChange={e => setSForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, category: e.target.value } : x) }))} className={inp + ' col-span-3'}>{MENU_CATS.map(c => <option key={c}>{c}</option>)}</select>
                <button type="button" onClick={() => setSForm(p => ({ ...p, sampleMenu: p.sampleMenu.filter((_, i) => i !== idx) }))} className="col-span-1 text-rose-500 font-bold">✕</button>
              </div>
            ))}
          </div>

          <button type="submit" disabled={savingShop} className="w-full py-3 rounded-xl bg-cta-gradient text-white font-black text-sm shadow-md">
            {savingShop ? '⏳ Đang lưu...' : '💾 Lưu Hồ Sơ Nhà Hàng'}
          </button>
        </form>
      )}

      {/* ════════ TAB 5: QUẢN LÝ TÀI KHOẢN CÁ NHÂN NHƯ SHOPEE ════════ */}
      {tab === 'account' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <form onSubmit={handleSaveAccount} className="md:col-span-8 bg-white rounded-2xl border border-purple-100 p-5 space-y-4 shadow-sm">
            <h2 className="font-black text-base text-purple-950">👤 Hồ Sơ Tài Khoản &amp; Địa Chỉ Nhận Hàng Mặc Định</h2>
            <ImagePicker value={accForm.avatar} onChange={v => setAccForm(p => ({ ...p, avatar: v }))} max={1} folder="avatars" label="Ảnh đại diện" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="text-xs font-bold text-zinc-500">Họ và tên *</label><input value={accForm.displayName} onChange={e => setAccForm(p => ({ ...p, displayName: e.target.value }))} required className={inp} /></div>
              <div><label className="text-xs font-bold text-zinc-500">Email đăng nhập</label><input value={user.email || ''} disabled className={inp + ' bg-zinc-50 text-zinc-400'} /></div>
              <div><label className="text-xs font-bold text-zinc-500">Số điện thoại nhận hàng</label><input value={accForm.phone} onChange={e => setAccForm(p => ({ ...p, phone: e.target.value }))} inputMode="tel" placeholder="0901234567" className={inp} /></div>
              <div><label className="text-xs font-bold text-zinc-500">Số Zalo</label><input value={accForm.zalo} onChange={e => setAccForm(p => ({ ...p, zalo: e.target.value }))} inputMode="tel" placeholder="0901234567" className={inp} /></div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-zinc-500">📍 Địa chỉ nhận hàng mặc định (tự động điền sẵn khi đặt mua)</label>
                <input value={accForm.defaultAddress} onChange={e => setAccForm(p => ({ ...p, defaultAddress: e.target.value }))} placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" className={inp} />
              </div>
            </div>
            <button type="submit" disabled={savingAcc} className="w-full py-3 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">
              {savingAcc ? '⏳ Đang lưu...' : '💾 Lưu thông tin tài khoản'}
            </button>
          </form>

          <div className="md:col-span-4 space-y-3">
            <div className="bg-white rounded-2xl border border-purple-100 p-5 space-y-3 shadow-sm">
              <h3 className="font-black text-sm text-purple-950">🔐 Bảo mật tài khoản</h3>
              <p className="text-xs text-zinc-500">Gửi link đổi mật khẩu an toàn về email <strong>{user.email}</strong>.</p>
              <button type="button" onClick={async () => {
                try { await resetPassword(user.email); flash('✅ Đã gửi email đổi mật khẩu! Kiểm tra hộp thư của bạn.') }
                catch (ex) { flash('❌ ' + ex.message) }
              }} className="w-full py-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 font-extrabold text-xs border border-purple-200">
                📧 Gửi link đổi mật khẩu
              </button>
              <button type="button" onClick={async () => { await logout(); router.push('/') }}
                className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-extrabold text-xs border border-rose-200">
                🚪 Đăng xuất tài khoản
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
