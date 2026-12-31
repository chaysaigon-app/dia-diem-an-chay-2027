'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

export default function DangNhapPage() {
  const router = useRouter()
  const { loginEmail, loginGoogle } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function handleSubmit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    try { await loginEmail(email.trim(), password); router.push('/dashboard') }
    catch (ex) { setErr(ex.message || 'Đăng nhập thất bại') }
    setBusy(false)
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-purple-100 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="text-center">
          <div className="text-4xl mb-2">🪷</div>
          <h1 className="text-2xl font-black text-purple-950">Đăng nhập</h1>
          <p className="text-xs text-zinc-500 mt-1">Đăng nhập để mua sắm, mở gian hàng nhà hàng chay &amp; quản lý đơn</p>
        </div>
        <button type="button" onClick={() => loginGoogle().then(() => router.push('/dashboard')).catch(e => setErr(e.message))} disabled={busy}
          className="w-full py-3 rounded-xl border-2 border-purple-100 hover:bg-purple-50 font-extrabold text-sm">🔵 Tiếp tục với Google</button>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Email" className="w-full rounded-xl border border-purple-200 px-4 py-3 text-sm focus:outline-none focus:border-purple-600" />
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Mật khẩu" className="w-full rounded-xl border border-purple-200 px-4 py-3 text-sm focus:outline-none focus:border-purple-600" />
          {err && <p className="text-xs text-rose-600 font-bold">❌ {err}</p>}
          <button type="submit" disabled={busy} className="w-full py-3 rounded-xl bg-cta-gradient text-white font-black text-sm">{busy ? '⏳ Đang xử lý...' : 'Đăng nhập'}</button>
        </form>
        <p className="text-center text-xs text-zinc-500">Chưa có tài khoản? <Link href="/dang-ky" className="text-purple-700 font-extrabold underline">Đăng ký miễn phí</Link></p>
      </div>
    </div>
  )
}
