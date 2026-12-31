'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { getRestaurantBySlugOrId, submitClaimRequest } from '@/lib/db'
import { buildMapsDir, buildZalo, buildTel, fmtVnd, isOpenNow } from '@/lib/constants'
import ReviewSection from '@/components/ReviewSection'
import ImagePicker from '@/components/ImagePicker'

export default function QuanAnDetailPage({ params }) {
  const { slug } = params
  const { user, profile } = useAuth()
  const [r, setR]                 = useState(null)
  const [loading, setLoading]     = useState(true)
  const [lightbox, setLightbox]   = useState('')
  const [showClaim, setShowClaim] = useState(false)
  const [claimForm, setClaimForm] = useState({ ownerName: '', ownerPhone: '', proof: [] })
  const [claimMsg, setClaimMsg]   = useState('')
  const [claimBusy, setClaimBusy] = useState(false)

  useEffect(() => {
    getRestaurantBySlugOrId(slug).then(setR).finally(() => setLoading(false))
  }, [slug])

  if (loading) return <div className="max-w-4xl mx-auto p-10 text-center text-gray-400">⏳ Đang tải thông tin quán...</div>
  if (!r) return (
    <div className="max-w-md mx-auto p-10 text-center">
      <p className="text-4xl mb-2">🥗</p>
      <p className="font-bold text-gray-700 mb-3">Không tìm thấy quán ăn này</p>
      <Link href="/quan-an" className="text-green-700 font-bold underline">← Danh sách quán chay</Link>
    </div>
  )

  const open = isOpenNow(r.hours)
  const tel  = buildTel(r.phone)
  const zalo = buildZalo(r.zalo || r.phone)
  const groupedMenu = (r.sampleMenu || []).reduce((acc, item) => {
    const c = item.category || 'Món ăn'
    ;(acc[c] = acc[c] || []).push(item)
    return acc
  }, {})

  async function handleClaim(e) {
    e.preventDefault()
    if (!user) return
    setClaimBusy(true)
    try {
      await submitClaimRequest({
        restaurantId: r.id,
        restaurantName: r.name,
        userId: user.uid,
        ownerName: claimForm.ownerName || profile?.displayName || '',
        ownerPhone: claimForm.ownerPhone,
        proofImage: claimForm.proof[0] || '',
      })
      setClaimMsg('✅ Đã gửi yêu cầu xác nhận chủ quán! Admin sẽ duyệt sớm.')
      setShowClaim(false)
    } catch (ex) {
      setClaimMsg('❌ ' + ex.message)
    } finally {
      setClaimBusy(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      {lightbox && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setLightbox('')}>
          <img src={lightbox} alt="" className="max-w-full max-h-[90vh] rounded-2xl object-contain" />
        </div>
      )}

      <div className="text-xs text-gray-400 flex items-center gap-1.5">
        <Link href="/" className="hover:text-green-700">Trang chủ</Link>
        <span>/</span>
        <Link href="/quan-an" className="hover:text-green-700">Quán chay</Link>
        <span>/</span>
        <span className="text-gray-600 truncate">{r.name}</span>
      </div>

      {/* Header card */}
      <div className="bg-white rounded-3xl border border-green-100 overflow-hidden">
        <div className="relative h-56 sm:h-72 bg-green-100">
          {(r.coverImage || r.images?.[0]) ? (
            <img src={r.coverImage || r.images[0]} alt={r.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-7xl">🥗</div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          <div className="absolute bottom-4 inset-x-4 text-white">
            <div className="flex flex-wrap gap-1.5 mb-1.5">
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-green-600">{r.type || 'thuần chay'}</span>
              {r.verified && <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/25 backdrop-blur">✓ Đã xác minh</span>}
              {open !== null && (
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${open ? 'bg-emerald-500' : 'bg-red-500'}`}>
                  {open ? '🟢 Đang mở cửa' : '🔴 Đã đóng cửa'}
                </span>
              )}
              {r.avgRating > 0 && <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-500">★ {r.avgRating} ({r.reviewCount})</span>}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black drop-shadow">{r.name}</h1>
          </div>
        </div>

        {/* Info & Quick Actions */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-start gap-2.5">
              <span className="text-lg">📍</span>
              <div>
                <p className="text-[11px] font-bold text-gray-400 uppercase">Địa chỉ</p>
                <p className="font-bold text-gray-900">{r.address}</p>
                {r.province && r.province !== 'Chưa phân loại' && <p className="text-xs text-green-700 font-semibold">{r.province}</p>}
              </div>
            </div>
            <div className="space-y-2">
              {r.hours && <p className="text-sm"><span className="font-bold text-gray-500">🕐 Giờ mở cửa:</span> <strong>{r.hours}</strong></p>}
              {r.phone && <p className="text-sm"><span className="font-bold text-gray-500">📞 Điện thoại:</span> <a href={tel} className="font-black text-green-700">{r.phone}</a></p>}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a href={buildMapsDir(r)} target="_blank" rel="noreferrer"
              className="flex-1 sm:flex-none text-center bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-sm px-5 py-2.5 rounded-xl">
              🧭 Hướng dẫn đường đi
            </a>
            {tel && (
              <a href={tel} className="flex-1 sm:flex-none text-center bg-green-600 hover:bg-green-700 text-white font-extrabold text-sm px-5 py-2.5 rounded-xl">
                📞 Gọi quán
              </a>
            )}
            {zalo && (
              <a href={zalo} target="_blank" rel="noreferrer"
                className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm px-4 py-2.5 rounded-xl">
                💬 Zalo
              </a>
            )}
            {r.facebookPage && (
              <a href={r.facebookPage} target="_blank" rel="noreferrer"
                className="bg-blue-50 text-blue-700 border border-blue-200 font-bold text-sm px-4 py-2.5 rounded-xl">
                📘 Facebook
              </a>
            )}
          </div>

          {r.description && <p className="text-sm text-gray-700 leading-relaxed pt-2 border-t border-gray-100">{r.description}</p>}

          {user && !r.ownerId && (
            <div className="pt-2">
              <button onClick={() => setShowClaim(p => !p)} className="text-xs font-bold text-orange-600 hover:underline">
                🏪 Bạn là chủ quán này? Đăng ký quản lý quán
              </button>
            </div>
          )}
          {claimMsg && <p className="text-xs font-bold text-green-700 bg-green-50 p-3 rounded-xl">{claimMsg}</p>}
          {showClaim && (
            <form onSubmit={handleClaim} className="bg-orange-50 border border-orange-200 rounded-2xl p-4 space-y-3">
              <p className="font-bold text-sm text-orange-800">Xác nhận quyền chủ quán</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input value={claimForm.ownerName} onChange={e => setClaimForm(p => ({ ...p, ownerName: e.target.value }))}
                  required placeholder="Họ tên chủ quán" className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white" />
                <input value={claimForm.ownerPhone} onChange={e => setClaimForm(p => ({ ...p, ownerPhone: e.target.value }))}
                  required placeholder="Số điện thoại / Zalo" className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white" />
              </div>
              <ImagePicker value={claimForm.proof} onChange={v => setClaimForm(p => ({ ...p, proof: v }))} max={1} folder="claims" label="Ảnh bảng hiệu / giấy tờ chứng minh (tuỳ chọn)" />
              <button type="submit" disabled={claimBusy} className="bg-orange-500 text-white text-xs font-extrabold px-4 py-2 rounded-xl">
                {claimBusy ? 'Đang gửi...' : 'Gửi yêu cầu'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Menu tham khảo */}
      <div className="bg-white rounded-2xl border border-green-100 p-4 sm:p-5 space-y-4">
        <h2 className="font-black text-base text-gray-900">📋 Menu tham khảo</h2>

        {Object.keys(groupedMenu).length > 0 ? (
          <div className="space-y-4">
            {Object.entries(groupedMenu).map(([cat, items]) => (
              <div key={cat}>
                <p className="text-xs font-black text-green-700 uppercase tracking-wider mb-2">{cat}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {items.map((m, i) => (
                    <div key={i} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-green-50/50 border border-green-100">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-gray-900">{m.name}</p>
                        {m.description && <p className="text-xs text-gray-500 line-clamp-1">{m.description}</p>}
                      </div>
                      <span className="font-black text-sm text-green-700 flex-shrink-0">{fmtVnd(m.price)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : !r.menuPhotos?.length ? (
          <p className="text-sm text-gray-400">Quán chưa cập nhật danh sách món tham khảo.</p>
        ) : null}

        {r.menuPhotos?.length > 0 && (
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase mb-2">Ảnh chụp thực đơn ({r.menuPhotos.length})</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {r.menuPhotos.map((u, i) => (
                <img key={i} src={u} alt="" onClick={() => setLightbox(u)}
                  className="aspect-square rounded-xl object-cover cursor-pointer border border-gray-200 hover:opacity-90" />
              ))}
            </div>
          </div>
        )}

        {r.spaceImages?.length > 0 && (
          <div className="pt-2 border-t border-gray-100">
            <p className="text-xs font-bold text-gray-500 uppercase mb-2">Không gian quán ({r.spaceImages.length})</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {r.spaceImages.map((u, i) => (
                <img key={i} src={u} alt="" onClick={() => setLightbox(u)}
                  className="aspect-square rounded-xl object-cover cursor-pointer border border-gray-200 hover:opacity-90" />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Đánh giá quán */}
      <ReviewSection targetType="restaurant" targetId={r.id} withRating={true} title="⭐ Đánh giá quán chay" />
    </div>
  )
}
