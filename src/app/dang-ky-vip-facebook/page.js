'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getVipFbConfig, submitVipFbRequest } from '@/lib/db'
import { DEFAULT_VIP_FB_CONFIG, VIP_FB_DURATIONS, fmtVnd, fmtMoney } from '@/lib/constants'
import ImagePicker from '@/components/ImagePicker'

const BENEFITS = [
  { icon: '✅', text: 'Duyệt bài tự động – không cần chờ admin' },
  { icon: '📌', text: 'Ưu tiên ghim bài lên đầu group' },
  { icon: '🏷️', text: 'Badge "Thành viên VIP" trong group' },
  { icon: '🔔', text: 'Thông báo sự kiện & ưu đãi trước' },
  { icon: '💬', text: 'Hỗ trợ trực tiếp từ Admin qua Zalo' },
]

const inp = 'w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-blue-600'
const lbl = 'block text-xs font-bold text-zinc-700 mb-1.5'

export default function DangKyVipFacebookPage() {
  const [cfg, setCfg]         = useState(DEFAULT_VIP_FB_CONFIG)
  const [duration, setDur]    = useState('1thang')
  const [form, setForm]       = useState({ hoTen: '', zalo: '', linkFacebook: '', email: '', ghiChu: '', bill: [] })
  const [saving, setSaving]   = useState(false)
  const [copied, setCopied]   = useState(false)
  const [err, setErr]         = useState('')
  const [reqId, setReqId]     = useState('')
  const [lookupId, setLookup] = useState('')

  useEffect(() => { getVipFbConfig().then(setCfg) }, [])

  const price = cfg.pricing?.[duration] ?? DEFAULT_VIP_FB_CONFIG.pricing[duration] ?? 100000
  const base1Month = Number(cfg.pricing?.['1thang']) || 100000

  function calcSavePct(months, p) {
    if (months <= 1 || !base1Month || !p || p <= 0) return 0
    const full = base1Month * months
    if (p >= full) return 0
    return Math.round((1 - p / full) * 100)
  }

  function copyAccount() {
    if (!cfg.payment?.account) return
    navigator.clipboard?.writeText(cfg.payment.account).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  async function handleSubmit(e) {
    e.preventDefault(); setErr('')
    if (!form.hoTen.trim())        return setErr('Vui lòng nhập họ và tên')
    if (!form.zalo.trim())         return setErr('Vui lòng nhập số Zalo / SĐT')
    if (!form.linkFacebook.trim()) return setErr('Vui lòng nhập link Facebook của bạn')
    if (price > 0 && !form.bill.length) return setErr('Vui lòng tải ảnh bill chuyển khoản')

    setSaving(true)
    try {
      const id = await submitVipFbRequest({
        hoTen:        form.hoTen.trim(),
        zalo:         form.zalo.trim(),
        linkFacebook: form.linkFacebook.trim(),
        email:        form.email.trim(),
        ghiChu:       form.ghiChu.trim(),
        duration,
        price,
        billUrl:      form.bill[0] || '',
      })
      setReqId(id)
    } catch (ex) {
      setErr('Lỗi gửi đăng ký: ' + (ex.message || 'Vui lòng thử lại'))
    }
    setSaving(false)
  }

  // ── Màn hình gửi thành công ──
  if (reqId) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl border border-blue-100 p-7 text-center space-y-4 shadow-sm">
          <div className="text-5xl">🎉</div>
          <h1 className="text-xl font-black text-emerald-700">Đã gửi đăng ký thành công!</h1>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Admin sẽ xét duyệt và liên hệ qua Zalo <strong>{form.zalo}</strong> trong vòng <strong>24 giờ</strong>.
          </p>
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-left space-y-1.5">
            <p className="text-xs text-zinc-600">Mã tra cứu đăng ký của bạn:</p>
            <p className="font-mono font-black text-emerald-900 break-all">{reqId}</p>
            <Link href={`/dang-ky-vip-facebook/tra-cuu/${reqId}`} className="inline-block text-xs font-bold text-blue-600 underline">
              Tra cứu trạng thái tại đây →
            </Link>
          </div>
          <a href={cfg.groupUrl} target="_blank" rel="noreferrer"
            className="block w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-sm">
            Vào Group {cfg.groupName} →
          </a>
          <Link href="/" className="block text-xs font-bold text-zinc-500 hover:text-pink-700">← Về trang chủ</Link>
        </div>
      </div>
    )
  }

  // ── Trang đăng ký VIP Group Facebook (KHÔNG có khu đăng ký member) ──
  return (
    <div className="max-w-xl mx-auto px-3 sm:px-4 py-6 space-y-4">
      {/* Header */}
      <div className="text-center space-y-1">
        <div className="text-4xl">📘</div>
        <h1 className="text-2xl font-black text-zinc-900">VIP Group Facebook</h1>
        <p className="text-sm text-zinc-600">
          Group{' '}
          <a href={cfg.groupUrl} target="_blank" rel="noreferrer" className="text-blue-600 font-extrabold hover:underline">
            {cfg.groupName}
          </a>
          {' '}– Cộng đồng ăn chay lớn nhất Việt Nam
        </p>
      </div>

      {/* Quyền lợi khi đăng ký VIP */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 sm:p-5 space-y-2">
        <h2 className="font-black text-blue-700 text-sm sm:text-base mb-2">Quyền lợi khi đăng ký VIP</h2>
        {BENEFITS.map(b => (
          <div key={b.text} className="flex items-start gap-2.5 text-sm text-zinc-800">
            <span className="flex-shrink-0">{b.icon}</span>
            <span>{b.text}</span>
          </div>
        ))}
      </div>

      {/* Chọn thời hạn */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-5 space-y-3 shadow-sm">
        <h2 className="font-black text-sm sm:text-base text-zinc-900">Chọn thời hạn</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {VIP_FB_DURATIONS.map(d => {
            const p = cfg.pricing?.[d.key] ?? DEFAULT_VIP_FB_CONFIG.pricing[d.key] ?? 0
            const savePct = calcSavePct(d.months, p)
            const active = duration === d.key
            return (
              <button key={d.key} type="button" onClick={() => setDur(d.key)}
                className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                  active ? 'border-blue-600 bg-blue-50/80 shadow-sm' : 'border-zinc-200 bg-zinc-50/50 hover:border-blue-300'
                }`}>
                <p className={`font-extrabold text-sm ${active ? 'text-blue-700' : 'text-zinc-800'}`}>{d.label}</p>
                <p className="font-black text-base sm:text-lg text-rose-600 mt-0.5">
                  {p === 0 ? 'Miễn phí' : fmtMoney(p)}
                </p>
                {savePct > 0 && (
                  <p className="text-[11px] font-extrabold text-emerald-700 mt-0.5">🏷️ Tiết kiệm {savePct}%</p>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Thông tin chuyển khoản */}
      {price > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-2 text-sm text-zinc-800">
          <h2 className="font-black text-amber-800 text-sm sm:text-base">
            💳 Chuyển khoản trước – {fmtMoney(price)}
          </h2>
          <div className="space-y-1">
            <p><span className="text-zinc-500">Ngân hàng:</span> <strong>{cfg.payment?.bank || 'MB Bank'}</strong></p>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-zinc-500">Số tài khoản:</span>
              <strong className="font-mono text-base tracking-wide text-zinc-900">{cfg.payment?.account || '0909108890'}</strong>
              <button type="button" onClick={copyAccount}
                className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-200/80 hover:bg-amber-300 text-amber-950">
                {copied ? '✅ Đã copy' : '📋 Copy STK'}
              </button>
            </div>
            <p><span className="text-zinc-500">Tên:</span> <strong>{cfg.payment?.name || 'NGUYEN THANH PHU'}</strong></p>
          </div>
          <div className="bg-amber-100/90 rounded-xl px-3.5 py-2.5 text-xs text-amber-950 space-y-0.5">
            <p>📝 Nội dung CK: <strong>VIP FB {form.hoTen.trim() || '[Họ tên]'} {form.zalo.trim() || '[SĐT]'}</strong></p>
            <p className="text-amber-800">Ví dụ: VIP FB Nguyen Van A 0901234567</p>
          </div>
        </div>
      )}

      {/* Form thông tin đăng ký */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4 shadow-sm">
        <h2 className="font-black text-base text-zinc-900">Thông tin đăng ký</h2>

        <div>
          <label className={lbl}>Họ và tên <span className="text-rose-500">*</span></label>
          <input value={form.hoTen} onChange={e => setForm(p => ({ ...p, hoTen: e.target.value }))}
            required placeholder="Nguyễn Văn A" className={inp} />
        </div>

        <div>
          <label className={lbl}>Số Zalo / SĐT <span className="text-rose-500">*</span></label>
          <input value={form.zalo} onChange={e => setForm(p => ({ ...p, zalo: e.target.value }))}
            required inputMode="tel" placeholder="0901234567" className={inp} />
          <p className="text-[11px] text-zinc-500 mt-1">Admin sẽ liên hệ và cấp quyền qua số này</p>
        </div>

        <div>
          <label className={lbl}>Link Facebook của bạn <span className="text-rose-500">*</span></label>
          <input value={form.linkFacebook} onChange={e => setForm(p => ({ ...p, linkFacebook: e.target.value }))}
            required placeholder="https://facebook.com/ten.cua.ban" className={inp} />
          <p className="text-[11px] text-zinc-500 mt-1">Admin dùng link này để cấp quyền duyệt bài trong group</p>
        </div>

        <div>
          <label className={lbl}>Email <span className="font-normal text-zinc-400">(không bắt buộc)</span></label>
          <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
            placeholder="email@gmail.com" className={inp} />
        </div>

        <div>
          <label className={lbl}>Ghi chú <span className="font-normal text-zinc-400">(không bắt buộc)</span></label>
          <textarea value={form.ghiChu} onChange={e => setForm(p => ({ ...p, ghiChu: e.target.value }))}
            rows={2} placeholder="Thời gian bạn muốn bắt đầu, câu hỏi..." className={inp + ' resize-none'} />
        </div>

        {price > 0 && (
          <ImagePicker
            value={form.bill}
            onChange={v => setForm(p => ({ ...p, bill: v }))}
            max={1}
            folder="bills-fb"
            label="Ảnh bill chuyển khoản *"
          />
        )}

        {err && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold px-3.5 py-2.5 rounded-xl">
            ❌ {err}
          </div>
        )}

        <button type="submit" disabled={saving}
          className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-300 text-white font-black text-sm shadow transition-colors">
          {saving ? '⏳ Đang gửi...' : `Gửi đăng ký – ${price === 0 ? 'Miễn phí' : fmtVnd(price)}`}
        </button>

        <p className="text-center text-xs text-zinc-500 leading-relaxed">
          Bằng cách đăng ký, bạn đồng ý với{' '}
          <Link href="/quy-dinh" className="text-blue-600 font-semibold hover:underline">điều khoản sử dụng</Link>.
          <br />
          Câu hỏi? Liên hệ Admin qua{' '}
          <a href={cfg.payment?.zaloAdmin || 'https://zalo.me/0909108890'} target="_blank" rel="noreferrer" className="text-emerald-700 font-bold hover:underline">
            Zalo
          </a>.
        </p>
      </form>

      {/* Tra cứu trạng thái */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-4 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
        <span className="text-xs font-bold text-zinc-600 flex-shrink-0">Đã đăng ký?</span>
        <input value={lookupId} onChange={e => setLookup(e.target.value)}
          placeholder="Nhập mã tra cứu trạng thái..."
          className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs focus:outline-none focus:border-blue-500" />
        <Link href={lookupId.trim() ? `/dang-ky-vip-facebook/tra-cuu/${lookupId.trim()}` : '#'}
          className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold text-center">
          Tra cứu trạng thái →
        </Link>
      </div>
    </div>
  )
}
