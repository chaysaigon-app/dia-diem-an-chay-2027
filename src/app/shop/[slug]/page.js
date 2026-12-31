'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { getShopByIdOrSlug, listProducts, submitClaimRequest } from '@/lib/db'
import { SHOP_TYPE_MAP, fmtVnd, buildZalo, buildTel, buildMapsDir, isOpenNow } from '@/lib/constants'
import { ProductCard } from '@/components/Cards'
import ReviewSection from '@/components/ReviewSection'
import ImagePicker from '@/components/ImagePicker'
import ReportButton from '@/components/ReportButton'

export default function UnifiedShopPage({ params }) {
  const { slug } = params
  const { user, profile } = useAuth()
  const [shop, setShop]           = useState(null)
  const [products, setProducts]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [tab, setTab]             = useState('products') // products | menu | reviews
  const [lightbox, setLightbox]   = useState('')
  const [showClaim, setShowClaim] = useState(false)
  const [claimForm, setClaimForm] = useState({ ownerName: '', ownerPhone: '', proof: [] })
  const [claimMsg, setClaimMsg]   = useState('')
  const [claimBusy, setClaimBusy] = useState(false)

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      try {
        const s = await getShopByIdOrSlug(slug)
        if (!alive) return
        setShop(s)
        if (s) {
          const calls = [
            listProducts({ shopId: s.id, status: 'active', pageSize: 50 }).catch(() => ({ items: [] })),
          ]
          // Gộp luôn sản phẩm gắn theo sellerId nếu khác shopId (trường hợp đăng SP trước khi tạo hồ sơ shop)
          if (s.ownerId && s.ownerId !== s.id) {
            calls.push(listProducts({ sellerId: s.ownerId, status: 'active', pageSize: 50 }).catch(() => ({ items: [] })))
          }
          const results = await Promise.all(calls)
          if (!alive) return
          const map = new Map()
          for (const r of results) {
            for (const item of (r.items || [])) map.set(item.id, item)
          }
          const merged = Array.from(map.values()).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
          setProducts(merged)
          if (merged.length === 0 && (s.sampleMenu?.length > 0 || s.menuPhotos?.length > 0)) {
            setTab('menu')
          } else {
            setTab('products')
          }
        }
      } catch {
        if (alive) setShop(null)
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => { alive = false }
  }, [slug])

  if (loading) return <div className="max-w-6xl mx-auto p-10 text-center text-zinc-400">⏳ Đang tải gian hàng...</div>
  if (!shop) return (
    <div className="max-w-md mx-auto p-10 text-center">
      <p className="text-4xl mb-2">🏪</p>
      <p className="font-bold text-zinc-700 mb-3">Không tìm thấy gian hàng / nhà hàng này</p>
      <Link href="/gian-hang" className="text-pink-700 font-bold underline">← Danh sách Gian hàng &amp; Quán chay</Link>
    </div>
  )

  const open = isOpenNow(shop.hours)
  const tel  = buildTel(shop.phone)
  const zalo = buildZalo(shop.zalo || shop.phone)
  const isOwner = user && (shop.ownerId === user.uid || shop.id === user.uid)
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

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      {lightbox && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setLightbox('')}>
          <img src={lightbox} alt="" className="max-w-full max-h-[90vh] rounded-2xl object-contain" />
        </div>
      )}

      {/* Storefront Header (Merges Mall Shop + Restaurant Venue Info) */}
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
                  {shop.verified && <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-pink-600 text-white">✓ Chính chủ</span>}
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
              {isOwner && (
                <Link href="/dashboard?tab=shop" className="px-4 py-2 rounded-xl bg-zinc-900 text-yellow-300 text-xs font-black">
                  ⚙️ Quản lý Shop
                </Link>
              )}
            </div>
          </div>

          {/* Info strip */}
          <div className="mt-4 pt-3.5 border-t border-pink-50 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs sm:text-sm text-zinc-700">
            <div className="space-y-1">
              {shop.address && <p>📍 <strong>{shop.address}</strong>{shop.province && shop.province !== 'Chưa phân loại' ? ` · ${shop.province}` : ''}</p>}
              {shop.hours && <p>🕐 Giờ mở cửa: <strong>{shop.hours}</strong> · <span className="text-pink-700 font-bold">{shop.veganType || 'thuần chay'}</span></p>}
            </div>
            <div className="flex flex-wrap gap-1.5 items-start md:justify-end">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold">🏪 Nhận tại nhà hàng (Miễn phí)</span>
              <span className="px-2.5 py-1 rounded-full bg-pink-100 text-pink-800 text-xs font-extrabold">🚚 Giao tận nơi (Báo giá trước)</span>
            </div>
          </div>

          {shop.bio && <p className="text-sm text-zinc-600 mt-3 leading-relaxed">{shop.bio}</p>}
          <div className="mt-3 flex items-center justify-end">
            <ReportButton targetType="shop" targetId={shop.id} targetTitle={shop.name} targetOwnerId={shop.ownerId || shop.id} label="🚩 Báo cáo gian lận / vi phạm" />
          </div>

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

      {/* Storefront 3 Tabs */}
      <div className="bg-white rounded-2xl border border-pink-100 p-1.5 flex gap-1.5 shadow-sm">
        {[
          ['products', `🛍️ Sản phẩm đặt giao (${products.length})`],
          ['menu', `📋 Menu & Ảnh quán (${(shop.sampleMenu || []).length + (shop.menuPhotos || []).length})`],
          ['reviews', `⭐ Đánh giá (${shop.reviewCount || 0})`],
        ].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex-1 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${tab === k ? 'bg-cta-gradient text-white shadow-sm' : 'text-zinc-600 hover:bg-pink-50'}`}>
            {l}
          </button>
        ))}
      </div>

      {/* TAB 1: PRODUCTS */}
      {tab === 'products' && (
        products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-pink-100 p-10 text-center space-y-2">
            <p className="text-4xl">🛍️</p>
            <p className="font-bold text-zinc-700">Gian hàng chưa đăng sản phẩm đặt giao online</p>
            <p className="text-xs text-zinc-500">Bạn có thể xem mục <strong>Menu &amp; Ảnh quán</strong> hoặc gọi trực tiếp cho quán.</p>
            {isOwner && (
              <Link href="/dang-bai" className="inline-block mt-2 bg-cta-gradient text-white text-xs font-black px-5 py-2.5 rounded-xl">
                + Đăng sản phẩm đầu tiên
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {products.map(p => <ProductCard key={p.id} p={p} />)}
          </div>
        )
      )}

      {/* TAB 2: RESTAURANT MENU & PHOTOS */}
      {tab === 'menu' && (
        <div className="bg-white rounded-2xl border border-pink-100 p-5 space-y-5 shadow-sm">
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

      {/* TAB 3: REVIEWS */}
      {tab === 'reviews' && <ReviewSection targetType="shop" targetId={shop.id} title={`⭐ Đánh giá ${shop.name}`} />}
    </div>
  )
}
