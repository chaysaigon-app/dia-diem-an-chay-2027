'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import {
  getMyShop, saveShopProfile, listProducts, updateProduct, deleteProduct,
  listOrdersBySeller, listOrdersByBuyer, sendShippingQuote, buyerConfirmShippingQuote,
  updateOrderStatus, completeOrder, cancelOrder, createProduct, parseBulkFile, getAdminContact,
  listArticles, updateArticleStatus, deleteArticle,
} from '@/lib/db'
import {
  PROVINCES, SHOP_TYPES, VEGAN_TYPES, MENU_CATS, ORDER_STATUS, PAYMENT_MAP,
  CANCEL_REASONS_BUYER, CANCEL_REASONS_SELLER, FREE_PRODUCT_LIMIT, MIN_PRODUCT_PRICE,
  isUserVip, fmtVnd, fmtMoney, fmtDate, slugify, buildZalo, buildTel, getSaleInfo, getStockInfo,
} from '@/lib/constants'
import ImagePicker from '@/components/ImagePicker'
import AddressSelector from '@/components/AddressSelector'
import ArticleFormModal from '@/components/ArticleFormModal'
import { ArticleCard } from '@/components/Cards'
import { EMPTY_ADDRESS, enrichAddress, isAddressComplete, validateAddressError } from '@/lib/vn-address'

