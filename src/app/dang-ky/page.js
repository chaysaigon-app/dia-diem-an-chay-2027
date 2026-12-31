'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

export default function DangKyPage() {
  const router = useRouter()
  const { user, registerEmail, loginGoogle } = useAuth()
  const [form, setForm]     = useState({ displayName: '', phone: '', email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [redirect, setRed]  = useState('/dashboard')
  const [busy, setBusy]     = useState(false)
  const [err, setErr]       = useState('')

  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get('redirect')
    if (r && r.startsWith('/')) setRed(r)
  }, [])

  useEffect(() => {
    if (user) router.replace(redirect)
  }, [user, redirect, router])

  async function handleSubmit(e) {
    e.preventDefault(); setErr('')
    if (!form.displayName.trim()) return setErr('Vui lòng nhập họ tên hoặc tên nhà hàng')
    if (form.password.length < 6) return setErr('Mật khẩu cần tối thiểu 6 ký tự')
    setBusy(true)
    try {
      await registerEmail({
        displayName: form.displayName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      router.push(redirect)
    } catch (ex) { setErr(ex.message || 'Đăng ký thất bại') }
    setBusy(false)
  }

  async function handleGoogle() {
    setBusy(true); setErr('')
    try {
      await loginGoogle()
      router.push(redirect)
    } catch (ex) { setErr(ex.message || 'Lỗi đăng nhập Google') }
    setBusy(false)
  }

  return (
    <div className="max-w-md mx-auto px-4 py-8 sm:py-10">
      <div className="bg-white rounded-3xl border border-purple-100 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-mall-gradient text-white text-3xl flex items-center justify-center shadow mb-3">🪷</div>
          <h1 className="text-2xl font-black text-purple-950">Đăng ký trong 30 giây</h1>
          <p className="text-xs text-zinc-500 mt-1">Mua bán chay miễn phí 100% · Quản lý đơn hàng &amp; doanh thu dễ dàng</p>
        </div>

        <button type="button" onClick={handleGoogle} disabled={busy}
          className="w-full py-3 rounded-xl border-2 border-purple-200 bg-purple-50/40 hover:bg-purple-50 font-extrabold text-sm text-purple-950 flex items-center justify-center gap-2 transition-colors">
          <span>🔵</span> Đăng ký nhanh 1 chạm bằng Google
        </button>

        <div className="flex items-center gap-3 text-[11px] font-bold text-zinc-400">
          <div className="flex-1 h-px bg-purple-100" /><span>hoặc dùng Email</span><div className="flex-1 h-px bg-purple-100" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-zinc-500 mb-1">Họ tên hoặc Tên Nhà hàng *</label>
            <input value={form.displayName} onChange={e => setForm(p => ({ ...p, displayName: e.target.value }))} required placeholder="VD: Nguyễn Minh / Quán Chay Bình An"
              className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-600" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-zinc-500 mb-1">Số điện thoại / Zalo (để giao nhận hàng)</label>
            <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="0901234567" inputMode="tel"
              className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-600" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-zinc-500 mb-1">Email *</label>
            <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required placeholder="ban@gmail.com" autoComplete="email"
              className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-600" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-zinc-500 mb-1">Mật khẩu (tối thiểu 6 ký tự) *</label>
            <div className="relative">
              <input type={showPw ? 'text' : 'password'} value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required placeholder="Nhập mật khẩu" autoComplete="new-password"
                className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 pr-11 text-sm focus:outline-none focus:border-purple-600" />
              <button type="button" onClick={() => setShowPw(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400 hover:text-purple-700">
                {showPw ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
          </div>

          {err && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl font-bold">❌ {err}</p>}

          <button type="submit" disabled={busy}
            className="w-full py-3 rounded-xl bg-cta-gradient hover:opacity-95 disabled:opacity-40 text-white font-black text-sm shadow">
            {busy ? '⏳ Đang tạo tài khoản...' : 'Tạo tài khoản miễn phí'}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-500">
          Đã có tài khoản? <Link href={`/dang-nhap${redirect !== '/dashboard' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="text-purple-700 font-extrabold underline">Đăng nhập ngay</Link>
        </p>
      </div>
    </div>
  )
}
