'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import {
  getMyShop, saveShopProfile, listProducts, updateProduct, deleteProduct,
  listOrdersBySeller, sendShippingQuote, updateOrderStatus, createProduct, parseBulkFile, getAdminContact,
} from '@/lib/db'
import {
  PROVINCES, SHOP_TYPES, VEGAN_TYPES, MENU_CATS, ORDER_STATUS, PAYMENT_MAP,
  FREE_PRODUCT_LIMIT, isUserVip, fmtVnd, fmtMoney, fmtDate, slugify, buildZalo, buildTel,
} from '@/lib/constants'
import ImagePicker from '@/components/ImagePicker'

const inp = 'w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-600'

export default function DashboardPage() {
  const { user, profile, loading } = useAuth()
  const [tab, setTab]           = useState('orders')
  const [shop, setShop]         = useState(null)
  const [orders, setOrders]     = useState([])
  const [products, setProducts] = useState([])
  const [msg, setMsg]           = useState('')

  // Shipping Quote input state per orderId: { [orderId]: { fee: '', note: '' } }
  const [quoteInputs, setQuoteInputs] = useState({})
  const [quotingId, setQuotingId]     = useState('')
  const [adminCt, setAdminCt]         = useState({ zaloAdmin: '', phoneAdmin: '' })
  const [showVipPop, setShowVipPop]   = useState(false)

  const vip = isUserVip(profile)
  const remainingFree = Math.max(0, FREE_PRODUCT_LIMIT - products.length)

  const [sForm, setSForm] = useState({
    name: '', slug: '', type: 'restaurant', veganType: 'thuần chay', bio: '',
    phone: '', zalo: '', facebook: '', province: '', address: '', hours: '07:00 - 21:00',
    pickupAvailable: true, deliveryAvailable: true,
    bankName: '', bankAccount: '', bankOwner: '',
    logo: [], cover: [], menuPhotos: [], spaceImages: [], sampleMenu: [],
  })
  const [savingShop, setSavingShop] = useState(false)
  const [bulkText, setBulkText]     = useState('')
  const [bulkFile, setBulkFile]     = useState(null)
  const [bulkBusy, setBulkBusy]     = useState(false)
  const [bulkRes, setBulkRes]       = useState('')

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab')
    if (['orders', 'products', 'import', 'shop'].includes(t)) setTab(t)
  }, [])

  async function loadAll() {
    if (!user) return
    const [s, o, p, ct] = await Promise.all([
      getMyShop(user.uid).catch(() => null),
      listOrdersBySeller(user.uid).catch(() => []),
      listProducts({ sellerId: user.uid, status: 'all', pageSize: 100 }).then(r => r.items).catch(() => []),
      getAdminContact().catch(() => ({ zaloAdmin: '', phoneAdmin: '' })),
    ])
    setShop(s); setOrders(o); setProducts(p); setAdminCt(ct)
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
  }
  useEffect(() => { loadAll() }, [user])

  if (loading) return <div className="p-10 text-center text-zinc-400">⏳ Đang tải...</div>
  if (!user) return (
    <div className="max-w-md mx-auto p-8 mt-8 bg-white rounded-3xl text-center space-y-3 border border-purple-100">
      <p className="font-black text-lg text-purple-950">Đăng nhập để vào Kênh Nhà Hàng / Người Bán</p>
      <Link href="/dang-nhap" className="inline-block bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-full">Đăng nhập</Link>
    </div>
  )

  function setQ(oid, field, val) {
    setQuoteInputs(prev => ({ ...prev, [oid]: { ...(prev[oid] || { fee: '', note: '' }), [field]: val } }))
  }

  async function handleSendQuote(o) {
    const q = quoteInputs[o.id] || { fee: o.shippingFee ?? '', note: o.shippingQuoteNote || '' }
    if (q.fee === '' || q.fee === undefined) return alert('Vui lòng nhập phí giao hàng (nhập 0 nếu miễn phí ship)')
    setQuotingId(o.id)
    try {
      await sendShippingQuote(o.id, o.subtotal, q.fee, q.note)
      setMsg(`✅ Đã gửi báo giá phí ship ${fmtMoney(q.fee)} cho đơn #${o.orderCode} — Đang chờ khách xác nhận!`)
      await loadAll()
    } catch (ex) { alert('Lỗi: ' + ex.message) }
    setQuotingId('')
  }

  async function handleSaveShop(e) {
    e.preventDefault(); setSavingShop(true); setMsg('')
    try {
      const saved = await saveShopProfile(shop?.id || user.uid, user.uid, { ...sForm, logo: sForm.logo[0] || '', cover: sForm.cover[0] || '' })
      setShop(saved); setMsg('✅ Đã lưu hồ sơ Nhà hàng & Gian hàng!')
    } catch (ex) { setMsg('❌ ' + ex.message) }
    setSavingShop(false)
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
      let ok = 0, fail = 0
      for (const row of rows.slice(0, maxCanAdd)) {
        const name = row.name || row.ten || row['tên']
        if (!name) { fail++; continue }
        await createProduct(user.uid, shop, {
          name, description: row.description || row.moTa || '', category: row.category || 'food',
          unit: row.unit || row.donVi || '', price: row.price || row.gia || 0,
          originalPrice: row.originalPrice || 0,
          shippingMethods: ['pickup', 'delivery'],
          province: row.province || shop?.province || 'Chưa phân loại',
          images: row.images ? (Array.isArray(row.images) ? row.images : [String(row.images)]) : [],
        }, true, vip)
        ok++
      }
      const cappedMsg = (!vip && rows.length > maxCanAdd) ? ` (giới hạn ${FREE_PRODUCT_LIMIT} SP miễn phí — nâng VIP để nhập hết)` : ''
      setBulkRes(`✅ Đã nhập ${ok} sản phẩm${fail ? `, bỏ qua ${fail} dòng` : ''}${cappedMsg}`)
      setBulkText(''); setBulkFile(null); loadAll()
    } catch (ex) { setBulkRes('❌ ' + ex.message) }
    setBulkBusy(false)
  }

  const actionNeeded = orders.filter(o => o.status === 'pending' || o.status === 'preparing').length

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 py-5 space-y-4">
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
              <Link href="/nang-cap-vip" className="w-full py-2.5 rounded-xl bg-purple-50 text-purple-800 font-bold text-xs">📝 Gửi yêu cầu trực tuyến cho Admin</Link>
              <button onClick={() => setShowVipPop(false)} className="text-xs text-zinc-400 font-bold pt-1">Đóng</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-mall-gradient text-white rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-xs text-yellow-300 font-extrabold uppercase">Kênh Nhà Hàng / Người Bán</p>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-yellow-400 text-purple-950">
              {vip ? '⭐ VIP · Không giới hạn SP' : '💯 Miễn phí 0đ hoa hồng'}
            </span>
          </div>
          <h1 className="text-xl font-black mt-0.5">{shop?.name || profile?.displayName || user.email}</h1>
          <div className="flex gap-3 text-xs text-purple-100 mt-1">
            <span>🛍️ {products.length} sản phẩm</span>
            <span>📦 {orders.length} đơn bán</span>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {shop?.slug && <Link href={`/shop/${shop.slug}`} className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3.5 py-2 rounded-full">🏪 Xem gian hàng →</Link>}
          <Link href="/don-hang" className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3.5 py-2 rounded-full">📦 Đơn tôi mua</Link>
          <Link href="/dang-bai" className="bg-yellow-400 text-purple-950 text-xs font-black px-4 py-2 rounded-full">+ Đăng sản phẩm</Link>
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar bg-white p-1.5 rounded-2xl border border-purple-100">
        {[
          ['orders', `📦 Đơn bán & Báo giá${actionNeeded ? ` (${actionNeeded})` : ''}`],
          ['products', `🛍️ Sản phẩm (${products.length}${vip ? '' : `/${FREE_PRODUCT_LIMIT}`})`],
          ['import', '📥 Import Excel/JSON'],
          ['shop', '🏪 Hồ sơ Nhà hàng & STK'],
        ].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-extrabold ${tab === k ? 'bg-cta-gradient text-white' : 'text-zinc-600 hover:bg-purple-50'}`}>
            {l}
          </button>
        ))}
      </div>

      {msg && <div className="bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold px-4 py-3 rounded-xl">{msg}</div>}

      {/* TAB 1: ORDERS + SHIPPING QUOTE TOOL */}
      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? <div className="bg-white rounded-2xl p-10 text-center text-zinc-400 text-sm">Chưa có đơn hàng nào.</div>
          : orders.map(o => {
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

                {/* Buyer Contact + Address */}
                <div className="text-xs text-zinc-700 space-y-1 bg-purple-50/50 p-3 rounded-xl">
                  <p>
                    <strong>Khách hàng:</strong> {o.buyerName} ·{' '}
                    <a href={`tel:${o.buyerPhone}`} className="text-purple-700 font-black underline">📞 {o.buyerPhone}</a>
                    {buildZalo(o.buyerPhone) && <a href={buildZalo(o.buyerPhone)} target="_blank" rel="noreferrer" className="ml-2 text-blue-600 font-bold">💬 Zalo</a>}
                  </p>
                  <p><strong>Địa chỉ:</strong> {o.buyerAddress}</p>
                  {o.buyerNote && <p><strong>Ghi chú khách:</strong> {o.buyerNote}</p>}
                  <p><strong>Thanh toán (tự thoả thuận):</strong> {pm.icon} <strong>{pm.label}</strong></p>
                </div>

                {/* Items + Totals */}
                <div className="text-xs space-y-1 px-1">
                  {(o.items || []).map((it, i) => (
                    <div key={i} className="flex justify-between"><span>{it.name} × {it.qty}</span><span className="font-bold">{fmtMoney(it.price * it.qty)}</span></div>
                  ))}
                  <div className="flex justify-between text-zinc-500 pt-1 border-t border-purple-50">
                    <span>Phí giao hàng</span>
                    <span className="font-bold text-purple-800">
                      {isPickup ? '0đ (Miễn phí)' : (o.status === 'pending' ? 'Chưa báo giá' : fmtMoney(o.shippingFee))}
                    </span>
                  </div>
                  <div className="flex justify-between font-black text-sm">
                    <span>Tổng đơn</span>
                    <span className="text-rose-600">{fmtMoney(o.totalVnd)}</span>
                  </div>
                </div>

                {/* CÔNG CỤ BÁO GIÁ GIAO HÀNG (cho đơn Giao tận nơi ở trạng thái pending hoặc quoted) */}
                {!isPickup && (o.status === 'pending' || o.status === 'quoted') && (
                  <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-3.5 space-y-2.5">
                    <p className="text-xs font-black text-amber-900">
                      💬 {o.status === 'pending' ? 'Công cụ báo giá giao hàng (gọi khách & nhập phí ship để khách xác nhận):' : 'Đã gửi báo giá — Chờ khách bấm xác nhận (có thể cập nhật lại giá nếu vừa thoả thuận lại):'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="number" min="0"
                        value={qVal.fee}
                        onChange={e => setQ(o.id, 'fee', e.target.value)}
                        placeholder="Phí ship (VNĐ, VD: 25000)"
                        className="sm:col-span-4 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold focus:outline-none focus:border-purple-600"
                      />
                      <input
                        value={qVal.note}
                        onChange={e => setQ(o.id, 'note', e.target.value)}
                        placeholder="Ghi chú giao hàng (VD: Giao trong 30p qua Grab/Ahamove)"
                        className="sm:col-span-5 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs focus:outline-none focus:border-purple-600"
                      />
                      <button
                        type="button"
                        disabled={quotingId === o.id}
                        onClick={() => handleSendQuote(o)}
                        className="sm:col-span-3 py-2 px-3 rounded-xl bg-cta-gradient text-white text-xs font-black shadow-sm">
                        {quotingId === o.id ? '⏳...' : (o.status === 'quoted' ? '🔄 Gửi lại giá' : '📤 Gửi báo giá')}
                      </button>
                    </div>
                    {o.status === 'quoted' && (
                      <p className="text-[11px] text-fuchsia-700 font-bold">
                        ⏳ Đã báo phí ship <strong>{fmtMoney(o.shippingFee)}</strong>{o.shippingQuoteNote ? ` (${o.shippingQuoteNote})` : ''} — đang chờ khách xác nhận.
                      </p>
                    )}
                  </div>
                )}

                {/* Workflow Action Buttons */}
                <div className="flex gap-2 flex-wrap pt-1">
                  {/* Đơn nhận tại nhà hàng: xác nhận chuẩn bị ngay */}
                  {isPickup && o.status === 'pending' && (
                    <button onClick={() => updateOrderStatus(o.id, 'preparing').then(loadAll)}
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-black">
                      ✅ Xác nhận &amp; Chuẩn bị hàng
                    </button>
                  )}

                  {/* Sau khi khách đồng ý phí ship (preparing) -> Giao hàng */}
                  {o.status === 'preparing' && (
                    <button onClick={() => updateOrderStatus(o.id, 'shipping').then(loadAll)}
                      className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-black">
                      {isPickup ? '📦 Hàng đã xong — Báo khách ghé lấy' : '🚚 Chuẩn bị xong — Bắt đầu giao hàng'}
                    </button>
                  )}

                  {/* Đang giao / Sẵn sàng nhận -> Hoàn thành */}
                  {o.status === 'shipping' && (
                    <button onClick={() => updateOrderStatus(o.id, 'completed').then(loadAll)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black">
                      🎉 Hoàn thành đơn hàng
                    </button>
                  )}

                  {['pending', 'quoted', 'preparing'].includes(o.status) && (
                    <button onClick={() => confirm('Huỷ đơn hàng này?') && updateOrderStatus(o.id, 'cancelled', 'Nhà hàng huỷ đơn').then(loadAll)}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold">
                      ❌ Huỷ đơn
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* TAB 2: PRODUCTS + FREE 10 QUOTA */}
      {tab === 'products' && (
        <div className="space-y-3">
          {!vip && products.length >= FREE_PRODUCT_LIMIT && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-black text-amber-950">⭐ Bạn đã đăng {products.length} / {FREE_PRODUCT_LIMIT} sản phẩm miễn phí</p>
                <p className="text-amber-900">Muốn đăng nhiều hơn {FREE_PRODUCT_LIMIT} sản phẩm? Liên hệ Admin để mở gói VIP không giới hạn.</p>
              </div>
              <button onClick={() => setShowVipPop(true)} className="px-4 py-2 rounded-xl bg-cta-gradient text-white font-black">
                💬 Liên hệ Admin
              </button>
            </div>
          )}

          {products.length === 0 ? <div className="bg-white rounded-2xl p-10 text-center text-zinc-400 text-sm">Chưa có sản phẩm. <Link href="/dang-bai" className="text-purple-700 font-bold underline">Đăng ngay →</Link></div>
          : products.map(p => (
            <div key={p.id} className="bg-white rounded-2xl border border-purple-100 p-3 flex items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-purple-50 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {p.images?.[0] ? <img src={p.images[0]} alt="" className="w-full h-full object-cover" /> : '🪷'}
              </div>
              <div className="flex-1 min-w-0">
                <Link href={`/san-pham/${p.id}`} className="font-bold text-sm text-zinc-900 hover:text-purple-700 line-clamp-1">{p.name}</Link>
                <div className="flex items-center gap-2 text-xs mt-0.5 flex-wrap">
                  <span className="font-black text-rose-600">{fmtVnd(p.price)}</span>
                  <span className="text-[10px] bg-purple-50 text-purple-700 font-bold px-1.5 py-0.5 rounded">{p.status}</span>
                </div>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => updateProduct(p.id, { status: p.status === 'paused' ? 'active' : 'paused' }).then(loadAll)}
                  className="px-2.5 py-1.5 rounded-lg bg-purple-50 text-purple-700 text-xs font-bold">{p.status === 'paused' ? 'Hiện' : 'Ẩn'}</button>
                <button onClick={() => confirm(`Xoá "${p.name}"?`) && deleteProduct(p.id).then(loadAll)}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold">Xoá</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: BULK IMPORT */}
      {tab === 'import' && (
        <div className="bg-white rounded-2xl border border-purple-100 p-5 space-y-4">
          <h2 className="font-black text-base text-purple-950">📥 Import Sản Phẩm Hàng Loạt (JSON / CSV / Excel)</h2>
          <p className="text-xs text-zinc-500">
            {vip ? '⭐ Tài khoản VIP: import không giới hạn số lượng.' : `Tài khoản thường còn nhập được tối đa ${remainingFree} sản phẩm miễn phí.`}
          </p>
          <input type="file" accept=".json,.csv,.xlsx,.xls" onChange={e => setBulkFile(e.target.files?.[0] || null)} className="text-xs" />
          <textarea value={bulkText} onChange={e => setBulkText(e.target.value)} rows={7}
            placeholder={'[{"name":"Phở chay đặc biệt","price":55000,"category":"food","unit":"tô"}]'}
            className={inp + ' font-mono text-xs'} />
          {bulkRes && <p className="text-xs font-bold text-purple-800 bg-purple-50 p-3 rounded-xl">{bulkRes}</p>}
          <button onClick={handleBulkImport} disabled={bulkBusy || (!bulkFile && !bulkText.trim())}
            className="bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-xl disabled:opacity-40">
            {bulkBusy ? '⏳ Đang import...' : '🚀 Bắt đầu Import'}
          </button>
        </div>
      )}

      {/* TAB 4: SHOP SETTINGS */}
      {tab === 'shop' && (
        <form onSubmit={handleSaveShop} className="bg-white rounded-2xl border border-purple-100 p-5 space-y-4 shadow-sm">
          <h2 className="font-black text-base text-purple-950">🏪 Hồ Sơ Nhà Hàng &amp; Thông Tin Chuyển Khoản</h2>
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
    </div>
  )
}
