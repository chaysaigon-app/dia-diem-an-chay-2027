'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import {
  getShopByUid, saveShop, listProducts, updateProduct, deleteProduct,
  listOrdersBySeller, updateOrderStatus, listRecipes, deleteRecipe,
  createProduct, parseBulkFile,
} from '@/lib/db'
import { PROVINCES, ORDER_STATUS, fmtVnd, fmtDate, slugify, buildZalo } from '@/lib/constants'
import ImagePicker from '@/components/ImagePicker'

const inp = 'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-green-500'

export default function DashboardPage() {
  const { user, profile, loading } = useAuth()
  const [tab, setTab]           = useState('orders') // orders | products | import | recipes | shop
  const [shop, setShop]         = useState(null)
  const [orders, setOrders]     = useState([])
  const [products, setProducts] = useState([])
  const [recipes, setRecipes]   = useState([])
  const [msg, setMsg]           = useState('')

  // Shop form
  const [sForm, setSForm] = useState({
    name: '', slug: '', type: 'shop', bio: '', phone: '', zalo: '', facebook: '',
    province: '', address: '', deliveryNation: true,
    bankName: '', bankAccount: '', bankOwner: '', logo: [], cover: [],
  })
  const [savingShop, setSavingShop] = useState(false)

  // Bulk import
  const [bulkText, setBulkText] = useState('')
  const [bulkFile, setBulkFile] = useState(null)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkRes, setBulkRes]   = useState('')

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab')
    if (['orders', 'products', 'import', 'recipes', 'shop'].includes(t)) setTab(t)
  }, [])

  async function loadAll() {
    if (!user) return
    const [s, o, p, rec] = await Promise.all([
      getShopByUid(user.uid).catch(() => null),
      listOrdersBySeller(user.uid).catch(() => []),
      listProducts({ sellerId: user.uid, status: 'all', pageSize: 100 }).then(r => r.items).catch(() => []),
      listRecipes({ authorId: user.uid, status: 'all', pageSize: 50 }).then(r => r.items).catch(() => []),
    ])
    setShop(s); setOrders(o); setProducts(p); setRecipes(rec)
    if (s) {
      setSForm({
        name: s.name || '', slug: s.slug || '', type: s.type || 'shop', bio: s.bio || '',
        phone: s.phone || '', zalo: s.zalo || '', facebook: s.facebook || '',
        province: s.province || '', address: s.address || '', deliveryNation: Boolean(s.deliveryNation),
        bankName: s.bankName || '', bankAccount: s.bankAccount || '', bankOwner: s.bankOwner || '',
        logo: s.logo ? [s.logo] : [], cover: s.cover ? [s.cover] : [],
      })
    } else if (profile) {
      setSForm(f => ({
        ...f,
        name: profile.displayName || '',
        slug: slugify(profile.displayName || ''),
        phone: profile.phone || '',
      }))
    }
  }

  useEffect(() => { loadAll() }, [user])

  if (loading) return <div className="p-10 text-center text-gray-400">⏳ Đang tải...</div>
  if (!user) return (
    <div className="max-w-md mx-auto p-8 mt-8 bg-white rounded-3xl text-center space-y-3 border border-green-100">
      <p className="font-black text-lg">Đăng nhập để vào Kênh người bán</p>
      <Link href="/dang-nhap" className="inline-block bg-green-600 text-white font-bold text-sm px-6 py-2.5 rounded-full">Đăng nhập</Link>
    </div>
  )

  async function handleSaveShop(e) {
    e.preventDefault(); setSavingShop(true); setMsg('')
    try {
      const saved = await saveShop(user.uid, {
        ...sForm,
        logo: sForm.logo[0] || '',
        cover: sForm.cover[0] || '',
      })
      setShop(saved)
      setMsg('✅ Đã lưu thông tin gian hàng!')
    } catch (ex) { setMsg('❌ ' + ex.message) }
    setSavingShop(false)
  }

  async function handleBulkImport() {
    setBulkBusy(true); setBulkRes('')
    try {
      const rows = await parseBulkFile(bulkFile || bulkText)
      let ok = 0, fail = 0
      for (const row of rows) {
        const name = row.name || row.ten || row['tên']
        if (!name) { fail++; continue }
        await createProduct(user.uid, shop, {
          name,
          description: row.description || row.moTa || '',
          category: row.category || 'food',
          unit: row.unit || row.donVi || '',
          price: row.price || row.gia || 0,
          originalPrice: row.originalPrice || 0,
          shippingFee: row.shippingFee || 0,
          deliveryMode: row.deliveryMode || 'both',
          province: row.province || shop?.province || 'Chưa phân loại',
          images: row.images ? (Array.isArray(row.images) ? row.images : [String(row.images)]) : [],
        }, true)
        ok++
      }
      setBulkRes(`✅ Đã nhập ${ok} sản phẩm${fail ? ` (bỏ qua ${fail} dòng thiếu tên)` : ''}`)
      setBulkText(''); setBulkFile(null)
      await loadAll()
    } catch (ex) { setBulkRes('❌ ' + ex.message) }
    setBulkBusy(false)
  }

  const pendingOrders = orders.filter(o => o.status === 'pending').length

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#052e16] to-[#15803d] text-white rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-green-300 font-bold">Kênh người bán &amp; Thành viên</p>
          <h1 className="text-xl font-black">{shop?.name || profile?.displayName || user.email}</h1>
          <div className="flex gap-3 text-xs text-green-100 mt-1">
            <span>🛒 {products.length} sản phẩm</span>
            <span>📦 {orders.length} đơn bán</span>
            <span>🍳 {recipes.length} món chay</span>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {shop?.slug && (
            <Link href={`/shop/${shop.slug}`} className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3.5 py-2 rounded-full">
              🏪 Xem shop công khai →
            </Link>
          )}
          <Link href="/don-hang" className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3.5 py-2 rounded-full">
            🛍️ Đơn tôi mua
          </Link>
          <Link href="/dang-bai" className="bg-green-400 text-green-950 text-xs font-black px-4 py-2 rounded-full">
            + Đăng mới
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto bg-white p-1.5 rounded-2xl border border-green-100">
        {[
          ['orders', `📦 Đơn bán${pendingOrders ? ` (${pendingOrders})` : ''}`],
          ['products', `🛒 Sản phẩm (${products.length})`],
          ['import', '📥 Import hàng loạt'],
          ['recipes', `🍳 Món chay (${recipes.length})`],
          ['shop', '🏪 Cài đặt Shop & STK'],
        ].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors ${tab === k ? 'bg-green-600 text-white' : 'text-gray-600 hover:bg-green-50'}`}>
            {l}
          </button>
        ))}
      </div>

      {msg && <div className="bg-green-50 border border-green-200 text-green-800 text-xs font-bold px-4 py-3 rounded-xl">{msg}</div>}

      {/* TAB: ĐƠN BÁN */}
      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center text-gray-400 text-sm">Chưa có đơn hàng nào.</div>
          ) : orders.map(o => {
            const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending
            return (
              <div key={o.id} className="bg-white rounded-2xl border border-green-100 p-4 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <span className="font-mono font-black text-sm text-gray-900">#{o.orderCode}</span>
                    <span className="text-xs text-gray-400 ml-2">{fmtDate(o.createdAt)}</span>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.cls}`}>{st.label}</span>
                </div>
                <div className="text-xs text-gray-600 space-y-1 bg-gray-50 p-3 rounded-xl">
                  <p><strong>Khách:</strong> {o.buyerName} · <a href={`tel:${o.buyerPhone}`} className="text-green-700 font-bold">{o.buyerPhone}</a>
                    {buildZalo(o.buyerPhone) && <a href={buildZalo(o.buyerPhone)} target="_blank" rel="noreferrer" className="ml-2 text-blue-600 font-bold">💬 Zalo</a>}
                  </p>
                  <p><strong>Địa chỉ:</strong> {o.buyerAddress}</p>
                  {o.buyerNote && <p><strong>Ghi chú:</strong> {o.buyerNote}</p>}
                  <p><strong>Thanh toán:</strong> {o.paymentMethod === 'transfer' ? '🏦 Chuyển khoản' : '💵 Tiền mặt (COD)'} · <strong className="text-green-700">{fmtVnd(o.totalVnd)}</strong></p>
                </div>
                <div className="text-xs space-y-1">
                  {(o.items || []).map((it, i) => (
                    <div key={i} className="flex justify-between">
                      <span>{it.name} × {it.qty}</span>
                      <span className="font-bold">{fmtVnd(it.price * it.qty)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 flex-wrap pt-1">
                  {o.status === 'pending' && (
                    <>
                      <button onClick={() => updateOrderStatus(o.id, 'confirmed').then(loadAll)} className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold">✅ Xác nhận đơn</button>
                      <button onClick={() => updateOrderStatus(o.id, 'cancelled').then(loadAll)} className="px-3.5 py-1.5 rounded-xl bg-red-50 text-red-600 text-xs font-bold">❌ Huỷ</button>
                    </>
                  )}
                  {o.status === 'confirmed' && (
                    <button onClick={() => updateOrderStatus(o.id, 'shipping').then(loadAll)} className="px-3.5 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold">🚚 Đang giao hàng</button>
                  )}
                  {o.status === 'shipping' && (
                    <button onClick={() => updateOrderStatus(o.id, 'completed').then(loadAll)} className="px-3.5 py-1.5 rounded-xl bg-green-600 text-white text-xs font-bold">🎉 Đánh dấu hoàn thành</button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* TAB: SẢN PHẨM CỦA TÔI */}
      {tab === 'products' && (
        <div className="space-y-2.5">
          {products.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center text-gray-400 text-sm">
              Bạn chưa đăng sản phẩm nào. <Link href="/dang-bai?tab=product" className="text-green-700 font-bold underline">Đăng ngay →</Link>
            </div>
          ) : products.map(p => (
            <div key={p.id} className="bg-white rounded-2xl border border-green-100 p-3 flex items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-green-50 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {p.images?.[0] ? <img src={p.images[0]} alt="" className="w-full h-full object-cover" /> : '🌿'}
              </div>
              <div className="flex-1 min-w-0">
                <Link href={`/san-pham/${p.id}`} className="font-bold text-sm text-gray-900 hover:text-green-700 line-clamp-1">{p.name}</Link>
                <div className="flex items-center gap-2 text-xs mt-0.5">
                  <span className="font-black text-green-700">{fmtVnd(p.price)}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {p.status === 'active' ? 'Đang bán' : p.status === 'paused' ? 'Đang ẩn' : p.status}
                  </span>
                </div>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => updateProduct(p.id, { status: p.status === 'paused' ? 'active' : 'paused' }).then(loadAll)}
                  className="px-2.5 py-1.5 rounded-lg bg-green-50 text-green-700 text-xs font-bold">
                  {p.status === 'paused' ? 'Hiện' : 'Ẩn'}
                </button>
                <button onClick={() => confirm(`Xoá "${p.name}"?`) && deleteProduct(p.id).then(loadAll)}
                  className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold">Xoá</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: IMPORT HÀNG LOẠT */}
      {tab === 'import' && (
        <div className="bg-white rounded-2xl border border-green-100 p-5 space-y-4">
          <h2 className="font-black text-base">📥 Import sản phẩm hàng loạt (JSON / CSV / Excel)</h2>
          <p className="text-xs text-gray-500">Hỗ trợ cột: <code>name, price, originalPrice, category, unit, shippingFee, province, description, images</code></p>
          <input type="file" accept=".json,.csv,.xlsx,.xls" onChange={e => setBulkFile(e.target.files?.[0] || null)} className="text-xs" />
          <textarea value={bulkText} onChange={e => setBulkText(e.target.value)} rows={7}
            placeholder={'[{"name":"Chả lụa chay","price":65000,"category":"food","unit":"500g"}]'}
            className={inp + ' font-mono text-xs'} />
          {bulkRes && <p className="text-xs font-bold text-green-700 bg-green-50 p-3 rounded-xl">{bulkRes}</p>}
          <button onClick={handleBulkImport} disabled={bulkBusy || (!bulkFile && !bulkText.trim())}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white font-black text-sm px-6 py-2.5 rounded-xl">
            {bulkBusy ? '⏳ Đang import...' : '🚀 Bắt đầu Import'}
          </button>
        </div>
      )}

      {/* TAB: MÓN CHAY ĐÃ ĐĂNG */}
      {tab === 'recipes' && (
        <div className="space-y-2.5">
          {recipes.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center text-gray-400 text-sm">
              Bạn chưa đăng công thức nào. <Link href="/dang-bai?tab=recipe" className="text-green-700 font-bold underline">Chia sẻ ngay →</Link>
            </div>
          ) : recipes.map(r => (
            <div key={r.id} className="bg-white rounded-2xl border border-green-100 p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/mon-chay/${r.slug}`} className="font-bold text-sm text-gray-900 hover:text-green-700">{r.title}</Link>
                <p className="text-xs text-gray-400">{fmtDate(r.createdAt)} · 💬 {r.commentCount || 0} bình luận</p>
              </div>
              <button onClick={() => confirm(`Xoá "${r.title}"?`) && deleteRecipe(r.id).then(loadAll)}
                className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold">Xoá</button>
            </div>
          ))}
        </div>
      )}

      {/* TAB: CÀI ĐẶT SHOP & STK */}
      {tab === 'shop' && (
        <form onSubmit={handleSaveShop} className="bg-white rounded-2xl border border-green-100 p-5 space-y-4">
          <h2 className="font-black text-base">🏪 Thiết lập Gian hàng &amp; Tài khoản nhận tiền</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ImagePicker value={sForm.logo} onChange={v => setSForm(p => ({ ...p, logo: v }))} max={1} folder="shops" label="Logo Shop" />
            <ImagePicker value={sForm.cover} onChange={v => setSForm(p => ({ ...p, cover: v }))} max={1} folder="shops" label="Ảnh bìa Shop" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Tên gian hàng *</label>
              <input value={sForm.name} onChange={e => setSForm(p => ({ ...p, name: e.target.value }))} required className={inp} />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Đường dẫn (/shop/...) *</label>
              <input value={sForm.slug} onChange={e => setSForm(p => ({ ...p, slug: slugify(e.target.value) }))} required className={inp} />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">SĐT / Zalo *</label>
              <input value={sForm.phone} onChange={e => setSForm(p => ({ ...p, phone: e.target.value, zalo: e.target.value }))} required className={inp} />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Tỉnh / Thành phố</label>
              <select value={sForm.province} onChange={e => setSForm(p => ({ ...p, province: e.target.value }))} className={inp}>
                <option value="">-- Chọn tỉnh thành --</option>
                {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-500 mb-1">Địa chỉ shop / quán</label>
              <input value={sForm.address} onChange={e => setSForm(p => ({ ...p, address: e.target.value }))} className={inp} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-500 mb-1">Giới thiệu shop</label>
              <textarea value={sForm.bio} onChange={e => setSForm(p => ({ ...p, bio: e.target.value }))} rows={2} className={inp} />
            </div>
          </div>
          <div className="border-t border-gray-100 pt-3">
            <p className="font-bold text-sm text-gray-800 mb-2">🏦 Thông tin chuyển khoản (hiện khi khách đặt hàng)</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input value={sForm.bankName} onChange={e => setSForm(p => ({ ...p, bankName: e.target.value }))} placeholder="Ngân hàng (VD: MB Bank)" className={inp} />
              <input value={sForm.bankAccount} onChange={e => setSForm(p => ({ ...p, bankAccount: e.target.value }))} placeholder="Số tài khoản" className={inp} />
              <input value={sForm.bankOwner} onChange={e => setSForm(p => ({ ...p, bankOwner: e.target.value }))} placeholder="Tên chủ TK" className={inp} />
            </div>
          </div>
          <button type="submit" disabled={savingShop} className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-black text-sm">
            {savingShop ? '⏳ Đang lưu...' : '💾 Lưu cài đặt gian hàng'}
          </button>
        </form>
      )}
    </div>
  )
}
