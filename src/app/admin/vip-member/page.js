'use client'
import { useEffect, useState } from 'react'
import { Timestamp } from 'firebase/firestore'
import AdminShell from '@/components/AdminShell'
import {
  listAllVipSellerRequests, resolveVipSellerRequest,
  listUsersAdmin, adminUpdateUser,
  getVipSellerConfig, saveVipSellerConfig,
} from '@/lib/db'
import {
  DEFAULT_VIP_SELLER_CONFIG, VIP_FB_DURATIONS, VIP_FB_DURATION_LABEL, VIP_FB_MONTHS,
  FREE_PRODUCT_LIMIT, isUserVip, addMonths, fmtVnd, fmtDate, buildZalo,
} from '@/lib/constants'

const inp = 'w-full rounded-xl border border-purple-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-purple-600'

export default function AdminVipMemberPage() {
  const [tab, setTab]           = useState('requests') // requests | active | settings
  const [requests, setRequests] = useState([])
  const [users, setUsers]       = useState([])
  const [cfg, setCfg]           = useState(DEFAULT_VIP_SELLER_CONFIG)
  const [msg, setMsg]           = useState('')

  async function load() {
    const [r, u, c] = await Promise.all([
      listAllVipSellerRequests().catch(() => []),
      listUsersAdmin(200).catch(() => []),
      getVipSellerConfig(),
    ])
    setRequests(r); setUsers(u); setCfg(c)
  }
  useEffect(() => { load() }, [])

  async function approveReq(r) {
    const months = VIP_FB_MONTHS[r.duration] || 1
    const exp = addMonths(new Date(), months)
    await resolveVipSellerRequest(r, true, exp, `Đã kích hoạt VIP Member đến ${exp.toLocaleDateString('vi-VN')}`)
    setMsg(`✅ Đã duyệt VIP Member cho ${r.userName || r.userEmail} đến ${exp.toLocaleDateString('vi-VN')}`)
    load()
  }

  async function rejectReq(r) {
    const reason = prompt('Lý do từ chối:', 'Bill chuyển khoản chưa khớp, vui lòng liên hệ Admin.')
    if (reason === null) return
    await resolveVipSellerRequest(r, false, null, reason)
    setMsg('Đã từ chối yêu cầu'); load()
  }

  async function renewUser(u, months) {
    const base = (u.vipExpiry?.toDate && u.vipExpiry.toDate() > new Date()) ? u.vipExpiry.toDate() : new Date()
    const exp = addMonths(base, months)
    await adminUpdateUser(u.id, { isVip: true, vipExpiry: Timestamp.fromDate(exp) })
    setMsg(`✅ Đã gia hạn VIP cho ${u.displayName || u.email} đến ${exp.toLocaleDateString('vi-VN')}`)
    load()
  }

  async function revokeUser(u) {
    if (!confirm(`Gỡ quyền VIP Member của ${u.displayName || u.email}?`)) return
    await adminUpdateUser(u.id, { isVip: false, vipExpiry: null })
    setMsg('Đã gỡ quyền VIP Member'); load()
  }

  const pendingReqs = requests.filter(r => r.status === 'pending')
  const vipUsers    = users.filter(u => u.isVip && u.role !== 'admin')

  return (
    <AdminShell title={`⭐ VIP Member Website (Đăng >${FREE_PRODUCT_LIMIT} SP)`}>
      <div className="space-y-4">
        <div className="bg-purple-50 border border-purple-200 rounded-2xl p-3.5 text-xs text-purple-900">
          ⭐ Khu vực này quản lý riêng <strong>VIP Member trên Website</strong> (cho phép nhà hàng/shop đăng trên {FREE_PRODUCT_LIMIT} sản phẩm) — <strong>độc lập hoàn toàn</strong> với tool VIP Group Facebook.
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            ['requests', `📩 Yêu cầu nâng cấp${pendingReqs.length ? ` (${pendingReqs.length})` : ''}`],
            ['active', `⭐ Thành viên đang VIP (${vipUsers.length})`],
            ['settings', '⚙️ Bảng giá & STK VIP Web'],
          ].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === k ? 'bg-cta-gradient text-white' : 'bg-white border border-purple-100 text-zinc-700'}`}>
              {l}
            </button>
          ))}
        </div>

        {msg && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold p-3 rounded-xl">{msg}</div>}

        {tab === 'requests' && (
          <div className="space-y-3">
            {requests.length === 0 ? <div className="bg-white rounded-2xl p-8 text-center text-zinc-400 text-sm">Chưa có yêu cầu nâng cấp VIP Member nào.</div>
            : requests.map(r => (
              <div key={r.id} className="bg-white rounded-2xl border border-purple-100 p-4 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <p className="font-black text-zinc-900">{r.userName || 'Thành viên'} <span className="text-xs font-normal text-zinc-400">({r.userEmail})</span></p>
                    <p className="text-xs text-zinc-600">
                      {r.shopName ? `Shop: ${r.shopName} · ` : ''}Zalo: <strong>{r.phone}</strong> · {VIP_FB_DURATION_LABEL[r.duration] || r.duration} · <strong className="text-rose-600">{fmtVnd(r.price)}</strong> · {fmtDate(r.createdAt)}
                    </p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${r.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : r.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                    {r.status === 'approved' ? '✅ Đã duyệt' : r.status === 'rejected' ? '❌ Từ chối' : '⏳ Chờ duyệt'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {r.billUrl && <a href={r.billUrl} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-bold">🧾 Xem bill chuyển khoản →</a>}
                  {buildZalo(r.phone) && <a href={buildZalo(r.phone)} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-bold">💬 Nhắn Zalo</a>}
                </div>
                {r.status === 'pending' && (
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => approveReq(r)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black">✅ Duyệt &amp; Mở VIP ngay</button>
                    <button onClick={() => rejectReq(r)} className="px-4 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold">❌ Từ chối</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'active' && (
          <div className="bg-white rounded-2xl border border-purple-100 divide-y divide-purple-50">
            {vipUsers.length === 0 ? <p className="p-8 text-center text-zinc-400 text-sm">Chưa có nhà bán hàng nào đang là VIP Member.</p>
            : vipUsers.map(u => {
              const active = isUserVip(u)
              return (
                <div key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm">
                    <p className="font-black text-zinc-900">{u.displayName} <span className="text-xs font-normal text-zinc-400">({u.email})</span></p>
                    <p className="text-xs text-zinc-500">
                      {u.shopSlug ? `/shop/${u.shopSlug} · ` : ''}Hết hạn: <strong className={active ? 'text-emerald-700' : 'text-rose-600'}>{u.vipExpiry ? fmtDate(u.vipExpiry) : 'Không thời hạn'}</strong>
                    </p>
                  </div>
                  <div className="flex gap-1.5 flex-wrap">
                    <button onClick={() => renewUser(u, 1)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700">+1 tháng</button>
                    <button onClick={() => renewUser(u, 3)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700">+3 tháng</button>
                    <button onClick={() => revokeUser(u)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600">Gỡ VIP</button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {tab === 'settings' && (
          <form onSubmit={async e => { e.preventDefault(); await saveVipSellerConfig(cfg); setMsg('✅ Đã lưu bảng giá & STK VIP Member Website') }}
            className="bg-white rounded-2xl border border-purple-100 p-5 space-y-4 max-w-2xl">
            <div>
              <p className="font-black text-sm mb-2">💰 Bảng giá VIP Member Website (&gt;{FREE_PRODUCT_LIMIT} sản phẩm)</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {VIP_FB_DURATIONS.map(d => (
                  <div key={d.key}>
                    <label className="text-xs text-zinc-500">{d.label}</label>
                    <input type="number" value={cfg.pricing?.[d.key] ?? 0}
                      onChange={e => setCfg(p => ({ ...p, pricing: { ...p.pricing, [d.key]: Number(e.target.value) } }))} className={inp} />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="font-black text-sm mb-2">🏦 Thông tin chuyển khoản nhận tiền VIP Web</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input value={cfg.payment?.bank || ''} onChange={e => setCfg(p => ({ ...p, payment: { ...p.payment, bank: e.target.value } }))} placeholder="Ngân hàng" className={inp} />
                <input value={cfg.payment?.account || ''} onChange={e => setCfg(p => ({ ...p, payment: { ...p.payment, account: e.target.value } }))} placeholder="Số tài khoản" className={inp} />
                <input value={cfg.payment?.name || ''} onChange={e => setCfg(p => ({ ...p, payment: { ...p.payment, name: e.target.value } }))} placeholder="Chủ tài khoản" className={inp} />
                <input value={cfg.payment?.phoneAdmin || ''} onChange={e => setCfg(p => ({ ...p, payment: { ...p.payment, phoneAdmin: e.target.value } }))} placeholder="SĐT Admin (hiện trên popup Liên hệ Admin)" className={inp} />
                <input value={cfg.payment?.zaloAdmin || ''} onChange={e => setCfg(p => ({ ...p, payment: { ...p.payment, zaloAdmin: e.target.value } }))} placeholder="Link Zalo Admin (https://zalo.me/...)" className={inp} />
              </div>
            </div>
            <button type="submit" className="bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-xl">💾 Lưu cài đặt VIP Web</button>
          </form>
        )}
      </div>
    </AdminShell>
  )
}
