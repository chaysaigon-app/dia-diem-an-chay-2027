'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

export default function DangNhapPage() {
  const router = useRouter()
  const { loginEmail, loginGoogle } = useAuth()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy]         = useState(false)
  const [err, setErr]           = useState('')

  async function handleSubmit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      await loginEmail(email.trim(), password)
      router.push('/dashboard')
    } catch (ex) { setErr(ex.message || 'Đăng nhập thất bại') }
    setBusy(false)
  }

  async function handleGoogle() {
    setBusy(true); setErr('')
    try {
      await loginGoogle()
      router.push('/dashboard')
    } catch (ex) { setErr(ex.message || 'Lỗi đăng nhập Google') }
    setBusy(false)
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-green-100 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="text-center">
          <div className="text-4xl mb-2">🌿</div>
          <h1 className="text-2xl font-black text-gray-900">Đăng nhập</h1>
          <p className="text-xs text-gray-500 mt-1">Đăng nhập để bán hàng, thêm quán, chia sẻ món chay &amp; đánh giá</p>
        </div>

        <button type="button" onClick={handleGoogle} disabled={busy}
          className="w-full py-3 rounded-xl border-2 border-gray-200 hover:bg-gray-50 font-extrabold text-sm flex items-center justify-center gap-2">
          <span>🔵</span> Tiếp tục với Google
        </button>

        <div className="flex items-center gap-3 text-xs text-gray-400">
          <div className="flex-1 h-px bg-gray-200" /><span>hoặc email</span><div className="flex-1 h-px bg-gray-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Email của bạn"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-green-500" />
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Mật khẩu"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-green-500" />
          {err && <p className="text-xs text-red-600 font-bold">❌ {err}</p>}
          <button type="submit" disabled={busy}
            className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-black text-sm">
            {busy ? '⏳ Đang xử lý...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-500">
          Chưa có tài khoản? <Link href="/dang-ky" className="text-green-700 font-extrabold underline">Đăng ký miễn phí</Link>
        </p>
      </div>
    </div>
  )
}
