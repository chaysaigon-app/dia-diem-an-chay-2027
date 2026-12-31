'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { getVipSellerConfig, getMyShop, submitVipSellerRequest, listMyVipSellerRequests } from '@/lib/db'
import { DEFAULT_VIP_SELLER_CONFIG, VIP_FB_DURATIONS, VIP_FB_DURATION_LABEL, FREE_PRODUCT_LIMIT, isUserVip, fmtVnd, fmtDate } from '@/lib/constants'
import ImagePicker from '@/components/ImagePicker'

const inp = 'w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-600'

export default function NangCapVipMemberPage() {
  const { user, profile, loading } = useAuth()
  const [cfg, setCfg]         = useState(DEFAULT_VIP_SELLER_CONFIG)
  const [shop, setShop]       = useState(null)
  const [history, setHistory] = useState([])
  const [duration, setDur]    = useState('1thang')
  const [form, setForm]       = useState({ phone: '', note: '', bill: [] })
  const [saving, setSaving]   = useState(false)
  const [err, setErr]         = useState('')
  const [done, setDone]       = useState(false)

  const vip = isUserVip(profile)

  useEffect(() => { getVipSellerConfig().then(setCfg) }, [])
  useEffect(() => {
    if (!user) return
    getMyShop(user.uid).then(s => {
      setShop(s)
      setForm(p => ({ ...p, phone: p.phone || s?.phone || profile?.phone || '' }))
    }).catch(() => {})
    listMyVipSellerRequests(user.uid).then(setHistory).catch(() => {})
  }, [user, profile])

  const price = cfg.pricing?.[duration] ?? 99000

  async function handleSubmit(e) {
    e.preventDefault(); setErr('')
    if (!user) return setErr('Vui lòng đăng nhập tài khoản bán hàng của bạn')
    if (!form.phone.trim()) return setErr('Vui lòng nhập SĐT / Zalo liên hệ')
    if (price > 0 && !form.bill.length) return setErr('Vui lòng tải ảnh bill chuyển khoản')
    setSaving(true)
    try {
      await submitVipSellerRequest({
        userId: user.uid,
        userName: profile?.displayName || user.displayName || '',
        userEmail: user.email || '',
        shopName: shop?.name || '',
        phone: form.phone,
        duration, price,
        billUrl: form.bill[0] || '',
        note: form.note,
      })
      setDone(true)
      setHistory(await listMyVipSellerRequests(user.uid))
    } catch (ex) { setErr(ex.message) }
    setSaving(false)
  }

  if (loading) return <div className="p-10 text-center text-zinc-400">⏳ Đang tải...</div>

  return (
    <div className="max-w-xl mx-auto px-3 sm:px-4 py-6 space-y-4">
      <div className="text-center space-y-1">
        <div className="text-4xl">⭐</div>
        <h1 className="text-2xl font-black text-purple-950">Nâng Cấp VIP Member Website</h1>
        <p className="text-xs sm:text-sm text-zinc-500">
          Dành riêng cho Nhà hàng / Nhà bán hàng trên sàn muốn đăng <strong>trên {FREE_PRODUCT_LIMIT} sản phẩm không giới hạn</strong>
        </p>
      </div>

      {/* Trạng thái hiện tại */}
      {user && vip && (
        <div className="bg-yellow-50 border-2 border-yellow-400 rounded-2xl p-4 text-sm text-purple-950">
          <p className="font-black">⭐ Tài khoản của bạn đang là VIP Member!</p>
          <p className="text-xs text-zinc-600 mt-1">
            {profile?.vipExpiry ? `Hiệu lực đến: ${fmtDate(profile.vipExpiry)}. Bạn có thể gia hạn thêm bên dưới.` : 'Bạn có quyền đăng sản phẩm không giới hạn.'}
          </p>
        </div>
      )}

      {/* Quyền lợi */}
      <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 text-sm text-purple-950 space-y-1.5">
        <p className="font-extrabold text-purple-800 mb-1">✨ Quyền lợi VIP Member (Website)</p>
        <p>✅ Đăng <strong>không giới hạn số lượng sản phẩm</strong> (thành viên thường tối đa {FREE_PRODUCT_LIMIT} SP)</p>
        <p>✅ Import hàng loạt Excel / CSV / JSON không giới hạn</p>
        <p>✅ Sàn vẫn <strong>0đ hoa hồng</strong> — bạn tự thoả thuận thanh toán &amp; phí giao hàng với khách</p>
        <p className="text-[11px] text-zinc-500 pt-1 border-t border-purple-200/70">
          Lưu ý: Gói này dùng riêng trên website, tách biệt hoàn toàn với gói <Link href="/dang-ky-vip-facebook" className="text-blue-600 font-bold underline">VIP Group Facebook</Link>.
        </p>
      </div>

      {!user ? (
        <div className="bg-white rounded-2xl border border-purple-100 p-6 text-center space-y-3">
          <p className="text-sm text-zinc-600">Vui lòng đăng nhập tài khoản bán hàng trước khi gửi yêu cầu nâng cấp VIP.</p>
          <Link href="/dang-nhap" className="inline-block bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-full">Đăng nhập ngay</Link>
        </div>
      ) : done ? (
        <div className="bg-white rounded-3xl border border-purple-100 p-7 text-center space-y-3 shadow-sm">
          <div className="text-5xl">🎉</div>
          <h2 className="font-black text-lg text-purple-700">Đã gửi yêu cầu nâng cấp VIP!</h2>
          <p className="text-sm text-zinc-600">Admin sẽ kiểm tra bill và kích hoạt tài khoản <strong>{user.email}</strong> trong thời gian sớm nhất.</p>
          <Link href="/dashboard" className="inline-block bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-xl">Quay lại Kênh Nhà Hàng →</Link>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-2xl border border-purple-100 p-4 space-y-3 shadow-sm">
            <p className="font-black text-sm">1. Chọn thời hạn VIP Member</p>
            <div className="grid grid-cols-2 gap-2.5">
              {VIP_FB_DURATIONS.map(d => {
                const p = cfg.pricing?.[d.key] ?? 0
                return (
                  <button key={d.key} type="button" onClick={() => setDur(d.key)}
                    className={`p-3 rounded-xl border-2 text-left ${duration === d.key ? 'border-purple-600 bg-purple-50' : 'border-zinc-200'}`}>
                    <p className="font-extrabold text-sm">{d.label}</p>
                    <p className="font-black text-base text-rose-600">{p === 0 ? 'Miễn phí' : fmtVnd(p)}</p>
                    {d.save && <p className="text-[11px] font-bold text-purple-700">{d.save}</p>}
                  </button>
                )
              })}
            </div>
          </div>

          {price > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1 text-sm">
              <p className="font-black text-amber-800">2. Chuyển khoản — {fmtVnd(price)}</p>
              {cfg.payment?.account ? (
                <><p>Ngân hàng: <strong>{cfg.payment.bank}</strong> · TK: <strong className="font-mono">{cfg.payment.account}</strong></p><p>Chủ TK: <strong>{cfg.payment.name}</strong></p></>
              ) : <p className="text-xs text-amber-700">Admin chưa cài đặt STK trong /admin/vip-member.</p>}
              <div className="bg-amber-100 rounded-xl px-3 py-2 text-xs mt-2">
                📝 Nội dung CK: <strong>VIP WEB {form.phone || user.email}</strong>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-purple-100 p-5 space-y-3.5 shadow-sm">
            <p className="font-black text-sm">3. Xác nhận tài khoản &amp; tải bill</p>
            <div className="bg-purple-50/70 rounded-xl p-3 text-xs text-purple-950">
              <p>Tài khoản nâng cấp: <strong>{profile?.displayName || user.email}</strong> ({user.email})</p>
              {shop?.name && <p>Nhà hàng / Shop: <strong>{shop.name}</strong></p>}
            </div>
            <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} required inputMode="tel" placeholder="Số điện thoại / Zalo *" className={inp} />
            <input value={form.note} onChange={e => setForm(p => ({ ...p, note: e.target.value }))} placeholder="Ghi chú (tuỳ chọn)" className={inp} />
            {price > 0 && <ImagePicker value={form.bill} onChange={v => setForm(p => ({ ...p, bill: v }))} max={1} folder="bills-web-vip" label="Ảnh bill chuyển khoản *" />}
            {err && <p className="text-xs text-rose-600 font-bold">❌ {err}</p>}
            <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-cta-gradient text-white font-black text-sm shadow">
              {saving ? '⏳ Đang gửi...' : `Gửi yêu cầu VIP Member — ${price === 0 ? 'Miễn phí' : fmtVnd(price)}`}
            </button>
          </form>
        </>
      )}

      {/* Lịch sử yêu cầu của user */}
      {history.length > 0 && (
        <div className="bg-white rounded-2xl border border-purple-100 p-4 space-y-2">
          <p className="font-black text-xs text-zinc-500 uppercase">Lịch sử đăng ký VIP của bạn</p>
          {history.map(h => (
            <div key={h.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-purple-50/50">
              <div>
                <p className="font-bold">{VIP_FB_DURATION_LABEL[h.duration] || h.duration} · {fmtVnd(h.price)}</p>
                <p className="text-zinc-400">{fmtDate(h.createdAt)}{h.adminReply ? ` · ${h.adminReply}` : ''}</p>
              </div>
              <span className={`font-bold px-2 py-0.5 rounded-full ${h.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : h.status === 'rejected' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-800'}`}>
                {h.status === 'approved' ? '✅ Đã duyệt' : h.status === 'rejected' ? '❌ Từ chối' : '⏳ Chờ duyệt'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
