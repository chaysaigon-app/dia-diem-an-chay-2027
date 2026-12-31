'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { getVipFbConfig, submitVipFbRequest } from '@/lib/db'
import { DEFAULT_VIP_FB_CONFIG, VIP_FB_DURATIONS, fmtVnd } from '@/lib/constants'
import ImagePicker from '@/components/ImagePicker'

const inp = 'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500'

export default function DangKyVipFacebookPage() {
  const { user, profile } = useAuth()
  const [cfg, setCfg]         = useState(DEFAULT_VIP_FB_CONFIG)
  const [duration, setDur]    = useState('1thang')
  const [form, setForm]       = useState({ hoTen: '', zalo: '', linkFacebook: '', email: '', ghiChu: '', bill: [] })
  const [saving, setSaving]   = useState(false)
  const [err, setErr]         = useState('')
  const [reqId, setReqId]     = useState('')
  const [lookupId, setLookup] = useState('')

  useEffect(() => { getVipFbConfig().then(setCfg) }, [])
  useEffect(() => {
    if (profile) {
      setForm(p => ({
        ...p,
        hoTen: p.hoTen || profile.displayName || '',
        zalo: p.zalo || profile.zalo || profile.phone || '',
        email: p.email || profile.email || '',
      }))
    }
  }, [profile])

  const price = cfg.pricing?.[duration] ?? 50000

  async function handleSubmit(e) {
    e.preventDefault(); setErr('')
    if (!form.hoTen.trim() || !form.zalo.trim() || !form.linkFacebook.trim()) {
      return setErr('Vui lòng điền họ tên, Zalo/SĐT và link Facebook')
    }
    if (price > 0 && !form.bill.length) return setErr('Vui lòng tải ảnh bill chuyển khoản')
    setSaving(true)
    try {
      const id = await submitVipFbRequest({
        hoTen: form.hoTen, zalo: form.zalo, linkFacebook: form.linkFacebook,
        email: form.email, ghiChu: form.ghiChu, duration, price,
        billUrl: form.bill[0] || '',
      })
      setReqId(id)
    } catch (ex) { setErr(ex.message) }
    setSaving(false)
  }

  if (reqId) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl border border-green-100 p-7 text-center space-y-4 shadow-sm">
          <div className="text-5xl">🎉</div>
          <h1 className="text-xl font-black text-green-700">Gửi đăng ký VIP thành công!</h1>
          <p className="text-sm text-gray-600">
            Admin sẽ kiểm tra bill và cài quyền duyệt bài tự động trong vòng 24 giờ, liên hệ qua Zalo <strong>{form.zalo}</strong>.
          </p>
          <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-left">
            <p className="text-xs text-gray-500">Mã tra cứu trạng thái của bạn:</p>
            <p className="font-mono font-black text-green-800 break-all mt-1">{reqId}</p>
            <Link href={`/dang-ky-vip-facebook/tra-cuu/${reqId}`} className="inline-block mt-2 text-xs font-bold text-blue-600 underline">
              Xem trạng thái đăng ký →
            </Link>
          </div>
          <a href={cfg.groupUrl} target="_blank" rel="noreferrer"
            className="block w-full py-3 rounded-xl bg-blue-600 text-white font-black text-sm">
            Vào Group {cfg.groupName} →
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto px-3 sm:px-4 py-6 space-y-4">
      <div className="text-center space-y-1">
        <div className="text-4xl">📘</div>
        <h1 className="text-2xl font-black text-gray-900">Đăng Ký VIP Group Facebook</h1>
        <p className="text-sm text-gray-500">
          Group <a href={cfg.groupUrl} target="_blank" rel="noreferrer" className="text-blue-600 font-extrabold underline">{cfg.groupName}</a>
        </p>
      </div>

      {/* Quyền lợi */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-950 space-y-1.5">
        <p className="font-extrabold text-blue-700 mb-2">✨ Quyền lợi thành viên VIP Group</p>
        <p>✅ Duyệt bài tự động — đăng bài lên Group không cần chờ Admin</p>
        <p>📌 Ưu tiên hiển thị &amp; hỗ trợ trực tiếp từ Admin qua Zalo</p>
        <p>🌿 Phù hợp cho quán chay, shop đồ chay &amp; người bán hàng thường xuyên</p>
      </div>

      {/* Chọn gói */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
        <p className="font-black text-sm text-gray-800">1. Chọn thời hạn gói VIP</p>
        <div className="grid grid-cols-2 gap-2.5">
          {VIP_FB_DURATIONS.map(d => {
            const p = cfg.pricing?.[d.key] ?? 0
            const active = duration === d.key
            return (
              <button key={d.key} type="button" onClick={() => setDur(d.key)}
                className={`p-3 rounded-xl border-2 text-left transition-all ${active ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-blue-200'}`}>
                <p className={`font-extrabold text-sm ${active ? 'text-blue-700' : 'text-gray-800'}`}>{d.label}</p>
                <p className="font-black text-base text-red-600">{p === 0 ? 'Miễn phí' : fmtVnd(p)}</p>
                {d.save && <p className="text-[11px] font-bold text-green-600">{d.save}</p>}
              </button>
            )
          })}
        </div>
      </div>

      {/* Chuyển khoản */}
      {price > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1.5 text-sm">
          <p className="font-black text-amber-800">2. Chuyển khoản trước — {fmtVnd(price)}</p>
          {cfg.payment?.account ? (
            <>
              <p>Ngân hàng: <strong>{cfg.payment.bank}</strong></p>
              <p>Số tài khoản: <strong className="font-mono text-base">{cfg.payment.account}</strong></p>
              <p>Chủ tài khoản: <strong>{cfg.payment.name}</strong></p>
            </>
          ) : (
            <p className="text-xs text-amber-700">Admin chưa cấu hình số tài khoản trong mục /admin/vip-facebook.</p>
          )}
          <div className="bg-amber-100/80 rounded-xl px-3 py-2 text-xs text-amber-950 mt-2">
            📝 Nội dung CK: <strong>VIP FB {form.hoTen || '[Họ tên]'} {form.zalo || '[SĐT]'}</strong>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3.5">
        <p className="font-black text-sm text-gray-800">3. Điền thông tin &amp; tải ảnh bill</p>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">Họ và tên *</label>
          <input value={form.hoTen} onChange={e => setForm(p => ({ ...p, hoTen: e.target.value }))} required placeholder="Nguyễn Văn A" className={inp} />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">Số Zalo / SĐT *</label>
          <input value={form.zalo} onChange={e => setForm(p => ({ ...p, zalo: e.target.value }))} required inputMode="tel" placeholder="0901234567" className={inp} />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">Link Facebook cần cài duyệt tự động *</label>
          <input value={form.linkFacebook} onChange={e => setForm(p => ({ ...p, linkFacebook: e.target.value }))} required placeholder="https://facebook.com/ten.cua.ban" className={inp} />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">Ghi chú (tuỳ chọn)</label>
          <input value={form.ghiChu} onChange={e => setForm(p => ({ ...p, ghiChu: e.target.value }))} placeholder="VD: Đã tham gia group..." className={inp} />
        </div>
        {price > 0 && (
          <ImagePicker value={form.bill} onChange={v => setForm(p => ({ ...p, bill: v }))} max={1} folder="bills" label="Ảnh bill chuyển khoản *" />
        )}
        {err && <p className="text-xs text-red-600 font-bold">❌ {err}</p>}
        <button type="submit" disabled={saving}
          className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-black text-sm">
          {saving ? '⏳ Đang gửi...' : `Gửi đăng ký VIP — ${price === 0 ? 'Miễn phí' : fmtVnd(price)}`}
        </button>
      </form>

      {/* Tra cứu nhanh */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 flex gap-2">
        <input value={lookupId} onChange={e => setLookup(e.target.value)} placeholder="Đã đăng ký? Dán mã tra cứu vào đây..."
          className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-xs" />
        <Link href={lookupId.trim() ? `/dang-ky-vip-facebook/tra-cuu/${lookupId.trim()}` : '#'}
          className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold flex items-center">
          Tra cứu
        </Link>
      </div>
    </div>
  )
}
