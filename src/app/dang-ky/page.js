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
  const [err, setErr] = useState('')

  async function handleSubmit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    if (form.password.length < 6) { setErr('Mật khẩu tối thiểu 6 ký tự'); setBusy(false); return }
    try { await registerEmail(form); router.push('/dashboard') }
    catch (ex) { setErr(ex.message || 'Đăng ký thất bại') }
    setBusy(false)
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-purple-100 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="text-center">
          <div className="text-4xl mb-2">🪷</div>
          <h1 className="text-2xl font-black text-purple-950">Tạo tài khoản mới</h1>
          <p className="text-xs text-zinc-500 mt-1">Miễn phí đặt hàng chay &amp; mở gian hàng nhà hàng</p>
        </div>
        <button type="button" onClick={() => loginGoogle().then(() => router.push('/dashboard')).catch(e => setErr(e.message))}
          className="w-full py-3 rounded-xl border-2 border-purple-100 hover:bg-purple-50 font-extrabold text-sm">🔵 Đăng ký nhanh bằng Google</button>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input value={form.displayName} onChange={e => setForm(p => ({ ...p, displayName: e.target.value }))} required placeholder="Họ tên hoặc tên Nhà hàng / Shop *" className="w-full rounded-xl border border-purple-200 px-4 py-3 text-sm" />
          <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="Số điện thoại / Zalo" inputMode="tel" className="w-full rounded-xl border border-purple-200 px-4 py-3 text-sm" />
          <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required placeholder="Email *" className="w-full rounded-xl border border-purple-200 px-4 py-3 text-sm" />
          <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required placeholder="Mật khẩu (tối thiểu 6 ký tự) *" className="w-full rounded-xl border border-purple-200 px-4 py-3 text-sm" />
          {err && <p className="text-xs text-rose-600 font-bold">❌ {err}</p>}
          <button type="submit" disabled={busy} className="w-full py-3 rounded-xl bg-cta-gradient text-white font-black text-sm">{busy ? '⏳ Đang tạo...' : 'Đăng ký ngay'}</button>
        </form>
        <p className="text-center text-xs text-zinc-500">Đã có tài khoản? <Link href="/dang-nhap" className="text-purple-700 font-extrabold underline">Đăng nhập</Link></p>
      </div>
    </div>
  )
}
