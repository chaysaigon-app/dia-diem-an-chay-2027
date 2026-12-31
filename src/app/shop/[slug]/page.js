'use client'
import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import {
  getShopByIdOrSlug, listMyShops, listProducts, updateProduct, deleteProduct,
  listArticles, updateArticleStatus, deleteArticle,
  submitClaimRequest, getAdminContact,
} from '@/lib/db'
import {
  SHOP_TYPE_MAP, fmtVnd, buildZalo, buildTel, buildMapsDir, isOpenNow,
  isUserVip, FREE_PRODUCT_LIMIT, getStockInfo,
} from '@/lib/constants'
import { ProductCard, ArticleCard } from '@/components/Cards'
import ReviewSection from '@/components/ReviewSection'
import ImagePicker from '@/components/ImagePicker'
import ReportButton from '@/components/ReportButton'
import ArticleFormModal from '@/components/ArticleFormModal'
import {
  ShopFormModal, ProductFormModal, DeleteShopModal, VipLimitModal,
} from '@/components/ShopOwnerModals'

export default function UnifiedShopPage({ params }) {
  const { slug } = params
  const router = useRouter()
  const { user, profile, isAdmin } = useAuth()

  const [shop, setShop]           = useState(null)
  const [myShops, setMyShops]     = useState([])
  const [products, setProducts]   = useState([])
  const [articles, setArticles]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [tab, setTab]             = useState('products') // products | menu | articles | reviews
  const [lightbox, setLightbox]   = useState('')
  const [toast, setToast]         = useState('')

  // Owner Management Modals
  const [shopModal, setShopModal] = useState(null) // null | 'edit' | 'create'
  const [prodModal, setProdModal] = useState(null) // null | { mode: 'create' } | { mode: 'edit', product }
  const [artModal, setArtModal]   = useState(null) // null | { mode: 'create' } | { mode: 'edit', article }
  const [showDelShop, setDelShop] = useState(false)
  const [showVipPop, setVipPop]   = useState(false)
  const [adminCt, setAdminCt]     = useState({ zaloAdmin: '', phoneAdmin: '' })

  // Claim states
  const [showClaim, setShowClaim] = useState(false)
  const [claimForm, setClaimForm] = useState({ ownerName: '', ownerPhone: '', proof: [] })
  const [claimMsg, setClaimMsg]   = useState('')
  const [claimBusy, setClaimBusy] = useState(false)

  const flash = m => { setToast(m); setTimeout(() => setToast(''), 4000) }

  const isOwner = Boolean(
    user && shop && (shop.ownerId === user.uid || shop.id === user.uid || isAdmin)
  )
  const vip = isUserVip(profile)

  const loadShopData = useCallback(async (uid = user?.uid, adminFlag = isAdmin) => {
    setLoading(true)
    try {
      const s = await getShopByIdOrSlug(slug)
      setShop(s)
      if (s) {
        const ownerCheck = Boolean(uid && (s.ownerId === uid || s.id === uid || adminFlag))
        const prodStatus = ownerCheck ? 'all' : 'active'
        const artStatus  = ownerCheck ? 'all' : 'published'

        const prodCalls = [
          listProducts({ shopId: s.id, status: prodStatus, pageSize: 60 }).catch(() => ({ items: [] })),
        ]
        if (s.ownerId && s.ownerId !== s.id) {
          prodCalls.push(listProducts({ sellerId: s.ownerId, status: prodStatus, pageSize: 60 }).catch(() => ({ items: [] })))
        }

        const artCalls = [
          listArticles({ shopId: s.id, status: artStatus, pageSize: 50 }).catch(() => []),
        ]
        const ownerKey = s.ownerId || s.id
        if (ownerKey) {
          artCalls.push(listArticles({ authorId: ownerKey, status: artStatus, pageSize: 50 }).catch(() => []))
        }

        const [prodResults, artResults] = await Promise.all([
          Promise.all(prodCalls),
          Promise.all(artCalls),
        ])

        const pMap = new Map()
        for (const r of prodResults) {
          for (const item of (r.items || [])) {
            if (!item.shopId || item.shopId === s.id) pMap.set(item.id, item)
          }
        }
        const mergedProds = Array.from(pMap.values()).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
        setProducts(mergedProds)

        const aMap = new Map()
        for (const list of artResults) {
          for (const a of (list || [])) aMap.set(a.id, a)
        }
        const mergedArts = Array.from(aMap.values()).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
        setArticles(mergedArts)

        if (!ownerCheck && mergedProds.length === 0 && (s.sampleMenu?.length > 0 || s.menuPhotos?.length > 0)) {
          setTab('menu')
        }
      }
    } catch {
      setShop(null)
    } finally {
      setLoading(false)
    }
  }, [slug, user?.uid, isAdmin])

  useEffect(() => {
    loadShopData(user?.uid, isAdmin)
  }, [loadShopData, user?.uid, isAdmin])

  useEffect(() => {
    if (!user) { setMyShops([]); return }
    listMyShops(user.uid).then(setMyShops).catch(() => {})
    getAdminContact().then(setAdminCt).catch(() => {})
  }, [user])

  if (loading) return <div className="max-w-6xl mx-auto p-10 text-center text-zinc-400">⏳ Đang tải gian hàng...</div>
  if (!shop) return (
    <div className="max-w-md mx-auto p-10 text-center space-y-3">
      <p className="text-4xl">🏪</p>
      <p className="font-bold text-zinc-700">Không tìm thấy gian hàng / nhà hàng này</p>
      <Link href="/gian-hang" className="inline-block text-pink-700 font-bold underline">← Danh sách Nhà Hàng &amp; Shop</Link>
    </div>
  )

  const open = isOpenNow(shop.hours)
  const tel  = buildTel(shop.phone)
  const zalo = buildZalo(shop.zalo || shop.phone)
  const groupedMenu = (shop.sampleMenu || []).reduce((acc, item) => {
    const c = item.category || 'Thực đơn'
    ;(acc[c] = acc[c] || []).push(item)
    return acc
  }, {})

  async function handleClaim(e) {
    e.preventDefault(); if (!user) return
    setClaimBusy(true)
    try {
      await submitClaimRequest({
        shopId: shop.id, shopName: shop.name, userId: user.uid,
        ownerName: claimForm.ownerName || profile?.displayName || '',
        ownerPhone: claimForm.ownerPhone, proofImage: claimForm.proof[0] || '',
      })
      setClaimMsg('✅ Đã gửi yêu cầu nhận quản lý gian hàng! Admin sẽ duyệt sớm.')
      setShowClaim(false)
    } catch (ex) { setClaimMsg('❌ ' + ex.message) }
    setClaimBusy(false)
  }

  async function handleToggleProduct(p) {
    const nextStatus = p.status === 'paused' ? 'active' : 'paused'
    await updateProduct(p.id, { status: nextStatus })
    flash(nextStatus === 'active' ? `✅ Đã hiện lại "${p.name}"` : `🙈 Đã tạm ẩn "${p.name}"`)
    loadShopData(user?.uid, isAdmin)
  }

  async function handleDeleteProduct(p) {
    if (!confirm(`Xoá sản phẩm "${p.name}" khỏi gian hàng?`)) return
    await deleteProduct(p.id)
    flash(`🗑️ Đã xoá "${p.name}"`)
    loadShopData(user?.uid, isAdmin)
  }

  async function handleToggleArticle(a) {
    const nextStatus = a.status === 'published' ? 'hidden' : 'published'
    await updateArticleStatus(a.id, nextStatus)
    flash(nextStatus === 'published' ? `✅ Đã hiện lại bài "${a.title}"` : `🙈 Đã tạm ẩn bài "${a.title}"`)
    loadShopData(user?.uid, isAdmin)
  }

  async function handleDeleteArticle(a) {
    if (!confirm(`Xoá bài viết "${a.title}"?`)) return
    await deleteArticle(a.id)
    flash(`🗑️ Đã xoá bài viết "${a.title}"`)
    loadShopData(user?.uid, isAdmin)
  }

  function handleOpenAddProduct() {
    if (!vip && products.length >= FREE_PRODUCT_LIMIT) {
      setVipPop(true)
      return
    }
    setProdModal({ mode: 'create', product: null })
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      {lightbox && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setLightbox('')}>
          <img src={lightbox} alt="" className="max-w-full max-h-[90vh] rounded-2xl object-contain" />
        </div>
      )}

      {toast && (
        <div className="bg-emerald-50 border-2 border-emerald-300 text-emerald-900 text-xs sm:text-sm font-extrabold px-4 py-3 rounded-2xl shadow-sm">
          {toast}
        </div>
      )}

      {/* ── THANH CÔNG CỤ CHỦ GIAN HÀNG ── */}
      {isOwner && (
        <div className="bg-gradient-to-r from-[#500724] via-pink-800 to-emerald-800 text-white rounded-3xl p-4 shadow-md space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <p className="text-[11px] font-extrabold text-yellow-300 uppercase tracking-wide">
                👑 Quản Lý Trực Tiếp Gian Hàng Của Bạn
              </p>
              <p className="text-xs text-pink-100/95">
                Thêm, sửa, xoá gian hàng, sản phẩm và bài viết ngay tại đây · <strong>{products.length}</strong> SP · <strong>{articles.length}</strong> bài viết
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full sm:w-auto">
              <button type="button" onClick={handleOpenAddProduct}
                className="px-3 py-2.5 sm:py-2 rounded-xl bg-yellow-300 hover:bg-yellow-200 text-pink-950 font-black text-xs shadow-sm text-center">
                ➕ Thêm sản phẩm
              </button>
              <button type="button" onClick={() => setArtModal({ mode: 'create', article: null })}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs shadow-sm">
                ✍️ Viết bài
              </button>
              <button type="button" onClick={() => setShopModal('edit')}
                className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-extrabold text-xs">
                ✏️ Sửa gian hàng
              </button>
              <button type="button" onClick={() => setShopModal('create')}
                className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-extrabold text-xs">
                🏪 + Chi nhánh
              </button>
              <button type="button" onClick={() => setDelShop(true)}
                className="px-3 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white font-extrabold text-xs">
                🗑️ Xoá shop
              </button>
              <Link href="/dashboard?tab=selling"
                className="px-3 py-2 rounded-xl bg-black/30 hover:bg-black/45 text-yellow-200 font-bold text-xs">
                📦 Đơn bán
              </Link>
            </div>
          </div>

          {myShops.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-white/15 text-xs">
              <span className="text-pink-100 font-bold flex-shrink-0">Gian hàng của bạn:</span>
              {myShops.map(ms => (
                <Link key={ms.id} href={`/shop/${ms.slug || ms.id}`}
                  className={`flex-shrink-0 px-3 py-1 rounded-full font-extrabold transition-colors ${
                    ms.id === shop.id ? 'bg-yellow-300 text-pink-950' : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}>
                  🏪 {ms.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Storefront Header */}
      <div className="bg-white rounded-3xl border border-pink-100 overflow-hidden shadow-sm">
        <div className="h-32 sm:h-44 bg-mall-gradient relative">
          {shop.cover && <img src={shop.cover} alt="" className="w-full h-full object-cover opacity-55" />}
          <div className="absolute inset-0 bg-gradient-to-t from-pink-950/80 via-transparent to-transparent" />
        </div>

        <div className="px-4 sm:px-6 pb-5 -mt-12 relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex items-end gap-3.5">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white border-4 border-white shadow-lg overflow-hidden flex items-center justify-center text-3xl flex-shrink-0">
                {shop.logo ? <img src={shop.logo} alt={shop.name} className="w-full h-full object-cover" /> : '🏪'}
              </div>
              <div className="pb-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap mb-1">
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-pink-100 text-pink-800">{SHOP_TYPE_MAP[shop.type] || '🍽️ Nhà hàng chay'}</span>
                  {shop.verified && <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white">✓ Chính chủ</span>}
                  {open !== null && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${open ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {open ? '🟢 Đang mở cửa' : '🔴 Đã đóng'}
                    </span>
                  )}
                  {shop.avgRating > 0 && <span className="text-[11px] font-black text-amber-500">★ {shop.avgRating} ({shop.reviewCount})</span>}
                </div>
                <h1 className="font-black text-xl sm:text-2xl text-zinc-900 leading-tight">{shop.name}</h1>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {shop.address && (
                <a href={buildMapsDir(shop)} target="_blank" rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black">
                  🧭 Chỉ đường
                </a>
              )}
              {tel && <a href={tel} className="px-4 py-2 rounded-xl bg-cta-gradient text-white text-xs font-black">📞 {shop.phone}</a>}
              {zalo && <a href={zalo} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-black">💬 Zalo</a>}
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-pink-50 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs sm:text-sm text-zinc-700">
            <div className="space-y-1">
              {shop.address && <p>📍 <strong>{shop.address}</strong>{shop.province && shop.province !== 'Chưa phân loại' && !shop.address.includes(shop.province) ? ` · ${shop.province}` : ''}</p>}
              {shop.hours && <p>🕐 Giờ mở cửa: <strong>{shop.hours}</strong> · <span className="text-pink-700 font-bold">{shop.veganType || 'thuần chay'}</span></p>}
            </div>
            <div className="flex flex-wrap gap-1.5 items-start md:justify-end">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold">🏪 Nhận tại nhà hàng (Miễn phí)</span>
              <span className="px-2.5 py-1 rounded-full bg-pink-100 text-pink-800 text-xs font-extrabold">🚚 Giao tận nơi (Báo giá trước)</span>
            </div>
          </div>

          {shop.bio && <p className="text-sm text-zinc-600 mt-3 leading-relaxed">{shop.bio}</p>}

          {!isOwner && (
            <div className="mt-3 flex items-center justify-end">
              <ReportButton targetType="shop" targetId={shop.id} targetTitle={shop.name} targetOwnerId={shop.ownerId || shop.id} label="🚩 Báo cáo gian lận / vi phạm" />
            </div>
          )}

          {user && !shop.ownerId && (
            <div className="mt-3">
              <button onClick={() => setShowClaim(p => !p)} className="text-xs font-extrabold text-pink-700 hover:underline">
                🏪 Bạn là chủ nhà hàng / quán chay này? Bấm để nhận quyền đăng bán sản phẩm →
              </button>
            </div>
          )}
          {claimMsg && <p className="mt-2 text-xs font-bold text-pink-800 bg-pink-50 p-3 rounded-xl">{claimMsg}</p>}
          {showClaim && (
            <form onSubmit={handleClaim} className="mt-3 bg-pink-50 border border-pink-200 rounded-2xl p-4 space-y-3">
              <p className="font-bold text-sm text-pink-900">Đăng ký nhận quản lý gian hàng {shop.name}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input value={claimForm.ownerName} onChange={e => setClaimForm(p => ({ ...p, ownerName: e.target.value }))} required placeholder="Họ tên chủ quán" className="rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white" />
                <input value={claimForm.ownerPhone} onChange={e => setClaimForm(p => ({ ...p, ownerPhone: e.target.value }))} required placeholder="SĐT / Zalo liên hệ" className="rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white" />
              </div>
              <ImagePicker value={claimForm.proof} onChange={v => setClaimForm(p => ({ ...p, proof: v }))} max={1} folder="claims" label="Ảnh bảng hiệu / giấy tờ chứng minh (tuỳ chọn)" />
              <button type="submit" disabled={claimBusy} className="bg-cta-gradient text-white text-xs font-black px-5 py-2 rounded-xl">
                {claimBusy ? 'Đang gửi...' : 'Gửi yêu cầu'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Storefront 4 Tabs */}
      <div className="bg-white rounded-2xl border border-pink-100 p-1.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 shadow-sm">
        {[
          ['products', `🛍️ Sản phẩm (${products.length})`],
          ['menu',     `📋 Menu & Ảnh (${(shop.sampleMenu || []).length + (shop.menuPhotos || []).length})`],
          ['articles', `🌿 Bài viết (${articles.length})`],
          ['reviews',  `⭐ Đánh giá (${shop.reviewCount || 0})`],
        ].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${tab === k ? 'bg-cta-gradient text-white shadow-sm' : 'text-zinc-600 hover:bg-pink-50'}`}>
            {l}
          </button>
        ))}
      </div>

      {/* TAB 1: PRODUCTS */}
      {tab === 'products' && (
        products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-pink-100 p-10 text-center space-y-2">
            <p className="text-4xl">🛍️</p>
            <p className="font-bold text-zinc-700">Gian hàng chưa có sản phẩm đặt giao online</p>
            <p className="text-xs text-zinc-500">
              {isOwner ? 'Bấm nút bên dưới để thêm sản phẩm đầu tiên ngay tại gian hàng của bạn.' : 'Bạn có thể xem mục Menu & Ảnh quán hoặc gọi trực tiếp cho quán.'}
            </p>
            {isOwner && (
              <button type="button" onClick={handleOpenAddProduct}
                className="inline-block mt-2 bg-cta-gradient text-white text-xs font-black px-5 py-2.5 rounded-xl shadow">
                ➕ Thêm sản phẩm đầu tiên
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {products.map(p => (
              <div key={p.id} className="flex flex-col relative">
                {isOwner && p.status === 'paused' && (
                  <span className="absolute top-2 left-2 z-10 bg-zinc-900/85 text-yellow-300 text-[10px] font-black px-2 py-0.5 rounded-md shadow">
                    🙈 Đang tạm ẩn
                  </span>
                )}
                <div className={`flex-1 flex flex-col ${p.status === 'paused' ? 'opacity-65' : ''}`}>
                  <ProductCard p={p} />
                </div>
                {isOwner && (() => {
                  const st = getStockInfo(p)
                  return (
                    <div className="mt-1.5 space-y-1">
                      <div className={`text-[10px] font-extrabold text-center py-0.5 rounded-lg border ${
                        st.isOutOfStock ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : st.isLowStock ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}>
                        📦 {st.tracked ? (st.isOutOfStock ? 'Hết hàng (0)' : `Tồn kho: ${st.count}`) : 'Kho: Không giới hạn'}
                      </div>
                      <div className="grid grid-cols-3 gap-1 bg-white border border-pink-200 rounded-xl p-1 shadow-sm">
                    <button type="button" onClick={() => setProdModal({ mode: 'edit', product: p })}
                      className="py-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-800 text-[11px] font-extrabold whitespace-nowrap">Sửa</button>
                    <button type="button" onClick={() => handleToggleProduct(p)}
                      className="py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-extrabold whitespace-nowrap">
                      {p.status === 'paused' ? 'Hiện' : 'Ẩn'}
                    </button>
                    <button type="button" onClick={() => handleDeleteProduct(p)}
                      className="py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-extrabold whitespace-nowrap">Xoá</button>
                      </div>
                    </div>
                  )
                })()}
              </div>
            ))}
          </div>
        )
      )}

      {/* TAB 2: RESTAURANT MENU & PHOTOS */}
      {tab === 'menu' && (
        <div className="bg-white rounded-2xl border border-pink-100 p-5 space-y-5 shadow-sm">
          {isOwner && (
            <div className="flex items-center justify-between bg-pink-50 border border-pink-200 rounded-xl px-3.5 py-2.5 text-xs">
              <span className="font-bold text-pink-900">📋 Muốn cập nhật thực đơn hoặc ảnh không gian quán?</span>
              <button type="button" onClick={() => setShopModal('edit')} className="px-3 py-1.5 rounded-lg bg-cta-gradient text-white font-black">
                ✏️ Sửa Menu &amp; Ảnh
              </button>
            </div>
          )}

          {Object.keys(groupedMenu).length > 0 ? (
            <div className="space-y-4">
              {Object.entries(groupedMenu).map(([cat, list]) => (
                <div key={cat}>
                  <p className="text-xs font-black text-pink-700 uppercase tracking-wider mb-2">{cat}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {list.map((m, i) => (
                      <div key={i} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-pink-50/50 border border-pink-100">
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-zinc-900">{m.name}</p>
                          {m.description && <p className="text-xs text-zinc-500 line-clamp-1">{m.description}</p>}
                        </div>
                        <span className="font-black text-sm text-rose-600 flex-shrink-0">{fmtVnd(m.price)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : !shop.menuPhotos?.length && !shop.spaceImages?.length ? (
            <p className="text-center text-sm text-zinc-400 py-6">Chưa có thực đơn tham khảo hoặc ảnh chụp quán.</p>
          ) : null}

          {shop.menuPhotos?.length > 0 && (
            <div>
              <p className="text-xs font-bold text-zinc-500 uppercase mb-2">Ảnh chụp thực đơn ({shop.menuPhotos.length})</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {shop.menuPhotos.map((u, i) => (
                  <img key={i} src={u} alt="" onClick={() => setLightbox(u)} className="aspect-square rounded-xl object-cover cursor-pointer border border-pink-100 hover:opacity-90" />
                ))}
              </div>
            </div>
          )}

          {shop.spaceImages?.length > 0 && (
            <div className="pt-3 border-t border-pink-50">
              <p className="text-xs font-bold text-zinc-500 uppercase mb-2">Không gian nhà hàng ({shop.spaceImages.length})</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {shop.spaceImages.map((u, i) => (
                  <img key={i} src={u} alt="" onClick={() => setLightbox(u)} className="aspect-square rounded-xl object-cover cursor-pointer border border-pink-100 hover:opacity-90" />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BÀI VIẾT ĂN CHAY SỐNG KHOẺ CỦA GIAN HÀNG */}
      {tab === 'articles' && (
        <div className="space-y-3">
          {isOwner && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-black text-emerald-950">🌿 Bài viết chia sẻ của {shop.name}</p>
                <p className="text-emerald-800">Bài viết đăng tại đây sẽ tự động xuất hiện trên mục <strong>Ăn Chay Sống Khoẻ</strong> cho cộng đồng đọc.</p>
              </div>
              <button type="button" onClick={() => setArtModal({ mode: 'create', article: null })}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-sm">
                ✍️ Viết bài mới
              </button>
            </div>
          )}

          {articles.length === 0 ? (
            <div className="bg-white rounded-2xl border border-pink-100 p-10 text-center space-y-2">
              <p className="text-4xl">🌿</p>
              <p className="font-bold text-zinc-700">Gian hàng chưa có bài viết Ăn Chay Sống Khoẻ nào</p>
              {isOwner && (
                <button type="button" onClick={() => setArtModal({ mode: 'create', article: null })}
                  className="inline-block mt-2 bg-emerald-600 text-white text-xs font-black px-5 py-2.5 rounded-xl shadow">
                  ✍️ Viết bài chia sẻ đầu tiên
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {articles.map(a => (
                <div key={a.id} className="flex flex-col relative">
                  {isOwner && a.status !== 'published' && (
                    <span className="absolute top-2 right-2 z-10 bg-zinc-900/85 text-yellow-300 text-[10px] font-black px-2 py-0.5 rounded-md">
                      🙈 Đang tạm ẩn
                    </span>
                  )}
                  <div className={a.status !== 'published' ? 'opacity-65' : ''}>
                    <ArticleCard a={a} />
                  </div>
                  {isOwner && (
                    <div className="mt-1.5 flex gap-1.5 justify-end bg-white border border-emerald-200 rounded-xl p-1.5 shadow-sm">
                      <button type="button" onClick={() => setArtModal({ mode: 'edit', article: a })}
                        className="px-3 py-1 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-800 text-xs font-extrabold">✏️ Sửa bài</button>
                      <button type="button" onClick={() => handleToggleArticle(a)}
                        className="px-3 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-extrabold">
                        {a.status === 'published' ? '🙈 Ẩn bài' : '👁️ Hiện bài'}
                      </button>
                      <button type="button" onClick={() => handleDeleteArticle(a)}
                        className="px-3 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-extrabold">🗑️ Xoá</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: REVIEWS */}
      {tab === 'reviews' && <ReviewSection targetType="shop" targetId={shop.id} title={`⭐ Đánh giá ${shop.name}`} />}

      {/* ── MODALS QUẢN LÝ TRỰC TIẾP ── */}
      {shopModal && (
        <ShopFormModal
          mode={shopModal}
          shop={shop}
          ownerId={user?.uid}
          isAdmin={isAdmin}
          onClose={() => setShopModal(null)}
          onSaved={(saved, isNew) => {
            setShopModal(null)
            if (user?.uid) listMyShops(user.uid).then(setMyShops).catch(() => {})
            if (isNew) {
              router.push(`/shop/${saved.slug || saved.id}`)
            } else if (saved.slug && saved.slug !== slug) {
              router.replace(`/shop/${saved.slug}`)
            } else {
              flash('✅ Đã cập nhật thông tin gian hàng!')
              loadShopData(user?.uid, isAdmin)
            }
          }}
        />
      )}

      {prodModal && (
        <ProductFormModal
          product={prodModal.product}
          shop={shop}
          sellerId={user?.uid}
          isVip={vip}
          onClose={() => setProdModal(null)}
          onLimitReached={() => setVipPop(true)}
          onSaved={(isEdit) => {
            setProdModal(null)
            setTab('products')
            flash(isEdit ? '✅ Đã cập nhật sản phẩm!' : '🎉 Đã thêm sản phẩm mới lên gian hàng!')
            loadShopData(user?.uid, isAdmin)
          }}
        />
      )}

      {artModal && (
        <ArticleFormModal
          article={artModal.article}
          authorId={user?.uid}
          authorName={profile?.displayName || user?.displayName}
          shop={shop}
          onClose={() => setArtModal(null)}
          onSaved={(_slug, isEdit) => {
            setArtModal(null)
            setTab('articles')
            flash(isEdit ? '✅ Đã cập nhật bài viết!' : '🌿 Đã đăng bài viết Ăn Chay Sống Khoẻ thành công!')
            loadShopData(user?.uid, isAdmin)
          }}
        />
      )}

      {showDelShop && (
        <DeleteShopModal
          shop={shop}
          productCount={products.length}
          ownerId={user?.uid}
          onClose={() => setDelShop(false)}
          onDeleted={(remaining) => {
            setDelShop(false)
            if (remaining.length > 0) router.replace(`/shop/${remaining[0].slug || remaining[0].id}`)
            else router.replace('/gian-hang')
          }}
        />
      )}

      {showVipPop && <VipLimitModal adminCt={adminCt} onClose={() => setVipPop(false)} />}
    </div>
  )
}
