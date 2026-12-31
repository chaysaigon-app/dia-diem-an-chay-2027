'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

export default function DangKyPage() {
  const router = useRouter()
  const { registerEmail, loginGoogle } = useAuth()
  const [form, setForm] = useState({ displayName: '', phone: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr]   = useState('')

  async function handleSubmit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    if (form.password.length < 6) { setErr('Mật khẩu tối thiểu 6 ký tự'); setBusy(false); return }
    try {
      await registerEmail(form)
      router.push('/dashboard')
    } catch (ex) { setErr(ex.message || 'Đăng ký thất bại') }
    setBusy(false)
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-green-100 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="text-center">
          <div className="text-4xl mb-2">🌱</div>
          <h1 className="text-2xl font-black text-gray-900">Tạo tài khoản mới</h1>
          <p className="text-xs text-gray-500 mt-1">Miễn phí mở gian hàng chay, đăng quán &amp; chia sẻ công thức</p>
        </div>

        <button type="button" onClick={() => loginGoogle().then(() => router.push('/dashboard')).catch(e => setErr(e.message))}
          className="w-full py-3 rounded-xl border-2 border-gray-200 hover:bg-gray-50 font-extrabold text-sm">
          🔵 Đăng ký nhanh bằng Google
        </button>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input value={form.displayName} onChange={e => setForm(p => ({ ...p, displayName: e.target.value }))} required placeholder="Họ tên hoặc tên Shop *"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-green-500" />
          <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="Số điện thoại / Zalo" inputMode="tel"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-green-500" />
          <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required placeholder="Email *"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-green-500" />
          <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required placeholder="Mật khẩu (tối thiểu 6 ký tự) *"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-green-500" />
          {err && <p className="text-xs text-red-600 font-bold">❌ {err}</p>}
          <button type="submit" disabled={busy}
            className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-black text-sm">
            {busy ? '⏳ Đang tạo...' : 'Đăng ký ngay'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-500">
          Đã có tài khoản? <Link href="/dang-nhap" className="text-green-700 font-extrabold underline">Đăng nhập</Link>
        </p>
      </div>
    </div>
  )
}
