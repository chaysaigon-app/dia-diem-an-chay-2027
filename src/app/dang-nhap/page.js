'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

export default function DangNhapPage() {
  const router = useRouter()
  const { user, loginEmail, loginGoogle, resetPassword } = useAuth()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [redirect, setRed]      = useState('/dashboard')
  const [busy, setBusy]         = useState(false)
  const [err, setErr]           = useState('')
  const [info, setInfo]         = useState('')

  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get('redirect')
    if (r && r.startsWith('/')) setRed(r)
  }, [])

  useEffect(() => {
    if (user) router.replace(redirect)
  }, [user, redirect, router])

  async function handleSubmit(e) {
    e.preventDefault(); setBusy(true); setErr(''); setInfo('')
    try {
      await loginEmail(email.trim(), password)
      router.push(redirect)
    } catch (ex) { setErr(ex.message || 'Đăng nhập thất bại') }
    setBusy(false)
  }

  async function handleGoogle() {
    setBusy(true); setErr(''); setInfo('')
    try {
      await loginGoogle()
      router.push(redirect)
    } catch (ex) { setErr(ex.message || 'Lỗi đăng nhập Google') }
    setBusy(false)
  }

  async function handleReset() {
    if (!email.trim()) return setErr('Hãy nhập Email của bạn vào ô Email trước rồi bấm Quên mật khẩu.')
    setBusy(true); setErr(''); setInfo('')
    try {
      await resetPassword(email.trim())
      setInfo('✅ Đã gửi link đặt lại mật khẩu vào email của bạn. Kiểm tra cả hộp thư Spam nhé!')
    } catch (ex) { setErr(ex.message) }
    setBusy(false)
  }

  return (
    <div className="max-w-md mx-auto px-4 py-8 sm:py-10">
      <div className="bg-white rounded-3xl border border-purple-100 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-mall-gradient text-white text-3xl flex items-center justify-center shadow mb-3">🪷</div>
          <h1 className="text-2xl font-black text-purple-950">Đăng nhập</h1>
          <p className="text-xs text-zinc-500 mt-1">Quản lý đơn hàng, lịch sử mua sắm, doanh thu bán &amp; gian hàng chay</p>
        </div>

        <button type="button" onClick={handleGoogle} disabled={busy}
          className="w-full py-3 rounded-xl border-2 border-purple-200 bg-purple-50/40 hover:bg-purple-50 font-extrabold text-sm text-purple-950 flex items-center justify-center gap-2 transition-colors">
          <span>🔵</span> Đăng nhập 1 chạm với Google
        </button>

        <div className="flex items-center gap-3 text-[11px] font-bold text-zinc-400">
          <div className="flex-1 h-px bg-purple-100" /><span>hoặc Email &amp; Mật khẩu</span><div className="flex-1 h-px bg-purple-100" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-zinc-500 mb-1">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="ban@gmail.com" autoComplete="email"
              className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-purple-600" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold text-zinc-500">Mật khẩu</label>
              <button type="button" onClick={handleReset} className="text-[11px] font-bold text-purple-700 hover:underline">
                Quên mật khẩu?
              </button>
            </div>
            <div className="relative">
              <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required placeholder="Nhập mật khẩu" autoComplete="current-password"
                className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 pr-11 text-sm focus:outline-none focus:border-purple-600" />
              <button type="button" onClick={() => setShowPw(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400 hover:text-purple-700">
                {showPw ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
          </div>

          {err && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl font-bold">❌ {err}</p>}
          {info && <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl font-bold">{info}</p>}

          <button type="submit" disabled={busy}
            className="w-full py-3 rounded-xl bg-cta-gradient hover:opacity-95 disabled:opacity-40 text-white font-black text-sm shadow">
            {busy ? '⏳ Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-500">
          Chưa có tài khoản? <Link href={`/dang-ky${redirect !== '/dashboard' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="text-purple-700 font-extrabold underline">Đăng ký miễn phí ngay</Link>
        </p>
      </div>
    </div>
  )
}
