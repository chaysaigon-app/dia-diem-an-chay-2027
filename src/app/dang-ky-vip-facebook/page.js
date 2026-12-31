'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getVipFbConfig, submitVipFbRequest } from '@/lib/db'
import { DEFAULT_VIP_FB_CONFIG, VIP_FB_DURATIONS, fmtVnd } from '@/lib/constants'
import ImagePicker from '@/components/ImagePicker'

const inp = 'w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600'

export default function DangKyVipFacebookPage() {
  const [cfg, setCfg]         = useState(DEFAULT_VIP_FB_CONFIG)
  const [duration, setDur]    = useState('1thang')
  const [form, setForm]       = useState({ hoTen: '', zalo: '', linkFacebook: '', email: '', ghiChu: '', bill: [] })
  const [saving, setSaving]   = useState(false)
  const [err, setErr]         = useState('')
  const [reqId, setReqId]     = useState('')
  const [lookupId, setLookup] = useState('')

  useEffect(() => { getVipFbConfig().then(setCfg) }, [])

  const price = cfg.pricing?.[duration] ?? 50000

  async function handleSubmit(e) {
    e.preventDefault(); setErr('')
    if (!form.hoTen.trim() || !form.zalo.trim() || !form.linkFacebook.trim()) {
      return setErr('Vui lòng điền họ tên, Zalo và link Facebook')
    }
    if (price > 0 && !form.bill.length) return setErr('Vui lòng tải ảnh bill chuyển khoản')
    setSaving(true)
    try {
      const id = await submitVipFbRequest({ ...form, duration, price, billUrl: form.bill[0] || '' })
      setReqId(id)
    } catch (ex) { setErr(ex.message) }
    setSaving(false)
  }

  if (reqId) return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-blue-100 p-7 text-center space-y-4 shadow-sm">
        <div className="text-5xl">🎉</div>
        <h1 className="text-xl font-black text-blue-700">Gửi đăng ký VIP Group FB thành công!</h1>
        <p className="text-sm text-zinc-600">Admin sẽ kiểm tra bill và cài quyền duyệt bài tự động trên Group trong 24h, liên hệ Zalo <strong>{form.zalo}</strong>.</p>
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-left">
          <p className="text-xs text-zinc-500">Mã tra cứu:</p>
          <p className="font-mono font-black text-blue-900 break-all mt-1">{reqId}</p>
          <Link href={`/dang-ky-vip-facebook/tra-cuu/${reqId}`} className="inline-block mt-2 text-xs font-bold text-blue-700 underline">Xem trạng thái →</Link>
        </div>
        <a href={cfg.groupUrl} target="_blank" rel="noreferrer" className="block w-full py-3 rounded-xl bg-blue-600 text-white font-black text-sm">Vào Group {cfg.groupName} →</a>
      </div>
    </div>
  )

  return (
    <div className="max-w-xl mx-auto px-3 sm:px-4 py-6 space-y-4">
      <div className="text-center space-y-1">
        <div className="text-4xl">📘</div>
        <h1 className="text-2xl font-black text-blue-950">Đăng Ký VIP Group Facebook</h1>
        <p className="text-sm text-zinc-500">
          Dành riêng cho Group <a href={cfg.groupUrl} target="_blank" rel="noreferrer" className="text-blue-600 font-extrabold underline">{cfg.groupName}</a> (không cần tài khoản website)
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-950 space-y-1.5">
        <p className="font-extrabold text-blue-800 mb-1">✨ Quyền lợi VIP Group Facebook</p>
        <p>✅ Duyệt bài tự động — đăng bài lên Group không cần chờ Admin duyệt</p>
        <p>📌 Hỗ trợ trực tiếp từ Admin Group qua Zalo</p>
      </div>

      <div className="bg-white rounded-2xl border border-blue-100 p-4 space-y-3 shadow-sm">
        <p className="font-black text-sm">1. Chọn thời hạn VIP Group</p>
        <div className="grid grid-cols-2 gap-2.5">
          {VIP_FB_DURATIONS.map(d => {
            const p = cfg.pricing?.[d.key] ?? 0
            return (
              <button key={d.key} type="button" onClick={() => setDur(d.key)}
                className={`p-3 rounded-xl border-2 text-left ${duration === d.key ? 'border-blue-600 bg-blue-50' : 'border-zinc-200'}`}>
                <p className="font-extrabold text-sm">{d.label}</p>
                <p className="font-black text-base text-rose-600">{p === 0 ? 'Miễn phí' : fmtVnd(p)}</p>
                {d.save && <p className="text-[11px] font-bold text-blue-700">{d.save}</p>}
              </button>
            )
          })}
        </div>
      </div>

      {price > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1 text-sm">
          <p className="font-black text-amber-800">2. Chuyển khoản trước — {fmtVnd(price)}</p>
          {cfg.payment?.account ? (
            <><p>Ngân hàng: <strong>{cfg.payment.bank}</strong> · TK: <strong className="font-mono">{cfg.payment.account}</strong></p><p>Chủ TK: <strong>{cfg.payment.name}</strong></p></>
          ) : <p className="text-xs text-amber-700">Admin chưa cấu hình STK trong /admin/vip-facebook.</p>}
          <div className="bg-amber-100 rounded-xl px-3 py-2 text-xs mt-2">
            📝 Nội dung CK: <strong>VIP FB {form.hoTen || '[Họ tên]'} {form.zalo || '[SĐT]'}</strong>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-blue-100 p-5 space-y-3.5 shadow-sm">
        <p className="font-black text-sm">3. Thông tin Facebook &amp; ảnh bill</p>
        <input value={form.hoTen} onChange={e => setForm(p => ({ ...p, hoTen: e.target.value }))} required placeholder="Họ và tên *" className={inp} />
        <input value={form.zalo} onChange={e => setForm(p => ({ ...p, zalo: e.target.value }))} required inputMode="tel" placeholder="Số Zalo / SĐT *" className={inp} />
        <input value={form.linkFacebook} onChange={e => setForm(p => ({ ...p, linkFacebook: e.target.value }))} required placeholder="Link Facebook cần cài duyệt bài tự động *" className={inp} />
        <input value={form.ghiChu} onChange={e => setForm(p => ({ ...p, ghiChu: e.target.value }))} placeholder="Ghi chú (tuỳ chọn)" className={inp} />
        {price > 0 && <ImagePicker value={form.bill} onChange={v => setForm(p => ({ ...p, bill: v }))} max={1} folder="bills-fb" label="Ảnh bill chuyển khoản *" />}
        {err && <p className="text-xs text-rose-600 font-bold">❌ {err}</p>}
        <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-sm">
          {saving ? '⏳ Đang gửi...' : `Gửi đăng ký VIP Group FB — ${price === 0 ? 'Miễn phí' : fmtVnd(price)}`}
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-blue-100 p-4 flex gap-2">
        <input value={lookupId} onChange={e => setLookup(e.target.value)} placeholder="Đã đăng ký? Dán mã tra cứu..." className="flex-1 rounded-xl border border-blue-200 px-3 py-2 text-xs" />
        <Link href={lookupId.trim() ? `/dang-ky-vip-facebook/tra-cuu/${lookupId.trim()}` : '#'} className="px-4 py-2 rounded-xl bg-blue-900 text-white text-xs font-bold flex items-center">Tra cứu</Link>
      </div>
    </div>
  )
}