const inp = 'w-full rounded-xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-pink-600'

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
  const { user, profile, loading, isAdmin, updateMyProfile, resetPassword, logout } = useAuth()
  const [tab, setTab]                 = useState('buying') // buying | selling | products | shop | account
  const [buyFilter, setBuyFilter]     = useState('all')
  const [sellFilter, setSellFilter]   = useState('all')
  const [shop, setShop]               = useState(null)
  const [buyOrders, setBuyOrders]     = useState([])
  const [sellOrders, setSellOrders]   = useState([])
  const [products, setProducts]       = useState([])
  const [myArticles, setMyArticles]   = useState([])
  const [artModal, setArtModal]       = useState(null)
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
  const [priceEdit, setPriceEdit]     = useState(null) // { id, name, price, salePrice, stock }
  const [prodFilter, setProdFilter]   = useState('all') // all | low | gift

  // Personal Account Form (Shopee-style)
  const [accForm, setAccForm]         = useState({ displayName: '', phone: '', zalo: '', avatar: [] })
  const [savedAddresses, setSavedAddrs] = useState([])
  const [showAddAddr, setShowAddAddr]   = useState(false)
  const [newAddrForm, setNewAddrForm]   = useState({ label: 'Nhà riêng', recipientName: '', phone: '', addressDetail: EMPTY_ADDRESS })
  const [savingAcc, setSavingAcc]     = useState(false)

  // Shop Form
  const [sForm, setSForm] = useState({
    name: '', slug: '', type: 'restaurant', veganType: 'thuần chay', bio: '',
    phone: '', zalo: '', facebook: '', province: '', address: '', addressDetail: EMPTY_ADDRESS, hours: '07:00 - 21:00',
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
    else if (['buying', 'selling', 'products', 'articles', 'shop', 'account'].includes(t)) setTab(t)
    else if (t === 'import') { setTab('products'); setShowImport(true) }
  }, [])

  async function loadAll() {
    if (!user) return
    const [s, bo, so, p, arts, ct] = await Promise.all([
      getMyShop(user.uid).catch(() => null),
      listOrdersByBuyer(user.uid).catch(() => []),
      listOrdersBySeller(user.uid).catch(() => []),
      listProducts({ sellerId: user.uid, status: 'all', pageSize: 100 }).then(r => r.items).catch(() => []),
      listArticles({ authorId: user.uid, status: 'all', pageSize: 60 }).catch(() => []),
      getAdminContact().catch(() => ({ zaloAdmin: '', phoneAdmin: '' })),
    ])
    setShop(s); setBuyOrders(bo); setSellOrders(so); setProducts(p); setMyArticles(arts); setAdminCt(ct)
    if (s) {
      setSForm({
        name: s.name || '', slug: s.slug || '', type: s.type || 'restaurant', veganType: s.veganType || 'thuần chay',
        bio: s.bio || '', phone: s.phone || '', zalo: s.zalo || '', facebook: s.facebook || '',
        province: s.province || '', address: s.address || '', addressDetail: s.addressDetail || EMPTY_ADDRESS, hours: s.hours || '',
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
        avatar: profile.photoURL ? [profile.photoURL] : [],
      })
      const list = Array.isArray(profile.savedAddresses) ? profile.savedAddresses : []
      setSavedAddrs(list)
      setNewAddrForm(f => ({
        ...f,
        recipientName: f.recipientName || profile.displayName || '',
        phone: f.phone || profile.phone || '',
      }))
    }
  }
  useEffect(() => { loadAll() }, [user, profile])

  const flash = m => { setMsg(m); setTimeout(() => setMsg(''), 4500) }

  if (loading) return <div className="p-10 text-center text-zinc-400">⏳ Đang tải khu vực thành viên...</div>
  if (!user) return (
    <div className="max-w-md mx-auto p-8 mt-8 bg-white rounded-3xl text-center space-y-3 border border-pink-100 shadow-sm">
      <div className="text-4xl">👤</div>
      <p className="font-black text-lg text-pink-950">Đăng nhập vào Khu Vực Thành Viên</p>
      <p className="text-xs text-zinc-500">Xem lịch sử mua hàng, tổng tiền đã mua, đơn bán &amp; doanh thu của bạn.</p>
      <div className="flex gap-2 justify-center pt-1">
        <Link href="/dang-nhap?redirect=/dashboard" className="bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-full">Đăng nhập</Link>
        <Link href="/dang-ky?redirect=/dashboard" className="bg-pink-50 text-pink-800 border border-pink-200 font-extrabold text-sm px-5 py-2.5 rounded-full">Đăng ký</Link>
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
        photoURL: accForm.avatar[0] || '',
      })
      flash('✅ Đã lưu thông tin tài khoản cá nhân!')
    } catch (ex) { flash('❌ ' + ex.message) }
    setSavingAcc(false)
  }

  async function handleAddSavedAddress(e) {
    e.preventDefault()
    if (!newAddrForm.recipientName.trim() || !newAddrForm.phone.trim()) {
      return alert('Vui lòng nhập tên và số điện thoại người nhận')
    }
    const addrErr = validateAddressError(newAddrForm.addressDetail)
    if (addrErr) return alert(addrErr)
    const clean = enrichAddress(newAddrForm.addressDetail)
    const entry = {
      id: 'addr_' + Date.now(),
      label: newAddrForm.label.trim() || 'Nhà riêng',
      recipientName: newAddrForm.recipientName.trim(),
      phone: newAddrForm.phone.trim(),
      addressDetail: clean,
      fullAddress: clean.fullAddress,
      isDefault: savedAddresses.length === 0,
    }
    const next = [...savedAddresses, entry]
    const def = next.find(a => a.isDefault) || next[0]
    await updateMyProfile({
      savedAddresses: next,
      defaultAddress: def.fullAddress,
      defaultAddressObj: def.addressDetail,
    })
    setSavedAddrs(next)
    setNewAddrForm({ label: 'Nhà riêng', recipientName: accForm.displayName, phone: accForm.phone, addressDetail: EMPTY_ADDRESS })
    setShowAddAddr(false)
    flash('✅ Đã thêm địa chỉ vào Sổ địa chỉ nhận hàng!')
  }

  async function handleSetDefaultAddr(id) {
    const next = savedAddresses.map(a => ({ ...a, isDefault: a.id === id }))
    const def = next.find(a => a.isDefault)
    await updateMyProfile({
      savedAddresses: next,
      defaultAddress: def?.fullAddress || '',
      defaultAddressObj: def?.addressDetail || null,
    })
    setSavedAddrs(next)
    flash('✅ Đã đặt làm địa chỉ nhận hàng mặc định!')
  }

  async function handleDeleteSavedAddr(id) {
    if (!confirm('Xoá địa chỉ này khỏi Sổ địa chỉ?')) return
    let next = savedAddresses.filter(a => a.id !== id)
    if (next.length > 0 && !next.some(a => a.isDefault)) next[0] = { ...next[0], isDefault: true }
    const def = next.find(a => a.isDefault) || null
    await updateMyProfile({
      savedAddresses: next,
      defaultAddress: def?.fullAddress || '',
      defaultAddressObj: def?.addressDetail || null,
    })
    setSavedAddrs(next)
    flash('Đã xoá địa chỉ')
  }

  async function handleSaveShop(e) {
    e.preventDefault(); setSavingShop(true)
    try {
      const hasStructured = isAddressComplete(sForm.addressDetail)
      if (!hasStructured && !sForm.address) {
        const errTxt = validateAddressError(sForm.addressDetail)
        setSavingShop(false)
        return flash('❌ ' + errTxt)
      }
      const cleanAddr = hasStructured ? enrichAddress(sForm.addressDetail) : null
      const saved = await saveShopProfile(shop?.id || user.uid, user.uid, {
        ...sForm,
        address: cleanAddr ? cleanAddr.fullAddress : sForm.address,
        addressDetail: cleanAddr || sForm.addressDetail || null,
        province: cleanAddr ? (cleanAddr.canonicalProvince || cleanAddr.province) : sForm.province,
        logo: sForm.logo[0] || '',
        cover: sForm.cover[0] || '',
      })
      setShop(saved); flash('✅ Đã lưu hồ sơ Nhà hàng & Địa chỉ chuẩn!')
    } catch (ex) { flash('❌ ' + ex.message) }
    setSavingShop(false)
  }

  async function handleSavePrice(e) {
    e.preventDefault()
    const rawP = String(priceEdit.price ?? '').replace(/\D/g, '')
    if (rawP === '') return alert(`Vui lòng nhập giá bán (0đ cho quà tặng tri ân, hoặc từ ${fmtMoney(MIN_PRODUCT_PRICE)} trở lên)`)
    const p  = parseInt(rawP, 10) || 0
    const sp = parseInt(String(priceEdit.salePrice || 0).replace(/\D/g, ''), 10) || 0
    if (p > 0 && p < MIN_PRODUCT_PRICE) return alert(`Giá bán phải là 0đ (quà tặng tri ân) hoặc từ ${fmtMoney(MIN_PRODUCT_PRICE)} trở lên`)
    if (p > 0 && sp > 0 && sp < MIN_PRODUCT_PRICE) return alert(`Giá khuyến mãi tối thiểu ${fmtMoney(MIN_PRODUCT_PRICE)} (hoặc để trống để tắt giảm giá)`)
    if (p > 0 && sp >= p) return alert('Giá khuyến mãi phải nhỏ hơn Giá bán thường')
    const rawS = String(priceEdit.stock ?? '').replace(/\D/g, '')
    const stockVal = rawS === '' ? null : Math.max(0, parseInt(rawS, 10) || 0)
    await updateProduct(priceEdit.id, { price: p, salePrice: p === 0 ? 0 : sp, stock: stockVal })
    setPriceEdit(null); flash('✅ Đã cập nhật giá bán & số lượng tồn kho'); loadAll()
  }

  async function quickAdjustStock(prod, delta) {
    const cur = typeof prod.stock === 'number' ? prod.stock : 0
    const next = Math.max(0, cur + delta)
    await updateProduct(prod.id, { stock: next })
    setProducts(prev => prev.map(x => x.id === prod.id ? { ...x, stock: next } : x))
    flash(`📦 Đã cập nhật tồn kho "${prod.name}" → ${next}`)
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
            <h3 className="font-black text-lg text-pink-950">Mở đăng không giới hạn (&gt;{FREE_PRODUCT_LIMIT} sản phẩm)</h3>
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
              <Link href="/nang-cap-vip" className="w-full py-2.5 rounded-xl bg-pink-50 text-pink-800 font-bold text-xs">📝 Gửi yêu cầu trực tuyến</Link>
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
            <h3 className="font-black text-base text-pink-950">💰 Cập nhật Giá · KM · Tồn kho</h3>
            <p className="text-xs text-zinc-500 line-clamp-1">{priceEdit.name}</p>

            <button type="button"
              onClick={() => setPriceEdit(p => String(p.price) === '0' ? { ...p, price: '' } : { ...p, price: '0', salePrice: '' })}
              className={`w-full py-2 px-3 rounded-xl border text-xs font-black transition-all ${
                String(priceEdit.price) === '0'
                  ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white border-amber-500 shadow-sm'
                  : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
              }`}>
              {String(priceEdit.price) === '0' ? '✓ Đang là Quà Tặng Tri Ân (0đ)' : '🎁 Đặt làm Quà Tặng Tri Ân (0đ)'}
            </button>

            <div>
              <label className="block text-[11px] font-bold text-zinc-500 mb-1">Giá bán thường (VNĐ) *</label>
              <input type="number" min="0" required value={priceEdit.price}
                onChange={e => setPriceEdit(p => ({ ...p, price: e.target.value, ...(e.target.value === '0' ? { salePrice: '' } : {}) }))}
                placeholder="0 (quà tặng) hoặc 65000" className={inp + ' font-bold'} />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-500 mb-1">Giá khuyến mãi (để trống = không giảm giá)</label>
              <input type="number" min="0" disabled={String(priceEdit.price) === '0'} value={priceEdit.salePrice}
                onChange={e => setPriceEdit(p => ({ ...p, salePrice: e.target.value }))}
                placeholder={String(priceEdit.price) === '0' ? 'Không áp dụng cho quà 0đ' : 'VD: 55000'} className={inp + ' font-black text-rose-600 disabled:bg-zinc-50'} />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-emerald-800 mb-1">📦 Số lượng hàng tồn kho (để trống = Không giới hạn)</label>
              <input type="number" min="0" value={priceEdit.stock}
                onChange={e => setPriceEdit(p => ({ ...p, stock: e.target.value }))}
                placeholder="VD: 50 (nhập 0 = Hết hàng)" className={inp + ' font-black text-emerald-800'} />
            </div>
            {String(priceEdit.price) === '0' ? (
              <div className="bg-amber-50 border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-amber-900">
                🎁 Sản phẩm 0đ sẽ tự động tô màu nổi bật làm Quà Tặng Tri Ân trên sàn.
              </div>
            ) : Number(priceEdit.salePrice) >= MIN_PRODUCT_PRICE && Number(priceEdit.salePrice) < Number(priceEdit.price) ? (
              <div className="bg-pink-50 rounded-xl px-3 py-2 text-xs flex items-center gap-2">
                <span className="font-black text-rose-600">{fmtMoney(priceEdit.salePrice)}</span>
                <span className="text-zinc-400 line-through">{fmtMoney(priceEdit.price)}</span>
                <span className="bg-yellow-300 text-rose-600 text-[10px] font-black px-1.5 py-0.5 rounded">
                  -{Math.round((1 - Number(priceEdit.salePrice) / Number(priceEdit.price)) * 100)}%
                </span>
              </div>
            ) : null}
            <div className="flex gap-2 pt-1">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-cta-gradient text-white font-black text-xs">Lưu thay đổi</button>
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
                {isAdmin && (
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-400 text-emerald-950 shadow-sm">
                    👑 Admin Hệ Thống
                  </span>
                )}
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-yellow-400 text-pink-950">
                  {vip ? '⭐ VIP Member' : '💯 Miễn phí 0đ phí'}
                </span>
              </div>
              <p className="text-xs text-pink-100/85 truncate">{user.email}{profile?.phone ? ` · 📞 ${profile.phone}` : ''}</p>
              {shop?.name && <p className="text-xs text-yellow-200 font-bold mt-0.5">🏪 Gian hàng: {shop.name}</p>}
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            {isAdmin && (
              <Link href="/admin" className="bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-xs font-black px-4 py-2 rounded-full shadow-sm">
                ⚙️ Trang Quản Trị Admin →
              </Link>
            )}
            {shop?.slug && <Link href={`/shop/${shop.slug}`} className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3.5 py-2 rounded-full">🏪 Xem Shop →</Link>}
            <Link href="/dang-bai" className="bg-yellow-400 hover:bg-yellow-300 text-pink-950 text-xs font-black px-4 py-2 rounded-full">+ Đăng Bán 0đ</Link>
          </div>
        </div>

        {/* 4 FINANCIAL & ORDER SUMMARY CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button onClick={() => setTab('selling')} className="text-left bg-white/12 hover:bg-white/20 backdrop-blur rounded-2xl p-3.5 border border-white/15 transition-colors">
            <p className="text-[11px] text-pink-100 font-semibold">💰 Doanh thu bán hàng</p>
            <p className="text-lg sm:text-xl font-black text-yellow-300 mt-0.5">{fmtMoney(totalRevenue)}</p>
            <p className="text-[10px] text-pink-100/80 mt-0.5">{sellingCompletedCount} đơn hoàn thành</p>
          </button>

          <button onClick={() => setTab('buying')} className="text-left bg-white/12 hover:bg-white/20 backdrop-blur rounded-2xl p-3.5 border border-white/15 transition-colors">
            <p className="text-[11px] text-pink-100 font-semibold">🛍️ Số tiền đã mua</p>
            <p className="text-lg sm:text-xl font-black text-white mt-0.5">{fmtMoney(totalSpent)}</p>
            <p className="text-[10px] text-pink-100/80 mt-0.5">{buyingCompletedCount} đơn đã mua xong</p>
          </button>

          <button onClick={() => setTab('selling')} className="text-left bg-white/12 hover:bg-white/20 backdrop-blur rounded-2xl p-3.5 border border-white/15 transition-colors">
            <p className="text-[11px] text-pink-100 font-semibold">📦 Đơn bán đang xử lý</p>
            <p className="text-lg sm:text-xl font-black text-white mt-0.5">{sellingActiveCount} đơn</p>
            <p className="text-[10px] text-yellow-200 mt-0.5">Chờ thu: {fmtMoney(pendingRevenue)}</p>
          </button>

          <button onClick={() => setTab('buying')} className="text-left bg-white/12 hover:bg-white/20 backdrop-blur rounded-2xl p-3.5 border border-white/15 transition-colors">
            <p className="text-[11px] text-pink-100 font-semibold">🧾 Đơn mua đang giao</p>
            <p className="text-lg sm:text-xl font-black text-white mt-0.5">{buyingActiveCount} đơn</p>
            <p className="text-[10px] text-yellow-200 mt-0.5">
              {buyingQuotedCount > 0 ? `💬 ${buyingQuotedCount} đơn chờ duyệt ship!` : `${buyOrders.length} tổng đơn mua`}
            </p>
          </button>
        </div>
      </div>


      {/* ── CÔNG CỤ QUẢN TRỊ ADMIN (HIỆN TRỰC TIẾP KHI ADMIN VÀO TÀI KHOẢN) ── */}
      {isAdmin && (
        <div className="bg-[#500724] text-white rounded-3xl p-4 sm:p-5 shadow-md border border-pink-700/60 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <p className="text-[11px] font-black text-yellow-300 uppercase tracking-wider">👑 Bảng Điều Khiển Quản Trị Viên</p>
              <p className="text-xs text-pink-100/90">Truy cập nhanh toàn bộ công cụ quản lý sàn Chợ Chay Hoa Sen Việt Nam</p>
            </div>
            <Link href="/admin" className="px-4 py-2 rounded-xl bg-yellow-300 hover:bg-yellow-200 text-pink-950 font-black text-xs shadow-sm">
              📊 Mở Trang Admin Đầy Đủ →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              ['/admin',              '📊 Tổng quan sàn'],
              ['/admin/san-pham',     '🛍️ Sản phẩm chay'],
              ['/admin/gian-hang',    '🏪 Nhà hàng & Shop'],
              ['/admin/don-hang',     '📦 Đơn hàng toàn sàn'],
              ['/admin/vip-member',   '⭐ VIP Member (>10 SP)'],
              ['/admin/vip-facebook', '📘 VIP Group FB'],
              ['/admin/tin-tuc',      '🌿 Sống khoẻ & Báo cáo'],
              ['/admin/thanh-vien',   '👥 Thành viên & Quyền'],
            ].map(([href, label]) => (
              <Link key={href} href={href}
                className="bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl px-3 py-2.5 font-extrabold text-white transition-colors truncate">
                {label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 5 SHOPEE-STYLE NAVIGATION TABS */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar bg-white p-1.5 rounded-2xl border border-pink-100 shadow-sm">
        {[
          ['buying',   `🛍️ Đơn mua & Lịch sử (${buyOrders.length})`],
          ['selling',  `📦 Đơn bán & Doanh thu (${sellOrders.length})`],
          ['products', `🛒 Sản phẩm & Kho (${products.length})`],
          ['articles', `🌿 Bài viết (${myArticles.length})`],
          ['shop',     '🏪 Hồ sơ Nhà hàng'],
          ['account',  '👤 Tài khoản của tôi'],
        ].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors ${tab === k ? 'bg-cta-gradient text-white shadow-sm' : 'text-zinc-600 hover:bg-pink-50'}`}>
            {l}
          </button>
        ))}
      </div>

      {msg && <div className="bg-pink-50 border border-pink-200 text-pink-900 text-xs font-bold px-4 py-3 rounded-xl">{msg}</div>}

      {/* ════════ TAB 1: ĐƠN MUA & LỊCH SỬ MUA HÀNG (BUYER) ════════ */}
      {tab === 'buying' && (
        <div className="space-y-3">
          {/* Sub-status filter pills like Shopee */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {ORDER_FILTER_TABS.map(ft => {
              const cnt = ft.key === 'all' ? buyOrders.length : buyOrders.filter(o => o.status === ft.key).length
              return (
                <button key={ft.key} onClick={() => setBuyFilter(ft.key)}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold ${buyFilter === ft.key ? 'bg-pink-900 text-yellow-300' : 'bg-white border border-pink-100 text-zinc-600'}`}>
                  {ft.label} ({cnt})
                </button>
              )
            })}
          </div>

          {filteredBuy.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-pink-100 space-y-2">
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
              <div key={o.id} className={`bg-white rounded-2xl border-2 p-4 space-y-3 shadow-sm ${o.status === 'quoted' ? 'border-pink-400' : 'border-pink-100'}`}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-black text-sm">#{o.orderCode}</span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isPickup ? 'bg-emerald-100 text-emerald-800' : 'bg-pink-100 text-pink-900'}`}>
                      {isPickup ? '🏪 Tại nhà hàng (0đ)' : '🚚 Giao tận nơi'}
                    </span>
                    <span className="text-xs text-zinc-400">{fmtDate(o.createdAt)} · <strong>{o.shopName}</strong></span>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.cls}`}>{st.label}</span>
                </div>

                <div className="text-xs space-y-1 bg-pink-50/50 p-3 rounded-xl">
                  {(o.items || []).map((it, i) => (
                    <div key={i} className="flex justify-between"><span>{it.name} × {it.qty}</span><span className="font-bold">{fmtMoney(it.price * it.qty)}</span></div>
                  ))}
                  <div className="flex justify-between text-zinc-500 pt-1 border-t border-pink-100">
                    <span>Phí giao hàng</span>
                    <span className="font-bold text-pink-800">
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
                  <div className="bg-pink-50 border-2 border-pink-300 rounded-2xl p-3.5 space-y-2">
                    <p className="text-sm font-black text-rose-950">💬 Nhà hàng đã báo phí ship: <span className="text-rose-600">{fmtMoney(o.shippingFee)}</span></p>
                    {o.shippingQuoteNote && <p className="text-xs text-rose-900">Ghi chú: <strong>{o.shippingQuoteNote}</strong></p>}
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
                  {o.shopPhone && <a href={`tel:${o.shopPhone}`} className="px-3 py-1.5 rounded-xl bg-pink-50 text-pink-700 text-xs font-bold border border-pink-200">📞 Gọi quán</a>}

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
                    <Link href={`/san-pham/${firstProdId}`} className="px-3.5 py-1.5 rounded-xl bg-pink-50 text-pink-700 text-xs font-extrabold">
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
          <div className="bg-white rounded-2xl border border-pink-100 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center shadow-sm">
            <div><p className="text-[11px] text-zinc-400 font-bold">Doanh thu hoàn thành</p><p className="text-lg font-black text-emerald-600">{fmtMoney(totalRevenue)}</p></div>
            <div><p className="text-[11px] text-zinc-400 font-bold">Đơn đang xử lý</p><p className="text-lg font-black text-pink-700">{fmtMoney(pendingRevenue)}</p></div>
            <div><p className="text-[11px] text-zinc-400 font-bold">Hoàn thành</p><p className="text-lg font-black text-zinc-900">{sellingCompletedCount} đơn</p></div>
            <div><p className="text-[11px] text-zinc-400 font-bold">Đã huỷ</p><p className="text-lg font-black text-rose-600">{sellOrders.filter(o => o.status === 'cancelled').length} đơn</p></div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {ORDER_FILTER_TABS.map(ft => {
              const cnt = ft.key === 'all' ? sellOrders.length : sellOrders.filter(o => o.status === ft.key).length
              return (
                <button key={ft.key} onClick={() => setSellFilter(ft.key)}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold ${sellFilter === ft.key ? 'bg-pink-900 text-yellow-300' : 'bg-white border border-pink-100 text-zinc-600'}`}>
                  {ft.label} ({cnt})
                </button>
              )
            })}
          </div>

          {filteredSell.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center text-zinc-400 text-sm border border-pink-100">Chưa có đơn bán hàng nào ở trạng thái này.</div>
          ) : filteredSell.map(o => {
            const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending
            const isPickup = o.shippingMethod === 'pickup'
            const pm = PAYMENT_MAP[o.paymentMethod] || PAYMENT_MAP.cash
            const qVal = quoteInputs[o.id] || { fee: o.shippingFee ? String(o.shippingFee) : '', note: o.shippingQuoteNote || '' }

            return (
              <div key={o.id} className="bg-white rounded-2xl border-2 border-pink-100 p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-black text-sm">#{o.orderCode}</span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isPickup ? 'bg-emerald-100 text-emerald-800' : 'bg-pink-100 text-pink-900'}`}>
                      {isPickup ? '🏪 NHẬN TẠI QUÁN (0đ)' : '🚚 GIAO TẬN NƠI'}
                    </span>
                    <span className="text-xs text-zinc-400">{fmtDate(o.createdAt)}</span>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.cls}`}>{st.label}</span>
                </div>

                <div className="text-xs text-zinc-700 space-y-1 bg-pink-50/50 p-3 rounded-xl">
                  <p>
                    <strong>Khách:</strong> {o.buyerName} ·{' '}
                    <a href={`tel:${o.buyerPhone}`} className="text-pink-700 font-black underline">📞 {o.buyerPhone}</a>
                    {buildZalo(o.buyerPhone) && <a href={buildZalo(o.buyerPhone)} target="_blank" rel="noreferrer" className="ml-2 text-blue-600 font-bold">💬 Zalo</a>}
                  </p>
                  <p className="flex items-start justify-between gap-2 flex-wrap">
                    <span>
                      <strong>Địa chỉ:</strong> {o.buyerAddress}
                      {o.buyerAddressDetail?.ward && (
                        <span className="ml-1.5 inline-block bg-pink-100 text-pink-800 text-[10px] font-extrabold px-1.5 py-0.5 rounded">
                          {o.buyerAddressDetail.ward}{o.buyerAddressDetail.province ? `, ${o.buyerAddressDetail.province}` : ''}
                        </span>
                      )}
                    </span>
                    {o.shippingMethod !== 'pickup' && o.buyerAddress && (
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(o.buyerAddress)}`} target="_blank" rel="noreferrer"
                        className="text-emerald-700 font-extrabold underline flex-shrink-0">🧭 Xem đường giao</a>
                    )}
                  </p>
                  {o.buyerNote && <p><strong>Ghi chú:</strong> {o.buyerNote}</p>}
                  <p><strong>Thanh toán (tự thoả thuận):</strong> {pm.icon} <strong>{pm.label}</strong></p>
                </div>

                <div className="text-xs space-y-1 px-1">
                  {(o.items || []).map((it, i) => (
                    <div key={i} className="flex justify-between"><span>{it.name} × {it.qty}</span><span className="font-bold">{fmtMoney(it.price * it.qty)}</span></div>
                  ))}
                  <div className="flex justify-between text-zinc-500 pt-1 border-t border-pink-50">
                    <span>Phí giao hàng</span>
                    <span className="font-bold text-pink-800">{isPickup ? '0đ (Miễn phí)' : (o.status === 'pending' ? 'Chưa báo giá' : fmtMoney(o.shippingFee))}</span>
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
                      <button onClick={() => updateOrderStatus(o.id, 'shipping').then(loadAll)} className="px-4 py-2 rounded-xl bg-pink-600 text-white text-xs font-black">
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

      {/* ════════ TAB 3: SẢN PHẨM & QUẢN LÝ TỒN KHO ════════ */}
      {tab === 'products' && (() => {
        const lowCount  = products.filter(p => getStockInfo(p).isLowStock).length
        const outCount  = products.filter(p => getStockInfo(p).isOutOfStock).length
        const giftCount = products.filter(p => getSaleInfo(p).isFreeGift).length
        const filteredProds = products.filter(p => {
          if (prodFilter === 'low') return getStockInfo(p).isLowStock || getStockInfo(p).isOutOfStock
          if (prodFilter === 'gift') return getSaleInfo(p).isFreeGift
          return true
        })
        return (
        <div className="space-y-3">
          {/* Thống kê kho hàng nhanh */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="bg-white rounded-2xl border border-pink-100 p-3 shadow-sm">
              <p className="text-xl font-black text-pink-800">{products.length}</p>
              <p className="text-[11px] font-bold text-zinc-500">Tổng sản phẩm</p>
            </div>
            <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-3 shadow-sm">
              <p className="text-xl font-black text-amber-700">{lowCount}</p>
              <p className="text-[11px] font-bold text-amber-800">⚠️ Sắp hết (≤5)</p>
            </div>
            <div className="bg-rose-50/70 rounded-2xl border border-rose-200 p-3 shadow-sm">
              <p className="text-xl font-black text-rose-700">{outCount}</p>
              <p className="text-[11px] font-bold text-rose-700">⛔ Hết hàng (0)</p>
            </div>
            <div className="bg-gradient-to-br from-amber-50 to-rose-50 rounded-2xl border border-amber-300 p-3 shadow-sm">
              <p className="text-xl font-black text-orange-600">{giftCount}</p>
              <p className="text-[11px] font-bold text-amber-900">🎁 Quà tặng 0đ</p>
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex gap-1.5 flex-wrap">
              {[
                ['all',  `Tất cả (${products.length})`],
                ['low',  `📦 Sắp hết / Hết (${lowCount + outCount})`],
                ['gift', `🎁 Tặng tri ân 0đ (${giftCount})`],
              ].map(([k, l]) => (
                <button key={k} onClick={() => setProdFilter(k)}
                  className={`px-3 py-1.5 rounded-full text-xs font-extrabold ${prodFilter === k ? 'bg-pink-700 text-white' : 'bg-white border border-pink-100 text-zinc-600'}`}>
                  {l}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowImport(v => !v)} className="px-3.5 py-2 rounded-xl bg-white border border-pink-200 text-pink-800 text-xs font-extrabold">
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
            <div className="bg-white rounded-2xl border border-pink-200 p-4 space-y-3">
              <p className="font-black text-sm text-pink-950">📥 Import hàng loạt (JSON / CSV / Excel — hỗ trợ price = 0đ quà tặng &amp; cột stock tồn kho)</p>
              <input type="file" accept=".json,.csv,.xlsx,.xls" onChange={e => setBulkFile(e.target.files?.[0] || null)} className="text-xs" />
              <textarea value={bulkText} onChange={e => setBulkText(e.target.value)} rows={5}
                placeholder={'[{"name":"Phở chay đặc biệt","price":65000,"salePrice":55000,"stock":30,"category":"food","unit":"tô"}]'}
                className={inp + ' font-mono text-xs'} />
              {bulkRes && <p className="text-xs font-bold text-pink-800 bg-pink-50 p-3 rounded-xl">{bulkRes}</p>}
              <button onClick={handleBulkImport} disabled={bulkBusy || (!bulkFile && !bulkText.trim())}
                className="bg-cta-gradient text-white font-black text-xs px-5 py-2.5 rounded-xl disabled:opacity-40">
                {bulkBusy ? '⏳ Đang import...' : '🚀 Chạy Import'}
              </button>
            </div>
          )}

          {filteredProds.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center text-zinc-400 text-sm border border-pink-100">
              {products.length === 0 ? <>Chưa có sản phẩm. <Link href="/dang-bai" className="text-pink-700 font-bold underline">Đăng miễn phí ngay →</Link></> : 'Không có sản phẩm nào trong bộ lọc này.'}
            </div>
          ) : filteredProds.map(p => {
            const { finalPrice, strikePrice, discountPct, isOnSale, isFreeGift } = getSaleInfo(p)
            const st = getStockInfo(p)
            return (
            <div key={p.id} className={`rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center gap-3 ${
              isFreeGift ? 'bg-gradient-to-r from-amber-50/90 to-rose-50/60 border-2 border-amber-300' : 'bg-white border border-pink-100'
            }`}>
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-14 h-14 rounded-xl bg-pink-50 overflow-hidden flex-shrink-0 flex items-center justify-center">
                  {p.images?.[0] ? <img src={p.images[0]} alt="" className="w-full h-full object-cover" /> : '🪷'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Link href={`/san-pham/${p.id}`} className="font-bold text-sm text-zinc-900 hover:text-pink-700 line-clamp-1">{p.name}</Link>
                    {isFreeGift && <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-500 to-rose-500 text-white">🎁 TẶNG TRI ÂN · 0Đ</span>}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs mt-0.5 flex-wrap">
                    {isFreeGift ? (
                      <span className="font-black text-amber-700">0đ (Miễn phí)</span>
                    ) : (
                      <>
                        <span className="font-black text-rose-600">{fmtVnd(finalPrice)}</span>
                        {isOnSale && <span className="text-[11px] text-zinc-400 line-through">{fmtVnd(strikePrice)}</span>}
                        {isOnSale && <span className="text-[10px] bg-yellow-300 text-rose-600 font-black px-1.5 py-0.5 rounded">-{discountPct}%</span>}
                      </>
                    )}
                    <span className="text-zinc-400">· Bán {p.soldCount || 0}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${p.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-600'}`}>{p.status === 'active' ? 'Đang bán' : 'Đang ẩn'}</span>
                  </div>
                </div>
              </div>

              {/* Bộ tăng/giảm tồn kho nhanh 1 chạm + nút sửa */}
              <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap border-t sm:border-t-0 border-pink-100 pt-2 sm:pt-0">
                <div className={`inline-flex items-center gap-1 rounded-xl border px-1.5 py-1 text-xs font-extrabold ${
                  st.isOutOfStock ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : st.isLowStock ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}>
                  <button type="button" onClick={() => quickAdjustStock(p, -1)} title="Giảm 1"
                    className="w-6 h-6 rounded-lg bg-white border border-black/10 font-black hover:bg-zinc-50">−</button>
                  <button type="button"
                    onClick={() => setPriceEdit({ id: p.id, name: p.name, price: p.price ?? '', salePrice: p.salePrice || '', stock: p.stock ?? '' })}
                    className="px-1.5 text-[11px] whitespace-nowrap">
                    📦 {st.tracked ? (st.isOutOfStock ? 'Hết (0)' : `Kho: ${st.count}`) : 'Kho: ∞'}
                  </button>
                  <button type="button" onClick={() => quickAdjustStock(p, 1)} title="Tăng 1"
                    className="w-6 h-6 rounded-lg bg-white border border-black/10 font-black hover:bg-zinc-50">+</button>
                </div>

                <div className="flex gap-1.5">
                  <button onClick={() => setPriceEdit({ id: p.id, name: p.name, price: p.price ?? '', salePrice: p.salePrice || '', stock: p.stock ?? '' })}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 text-xs font-bold">Giá / Kho</button>
                  <button onClick={() => updateProduct(p.id, { status: p.status === 'paused' ? 'active' : 'paused' }).then(loadAll)}
                    className="px-2.5 py-1.5 rounded-lg bg-pink-50 text-pink-700 text-xs font-bold">{p.status === 'paused' ? 'Hiện' : 'Ẩn'}</button>
                  <button onClick={() => confirm(`Xoá "${p.name}"?`) && deleteProduct(p.id).then(loadAll)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold">Xoá</button>
                </div>
              </div>
            </div>
          )})}
        </div>
        )
      })()}

      {/* ════════ TAB BÀI VIẾT ĂN CHAY SỐNG KHOẺ CỦA TÔI ════════ */}
      {tab === 'articles' && (
        <div className="space-y-3">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <p className="font-black text-emerald-950">🌿 Quản lý bài viết Ăn Chay Sống Khoẻ ({myArticles.length})</p>
              <p className="text-emerald-800">Thêm, sửa, ẩn hoặc xoá bài viết chia sẻ của bạn &amp; nhà hàng.</p>
            </div>
            <button type="button" onClick={() => setArtModal({ article: null })}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-sm">
              ✍️ Viết bài mới
            </button>
          </div>

          {myArticles.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-pink-100 space-y-2">
              <p className="text-4xl">🌿</p>
              <p className="text-sm font-bold text-zinc-600">Bạn chưa đăng bài viết nào.</p>
              <button type="button" onClick={() => setArtModal({ article: null })}
                className="inline-block bg-emerald-600 text-white text-xs font-black px-5 py-2.5 rounded-xl">
                ✍️ Viết bài đầu tiên
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {myArticles.map(a => (
                <div key={a.id} className="flex flex-col relative">
                  {a.status !== 'published' && (
                    <span className="absolute top-2 right-2 z-10 bg-zinc-900/85 text-yellow-300 text-[10px] font-black px-2 py-0.5 rounded-md">
                      🙈 Đang tạm ẩn
                    </span>
                  )}
                  <div className={a.status !== 'published' ? 'opacity-65' : ''}>
                    <ArticleCard a={a} />
                  </div>
                  <div className="mt-1.5 flex gap-1.5 justify-end bg-white border border-emerald-200 rounded-xl p-1.5 shadow-sm">
                    <button type="button" onClick={() => setArtModal({ article: a })}
                      className="px-3 py-1 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-800 text-xs font-extrabold">✏️ Sửa</button>
                    <button type="button" onClick={() => updateArticleStatus(a.id, a.status === 'published' ? 'hidden' : 'published').then(() => { flash('✅ Đã đổi trạng thái bài viết'); loadAll() })}
                      className="px-3 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-extrabold">
                      {a.status === 'published' ? '🙈 Ẩn' : '👁️ Hiện'}
                    </button>
                    <button type="button" onClick={() => confirm(`Xoá bài "${a.title}"?`) && deleteArticle(a.id).then(() => { flash('🗑️ Đã xoá bài viết'); loadAll() })}
                      className="px-3 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-extrabold">🗑️ Xoá</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {artModal && (
        <ArticleFormModal
          article={artModal.article}
          authorId={user.uid}
          authorName={profile?.displayName || user.displayName}
          shop={shop}
          onClose={() => setArtModal(null)}
          onSaved={(_slug, isEdit) => {
            setArtModal(null)
            flash(isEdit ? '✅ Đã cập nhật bài viết!' : '🌿 Đã đăng bài Ăn Chay Sống Khoẻ thành công!')
            loadAll()
          }}
        />
      )}

      {/* ════════ TAB 4: HỒ SƠ NHÀ HÀNG / SHOP ════════ */}
      {tab === 'shop' && (
        <form onSubmit={handleSaveShop} className="bg-white rounded-2xl border border-pink-100 p-5 space-y-4 shadow-sm">
          <h2 className="font-black text-base text-pink-950">🏪 Hồ Sơ Nhà Hàng &amp; Số Tài Khoản</h2>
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
            <div><label className="text-xs font-bold text-zinc-500">Giờ mở cửa</label><input value={sForm.hours} onChange={e => setSForm(p => ({ ...p, hours: e.target.value }))} placeholder="07:00 - 21:00" className={inp} /></div>
            <div className="sm:col-span-2">
              <AddressSelector
                value={sForm.addressDetail}
                onChange={v => setSForm(p => ({ ...p, addressDetail: v, address: v.fullAddress || p.address, province: v.canonicalProvince || p.province }))}
                label="Địa chỉ Nhà hàng / Nơi nhận hàng (Chọn từ danh sách)"
                legacyAddress={!sForm.addressDetail?.provinceCode ? sForm.address : ''}
                required={!sForm.address}
              />
            </div>
            <div className="sm:col-span-2"><label className="text-xs font-bold text-zinc-500">Link Facebook</label><input value={sForm.facebook} onChange={e => setSForm(p => ({ ...p, facebook: e.target.value }))} className={inp} /></div>
            <div className="sm:col-span-2"><label className="text-xs font-bold text-zinc-500">Giới thiệu</label><textarea value={sForm.bio} onChange={e => setSForm(p => ({ ...p, bio: e.target.value }))} rows={2} className={inp} /></div>
          </div>

          <div className="border-t border-pink-50 pt-3">
            <p className="font-bold text-sm text-pink-950 mb-2">🏦 Số tài khoản (hiển thị cho khách chọn Chuyển khoản)</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input value={sForm.bankName} onChange={e => setSForm(p => ({ ...p, bankName: e.target.value }))} placeholder="Ngân hàng" className={inp} />
              <input value={sForm.bankAccount} onChange={e => setSForm(p => ({ ...p, bankAccount: e.target.value }))} placeholder="Số tài khoản" className={inp} />
              <input value={sForm.bankOwner} onChange={e => setSForm(p => ({ ...p, bankOwner: e.target.value }))} placeholder="Tên chủ TK" className={inp} />
            </div>
          </div>

          <ImagePicker value={sForm.menuPhotos} onChange={v => setSForm(p => ({ ...p, menuPhotos: v }))} max={6} folder="menus" label="Ảnh chụp thực đơn" />
          <ImagePicker value={sForm.spaceImages} onChange={v => setSForm(p => ({ ...p, spaceImages: v }))} max={6} folder="spaces" label="Ảnh không gian quán" />

          <div className="border-t border-pink-50 pt-3 space-y-2">
            <div className="flex justify-between items-center">
              <p className="font-bold text-sm">📋 Menu tham khảo tại quán ({sForm.sampleMenu.length})</p>
              <button type="button" onClick={() => setSForm(p => ({ ...p, sampleMenu: [...p.sampleMenu, { name: '', price: 0, category: 'Món chính' }] }))} className="text-xs font-extrabold text-pink-700">+ Thêm món</button>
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

      {/* ════════ TAB 5: QUẢN LÝ TÀI KHOẢN & SỔ ĐỊA CHỈ SHOPEE ════════ */}
      {tab === 'account' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8 space-y-4">
            {/* Hồ sơ cá nhân */}
            <form onSubmit={handleSaveAccount} className="bg-white rounded-2xl border border-pink-100 p-5 space-y-4 shadow-sm">
              <h2 className="font-black text-base text-pink-950">👤 Hồ Sơ Tài Khoản</h2>
              <ImagePicker value={accForm.avatar} onChange={v => setAccForm(p => ({ ...p, avatar: v }))} max={1} folder="avatars" label="Ảnh đại diện" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="text-xs font-bold text-zinc-500">Họ và tên *</label><input value={accForm.displayName} onChange={e => setAccForm(p => ({ ...p, displayName: e.target.value }))} required className={inp} /></div>
                <div><label className="text-xs font-bold text-zinc-500">Email đăng nhập</label><input value={user.email || ''} disabled className={inp + ' bg-zinc-50 text-zinc-400'} /></div>
                <div><label className="text-xs font-bold text-zinc-500">Số điện thoại</label><input value={accForm.phone} onChange={e => setAccForm(p => ({ ...p, phone: e.target.value }))} inputMode="tel" placeholder="0901234567" className={inp} /></div>
                <div><label className="text-xs font-bold text-zinc-500">Số Zalo</label><input value={accForm.zalo} onChange={e => setAccForm(p => ({ ...p, zalo: e.target.value }))} inputMode="tel" placeholder="0901234567" className={inp} /></div>
              </div>
              <button type="submit" disabled={savingAcc} className="w-full py-2.5 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">
                {savingAcc ? '⏳ Đang lưu...' : '💾 Lưu hồ sơ cá nhân'}
              </button>
            </form>

            {/* Sổ Địa Chỉ Nhận Hàng chuẩn Shopee */}
            <div className="bg-white rounded-2xl border border-pink-100 p-5 space-y-3.5 shadow-sm">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h2 className="font-black text-base text-pink-950">📍 Sổ Địa Chỉ Nhận Hàng ({savedAddresses.length})</h2>
                  <p className="text-xs text-zinc-500">Chọn chuẩn hành chính 2 cấp: 34 Tỉnh/Thành → Phường/Xã/Đặc khu</p>
                </div>
                <button type="button" onClick={() => setShowAddAddr(v => !v)}
                  className="px-3.5 py-2 rounded-xl bg-cta-gradient text-white text-xs font-black shadow-sm">
                  {showAddAddr ? '✕ Đóng' : '+ Thêm địa chỉ mới'}
                </button>
              </div>

              {showAddAddr && (
                <form onSubmit={handleAddSavedAddress} className="border-2 border-pink-200 rounded-2xl p-4 space-y-3 bg-pink-50/30">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="text-[11px] font-bold text-zinc-500">Loại địa chỉ</label>
                      <select value={newAddrForm.label} onChange={e => setNewAddrForm(p => ({ ...p, label: e.target.value }))} className={inp}>
                        <option>Nhà riêng</option><option>Văn phòng</option><option>Khác</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-zinc-500">Người nhận *</label>
                      <input value={newAddrForm.recipientName} onChange={e => setNewAddrForm(p => ({ ...p, recipientName: e.target.value }))} required placeholder="Họ và tên" className={inp} />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-zinc-500">SĐT nhận hàng *</label>
                      <input value={newAddrForm.phone} onChange={e => setNewAddrForm(p => ({ ...p, phone: e.target.value }))} required inputMode="tel" placeholder="0901234567" className={inp} />
                    </div>
                  </div>
                  <AddressSelector
                    value={newAddrForm.addressDetail}
                    onChange={v => setNewAddrForm(p => ({ ...p, addressDetail: v }))}
                    label="Chọn địa chỉ nhận hàng"
                    required={true}
                    compact={true}
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-cta-gradient text-white font-black text-xs shadow">
                    💾 Lưu vào Sổ địa chỉ
                  </button>
                </form>
              )}

              {savedAddresses.length === 0 ? (
                <p className="text-xs text-zinc-400 text-center py-5">Chưa có địa chỉ nào được lưu. Bấm "+ Thêm địa chỉ mới" để đặt hàng 1 chạm!</p>
              ) : (
                <div className="space-y-2">
                  {savedAddresses.map(a => (
                    <div key={a.id} className={`p-3.5 rounded-2xl border flex flex-wrap items-start justify-between gap-2 text-xs ${a.isDefault ? 'border-pink-400 bg-pink-50/50' : 'border-zinc-200'}`}>
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">{a.label}</span>
                          <strong className="text-zinc-900">{a.recipientName}</strong>
                          <span className="text-zinc-500">· {a.phone}</span>
                          {a.isDefault && <span className="px-2 py-0.5 rounded bg-pink-600 text-white font-black text-[10px]">Mặc định</span>}
                        </div>
                        <p className="text-zinc-700 leading-relaxed">{a.fullAddress}</p>
                      </div>
                      <div className="flex gap-1.5 flex-shrink-0">
                        {!a.isDefault && (
                          <button type="button" onClick={() => handleSetDefaultAddr(a.id)} className="px-2.5 py-1 rounded-lg bg-pink-50 text-pink-700 font-bold">
                            Đặt mặc định
                          </button>
                        )}
                        <button type="button" onClick={() => handleDeleteSavedAddr(a.id)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 font-bold">
                          Xoá
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-4 space-y-3">
            <div className="bg-white rounded-2xl border border-pink-100 p-5 space-y-3 shadow-sm">
              <h3 className="font-black text-sm text-pink-950">🔐 Bảo mật tài khoản</h3>
              <p className="text-xs text-zinc-500">Gửi link đổi mật khẩu an toàn về email <strong>{user.email}</strong>.</p>
              <button type="button" onClick={async () => {
                try { await resetPassword(user.email); flash('✅ Đã gửi email đổi mật khẩu! Kiểm tra hộp thư của bạn.') }
                catch (ex) { flash('❌ ' + ex.message) }
              }} className="w-full py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-800 font-extrabold text-xs border border-pink-200">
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
