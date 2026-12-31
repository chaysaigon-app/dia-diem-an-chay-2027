'use client'
import { useCallback, useEffect, useState } from 'react'
import {
  collection, getDocs, query, orderBy, doc, addDoc, updateDoc, deleteDoc,
  serverTimestamp, Timestamp,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import AdminShell from '@/components/AdminShell'
import { getVipFbConfig, saveVipFbConfig, getGroupTips, saveGroupTips } from '@/lib/db'
import {
  DEFAULT_VIP_FB_CONFIG, VIP_FB_DURATIONS, VIP_FB_DURATION_LABEL, VIP_FB_MONTHS,
  fmtVnd, fmtDate, daysLeft, addMonths, buildZalo,
} from '@/lib/constants'

const inp = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-blue-500'

function statusBadge(days) {
  if (days === null) return { label: '?', cls: 'bg-gray-100 text-gray-500' }
  if (days > 7)      return { label: `Còn ${days} ngày`, cls: 'bg-green-100 text-green-800' }
  if (days > 0)      return { label: `⚠️ Còn ${days} ngày`, cls: 'bg-amber-100 text-amber-800' }
  return               { label: `Hết hạn ${-days} ngày`, cls: 'bg-red-100 text-red-700' }
}

export default function AdminVipFacebookPage() {
  const [tab, setTab]           = useState('members') // members | requests | settings | tips
  const [members, setMembers]   = useState([])
  const [requests, setRequests] = useState([])
  const [cfg, setCfg]           = useState(DEFAULT_VIP_FB_CONFIG)
  const [tips, setTips]         = useState([])
  const [search, setSearch]     = useState('')
  const [loading, setLoading]   = useState(true)
  const [toast, setToast]       = useState('')

  // Modals
  const [memberModal, setMemberModal]   = useState(null) // null | { mode: 'add'|'edit', data }
  const [renewModal, setRenewModal]     = useState(null) // member
  const [approveModal, setApproveModal] = useState(null) // request
  const [remindModal, setRemindModal]   = useState(null) // { member, text }
  const [tipModal, setTipModal]         = useState(null) // null | { idx, data }

  const flash = m => { setToast(m); setTimeout(() => setToast(''), 3000) }

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [mSnap, rSnap, cData, tData] = await Promise.all([
        getDocs(query(collection(db, 'vip_facebook_members'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(db, 'vip_fb_requests'), orderBy('createdAt', 'desc'))),
        getVipFbConfig(),
        getGroupTips(),
      ])
      setMembers(mSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setRequests(rSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setCfg(cData)
      setTips(tData)
    } catch (e) { flash('❌ ' + e.message) }
    setLoading(false)
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  // ── Member CRUD ──
  async function saveMember(form, editId) {
    const start = new Date(form.startDate)
    const exp = form.customEnd ? new Date(form.customEnd) : addMonths(start, VIP_FB_MONTHS[form.duration] || 1)
    const payload = {
      hoTen: form.hoTen.trim(), zalo: form.zalo.trim(), sdt: form.sdt.trim() || form.zalo.trim(),
      linkFacebook: form.linkFacebook.trim(), email: form.email.trim(), ghiChu: form.ghiChu.trim(),
      duration: form.duration, price: form.price !== '' ? Number(form.price) : null,
      startedAt: Timestamp.fromDate(start), expiresAt: Timestamp.fromDate(exp),
      fbVipInstalled: Boolean(form.fbVipInstalled), status: 'active', updatedAt: serverTimestamp(),
    }
    if (editId) await updateDoc(doc(db, 'vip_facebook_members', editId), payload)
    else await addDoc(collection(db, 'vip_facebook_members'), { ...payload, source: 'admin', createdAt: serverTimestamp() })
    setMemberModal(null); flash('✅ Đã lưu thành viên VIP'); loadAll()
  }

  async function toggleFb(m) {
    const next = !m.fbVipInstalled
    await updateDoc(doc(db, 'vip_facebook_members', m.id), { fbVipInstalled: next, fbVipAt: serverTimestamp(), updatedAt: serverTimestamp() })
    setMembers(prev => prev.map(x => x.id === m.id ? { ...x, fbVipInstalled: next } : x))
    flash(next ? '📘 Đã đánh dấu đã cài duyệt tự động' : '📭 Đánh dấu chưa cài')
  }

  async function handleRenew(m, dur, startStr, customEndStr) {
    const base = startStr ? new Date(startStr) : (daysLeft(m.expiresAt) > 0 && m.expiresAt?.toDate ? m.expiresAt.toDate() : new Date())
    const exp = customEndStr ? new Date(customEndStr) : addMonths(base, VIP_FB_MONTHS[dur] || 1)
    await updateDoc(doc(db, 'vip_facebook_members', m.id), {
      duration: dur, startedAt: Timestamp.fromDate(base), expiresAt: Timestamp.fromDate(exp),
      status: 'active', updatedAt: serverTimestamp(),
    })
    setRenewModal(null); flash(`✅ Đã gia hạn đến ${exp.toLocaleDateString('vi-VN')}`); loadAll()
  }

  function openRemind(m) {
    const days = daysLeft(m.expiresAt)
    const tpl = (days !== null && days <= 0) ? cfg.messages.red : cfg.messages.yellow
    const text = (tpl || '')
      .replace(/{tenNick}/g, m.hoTen || '')
      .replace(/{ngayHetHan}/g, fmtDate(m.expiresAt))
      .replace(/{sdtZalo}/g, m.zalo || '')
    setRemindModal({ member: m, text })
  }

  // ── Request Approve / Reject ──
  async function handleApproveRequest(r, dur, startStr, customEndStr) {
    const base = new Date(startStr)
    const exp = customEndStr ? new Date(customEndStr) : addMonths(base, VIP_FB_MONTHS[dur] || 1)
    await addDoc(collection(db, 'vip_facebook_members'), {
      hoTen: r.hoTen, zalo: r.zalo, sdt: r.sdt || r.zalo, linkFacebook: r.linkFacebook,
      email: r.email || '', ghiChu: r.ghiChu || '', duration: dur, price: r.price ?? null,
      startedAt: Timestamp.fromDate(base), expiresAt: Timestamp.fromDate(exp),
      status: 'active', fbVipInstalled: false, billUrl: r.billUrl || null,
      requestId: r.id, source: 'request', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    await updateDoc(doc(db, 'vip_fb_requests', r.id), {
      status: 'done',
      adminReply: `✅ Đã duyệt VIP Group Facebook ${cfg.groupName}!\nThời hạn: ${VIP_FB_DURATION_LABEL[dur]} (đến ${exp.toLocaleDateString('vi-VN')}).\nCảm ơn bạn đã đồng hành! 🙏`,
      updatedAt: serverTimestamp(),
    })
    setApproveModal(null); flash('✅ Đã duyệt & thêm thành viên VIP'); loadAll()
  }

  async function handleRejectRequest(r) {
    const reason = prompt('Nhập lý do từ chối (gửi cho khách):', 'Thông tin/bill chưa hợp lệ, vui lòng liên hệ Zalo Admin.')
    if (reason === null) return
    await updateDoc(doc(db, 'vip_fb_requests', r.id), { status: 'rejected', adminReply: reason, updatedAt: serverTimestamp() })
    flash('Đã từ chối yêu cầu'); loadAll()
  }

  // ── Save Settings ──
  async function handleSaveSettings(e) {
    e.preventDefault()
    await saveVipFbConfig(cfg)
    flash('✅ Đã lưu cài đặt giá, STK & mẫu tin nhắc')
  }

  // ── Tips CRUD ──
  async function handleSaveTip(tipObj, idx) {
    const next = [...tips]
    if (idx !== null && idx !== undefined) next[idx] = tipObj
    else next.unshift({ ...tipObj, id: 'tip_' + Date.now() })
    await saveGroupTips(next)
    setTips(next); setTipModal(null); flash('✅ Đã lưu mẹo Group Facebook')
  }

  async function handleDeleteTip(idx) {
    if (!confirm('Xoá mẹo này?')) return
    const next = tips.filter((_, i) => i !== idx)
    await saveGroupTips(next); setTips(next); flash('Đã xoá mẹo')
  }

  // Sort members: expiring (1..7d) -> expired -> active
  const sortedMembers = members
    .filter(m => {
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (m.hoTen || '').toLowerCase().includes(q) || (m.zalo || '').includes(q) || (m.linkFacebook || '').toLowerCase().includes(q)
    })
    .sort((a, b) => {
      const da = daysLeft(a.expiresAt) ?? 9999
      const db_ = daysLeft(b.expiresAt) ?? 9999
      const score = d => (d > 0 && d <= 7) ? 0 : (d <= 0 ? 1 : 2)
      return score(da) - score(db_) || da - db_
    })

  const activeCount   = members.filter(m => (daysLeft(m.expiresAt) ?? -1) > 0).length
  const expiringCount = members.filter(m => { const d = daysLeft(m.expiresAt); return d !== null && d > 0 && d <= 7 }).length
  const expiredCount  = members.filter(m => { const d = daysLeft(m.expiresAt); return d !== null && d <= 0 }).length
  const pendingReqs   = requests.filter(r => r.status === 'pending')

  return (
    <AdminShell title="📘 Quản lý VIP Group Facebook & Mẹo Group">
      <div className="space-y-4">
        {toast && <div className="fixed bottom-5 right-5 z-50 bg-gray-900 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-lg">{toast}</div>}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            ['Tổng VIP', members.length, 'bg-blue-50 text-blue-800'],
            ['Đang hiệu lực', activeCount, 'bg-green-50 text-green-800'],
            ['Sắp hết hạn ≤7d', expiringCount, 'bg-amber-50 text-amber-800'],
            ['Đã hết hạn', expiredCount, 'bg-red-50 text-red-700'],
            ['Đơn chờ duyệt', pendingReqs.length, 'bg-purple-50 text-purple-800'],
          ].map(([l, v, cls]) => (
            <div key={l} className={`rounded-2xl p-3.5 ${cls}`}>
              <p className="text-2xl font-black">{v}</p>
              <p className="text-[11px] font-bold opacity-80">{l}</p>
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex flex-wrap gap-1.5">
            {[
              ['members', `👥 Thành viên (${members.length})`],
              ['requests', `📩 Yêu cầu${pendingReqs.length ? ` (${pendingReqs.length})` : ''}`],
              ['settings', '⚙️ Giá · STK · Mẫu nhắc'],
              ['tips', `💡 Mẹo Group FB (${tips.length})`],
            ].map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold ${tab === k ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-700'}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <a href={cfg.groupUrl} target="_blank" rel="noreferrer" className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
              🔗 Vào Group FB ↗
            </a>
            <button onClick={() => setMemberModal({ mode: 'add', data: null })} className="px-3.5 py-2 rounded-xl bg-green-600 text-white text-xs font-extrabold">
              + Thêm VIP thủ công
            </button>
          </div>
        </div>

        {/* TAB 1: MEMBERS */}
        {tab === 'members' && (
          <div className="space-y-3">
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Tìm tên, Zalo, link Facebook..."
              className="w-full max-w-sm rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm" />
            <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-blue-50 text-xs text-blue-900 border-b">
                  <tr>
                    <th className="text-left p-3">Thành viên</th>
                    <th className="text-left p-3">Zalo / FB</th>
                    <th className="text-left p-3">Gói &amp; Hạn</th>
                    <th className="text-left p-3">Trạng thái</th>
                    <th className="text-left p-3">Cài FB</th>
                    <th className="text-right p-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? <tr><td colSpan={6} className="p-8 text-center text-gray-400">⏳ Đang tải...</td></tr>
                  : sortedMembers.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-gray-400">Chưa có thành viên VIP nào</td></tr>
                  : sortedMembers.map(m => {
                    const days = daysLeft(m.expiresAt)
                    const badge = statusBadge(days)
                    return (
                      <tr key={m.id} className={days !== null && days <= 0 ? 'bg-red-50/40' : days !== null && days <= 7 ? 'bg-amber-50/50' : ''}>
                        <td className="p-3">
                          <p className="font-bold text-gray-900">{m.hoTen}</p>
                          {m.ghiChu && <p className="text-[11px] text-gray-400">{m.ghiChu}</p>}
                        </td>
                        <td className="p-3 text-xs space-y-0.5">
                          <p className="font-bold">{m.zalo}</p>
                          <div className="flex gap-2">
                            {buildZalo(m.zalo) && <a href={buildZalo(m.zalo)} target="_blank" rel="noreferrer" className="text-blue-600 font-bold">💬 Zalo</a>}
                            {m.linkFacebook && <a href={m.linkFacebook} target="_blank" rel="noreferrer" className="text-blue-700 font-bold">🔗 FB</a>}
                          </div>
                        </td>
                        <td className="p-3 text-xs whitespace-nowrap">
                          <p className="font-bold">{VIP_FB_DURATION_LABEL[m.duration] || m.duration} {m.price ? `· ${fmtVnd(m.price)}` : ''}</p>
                          <p className="text-gray-400">{fmtDate(m.startedAt)} → {fmtDate(m.expiresAt)}</p>
                        </td>
                        <td className="p-3"><span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap ${badge.cls}`}>{badge.label}</span></td>
                        <td className="p-3">
                          <button onClick={() => toggleFb(m)} className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${m.fbVipInstalled ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-pink-50 text-pink-700 border-pink-200'}`}>
                            {m.fbVipInstalled ? '📘 Đã cài' : '📭 Chưa'}
                          </button>
                        </td>
                        <td className="p-3 text-right whitespace-nowrap space-x-1">
                          <button onClick={() => setMemberModal({ mode: 'edit', data: m })} className="text-xs font-bold px-2 py-1 rounded-lg bg-gray-100">Sửa</button>
                          <button onClick={() => setRenewModal(m)} className="text-xs font-bold px-2 py-1 rounded-lg bg-green-100 text-green-800">Gia hạn</button>
                          <button onClick={() => openRemind(m)} className="text-xs font-bold px-2 py-1 rounded-lg bg-amber-100 text-amber-800">Nhắc Zalo</button>
                          {m.billUrl && <a href={m.billUrl} target="_blank" rel="noreferrer" className="text-xs font-bold px-2 py-1 rounded-lg bg-blue-50 text-blue-700">Bill</a>}
                          <button onClick={() => confirm(`Xoá ${m.hoTen}?`) && deleteDoc(doc(db, 'vip_facebook_members', m.id)).then(loadAll)} className="text-xs font-bold px-2 py-1 rounded-lg bg-red-50 text-red-600">Xoá</button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: REQUESTS */}
        {tab === 'requests' && (
          <div className="space-y-3">
            {requests.length === 0 ? <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-sm">Chưa có yêu cầu đăng ký nào.</div>
            : requests.map(r => (
              <div key={r.id} className="bg-white rounded-2xl border-2 border-gray-100 p-4 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <p className="font-black text-gray-900">{r.hoTen} · <span className="text-blue-600">{r.zalo}</span></p>
                    <p className="text-xs text-gray-500">{fmtDate(r.createdAt)} · {VIP_FB_DURATION_LABEL[r.duration] || r.duration} · <strong className="text-red-600">{fmtVnd(r.price)}</strong></p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${r.status === 'done' ? 'bg-green-100 text-green-700' : r.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>
                    {r.status === 'done' ? '✅ Đã duyệt' : r.status === 'rejected' ? '❌ Từ chối' : '⏳ Chờ duyệt'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {r.linkFacebook && <a href={r.linkFacebook} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-bold">🔗 Mở Facebook cần cài duyệt →</a>}
                  {r.billUrl && <a href={r.billUrl} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-bold">🧾 Xem bill chuyển khoản →</a>}
                </div>
                {r.status === 'pending' && (
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => setApproveModal(r)} className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-extrabold">✅ Duyệt &amp; Kích hoạt</button>
                    <button onClick={() => handleRejectRequest(r)} className="px-4 py-2 rounded-xl bg-red-50 text-red-600 text-xs font-extrabold">❌ Từ chối</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: SETTINGS */}
        {tab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-5 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="text-xs font-bold text-gray-500">Tên Group Facebook</label><input value={cfg.groupName || ''} onChange={e => setCfg(p => ({ ...p, groupName: e.target.value }))} className={inp} /></div>
              <div><label className="text-xs font-bold text-gray-500">Link Group Facebook</label><input value={cfg.groupUrl || ''} onChange={e => setCfg(p => ({ ...p, groupUrl: e.target.value }))} className={inp} /></div>
            </div>
            <div>
              <p className="font-black text-sm mb-2">💰 Bảng giá gói VIP Group (VNĐ)</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {VIP_FB_DURATIONS.map(d => (
                  <div key={d.key}>
                    <label className="text-xs text-gray-500">{d.label}</label>
                    <input type="number" value={cfg.pricing?.[d.key] ?? 0}
                      onChange={e => setCfg(p => ({ ...p, pricing: { ...p.pricing, [d.key]: Number(e.target.value) } }))} className={inp} />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="font-black text-sm mb-2">🏦 Thông tin chuyển khoản &amp; Zalo Admin</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input value={cfg.payment?.bank || ''} onChange={e => setCfg(p => ({ ...p, payment: { ...p.payment, bank: e.target.value } }))} placeholder="Ngân hàng" className={inp} />
                <input value={cfg.payment?.account || ''} onChange={e => setCfg(p => ({ ...p, payment: { ...p.payment, account: e.target.value } }))} placeholder="Số tài khoản" className={inp} />
                <input value={cfg.payment?.name || ''} onChange={e => setCfg(p => ({ ...p, payment: { ...p.payment, name: e.target.value } }))} placeholder="Tên chủ tài khoản" className={inp} />
                <input value={cfg.payment?.zaloAdmin || ''} onChange={e => setCfg(p => ({ ...p, payment: { ...p.payment, zaloAdmin: e.target.value } }))} placeholder="Link Zalo Admin (https://zalo.me/...)" className={inp} />
              </div>
            </div>
            <div className="space-y-3">
              <p className="font-black text-sm">💬 Mẫu tin nhắn nhắc Zalo (biến: {'{tenNick}'}, {'{ngayHetHan}'}, {'{sdtZalo}'})</p>
              <div>
                <label className="text-xs font-bold text-amber-700">🟡 Sắp hết hạn</label>
                <textarea value={cfg.messages?.yellow || ''} onChange={e => setCfg(p => ({ ...p, messages: { ...p.messages, yellow: e.target.value } }))} rows={4} className={inp} />
              </div>
              <div>
                <label className="text-xs font-bold text-red-700">🔴 Đã hết hạn</label>
                <textarea value={cfg.messages?.red || ''} onChange={e => setCfg(p => ({ ...p, messages: { ...p.messages, red: e.target.value } }))} rows={4} className={inp} />
              </div>
            </div>
            <button type="submit" className="bg-blue-600 text-white font-black text-sm px-6 py-2.5 rounded-xl">💾 Lưu cấu hình VIP Group</button>
          </form>
        )}

        {/* TAB 4: GROUP POSTING & MANAGEMENT TIPS */}
        {tab === 'tips' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <p className="text-xs text-gray-500">Kho mẹo đăng bài, tránh bị bóp reach, quy trình duyệt bài &amp; quản lý Group Facebook</p>
              <button onClick={() => setTipModal({ idx: null, data: { group: 'Mẹo đăng bài & Duyệt bài Group', title: '', subtitle: '', contentHtml: '' } })}
                className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-extrabold">+ Thêm mẹo mới</button>
            </div>

            {tips.map((t, idx) => (
              <div key={t.id || idx} className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">{t.group || 'Mẹo Group'}</span>
                    <h3 className="font-black text-base text-gray-900 mt-1">{t.title}</h3>
                    {t.subtitle && <p className="text-xs text-gray-500">{t.subtitle}</p>}
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0">
                    <button onClick={() => {
                      const plain = `${t.title}\n${(t.contentHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}`
                      navigator.clipboard.writeText(plain).then(() => flash('📋 Đã copy mẹo để dán lên Group!'))
                    }} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-green-50 text-green-700">📋 Copy</button>
                    <button onClick={() => setTipModal({ idx, data: t })} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700">Sửa</button>
                    <button onClick={() => handleDeleteTip(idx)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 text-red-600">Xoá</button>
                  </div>
                </div>
                <div className="prose-clean text-xs text-gray-700 pt-2 border-t border-gray-100" dangerouslySetInnerHTML={{ __html: t.contentHtml || '' }} />
              </div>
            ))}
          </div>
        )}

        {/* MODALS */}
        {memberModal && <MemberFormModal initial={memberModal.data} onSave={f => saveMember(f, memberModal.data?.id)} onClose={() => setMemberModal(null)} />}
        {renewModal && <DateActionModal title={`🔄 Gia hạn — ${renewModal.hoTen}`} defaultDur={renewModal.duration || '1thang'} onConfirm={(d, s, e) => handleRenew(renewModal, d, s, e)} onClose={() => setRenewModal(null)} />}
        {approveModal && <DateActionModal title={`✅ Duyệt VIP — ${approveModal.hoTen}`} defaultDur={approveModal.duration || '1thang'} onConfirm={(d, s, e) => handleApproveRequest(approveModal, d, s, e)} onClose={() => setApproveModal(null)} />}
        {remindModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setRemindModal(null)}>
            <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3" onClick={e => e.stopPropagation()}>
              <h3 className="font-black text-base">💬 Nhắc Zalo — {remindModal.member.hoTen}</h3>
              <textarea value={remindModal.text} onChange={e => setRemindModal(p => ({ ...p, text: e.target.value }))} rows={6} className={inp} />
              <div className="flex gap-2">
                <button onClick={() => navigator.clipboard.writeText(remindModal.text).then(() => flash('📋 Đã copy tin nhắn!'))}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 text-white font-bold text-xs">📋 Copy tin nhắn</button>
                {buildZalo(remindModal.member.zalo) && (
                  <a href={buildZalo(remindModal.member.zalo)} target="_blank" rel="noreferrer"
                    className="flex-1 text-center py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs">💬 Mở Zalo</a>
                )}
              </div>
            </div>
          </div>
        )}
        {tipModal && <TipFormModal initial={tipModal.data} onSave={obj => handleSaveTip(obj, tipModal.idx)} onClose={() => setTipModal(null)} />}
      </div>
    </AdminShell>
  )
}

function MemberFormModal({ initial, onSave, onClose }) {
  const today = new Date().toISOString().slice(0, 10)
  const [f, setF] = useState({
    hoTen: initial?.hoTen || '', zalo: initial?.zalo || '', sdt: initial?.sdt || '',
    linkFacebook: initial?.linkFacebook || '', email: initial?.email || '', ghiChu: initial?.ghiChu || '',
    duration: initial?.duration || '1thang', price: initial?.price ?? '',
    startDate: initial?.startedAt?.toDate ? initial.startedAt.toDate().toISOString().slice(0, 10) : today,
    customEnd: initial?.expiresAt?.toDate ? initial.expiresAt.toDate().toISOString().slice(0, 10) : '',
    fbVipInstalled: Boolean(initial?.fbVipInstalled),
  })
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={e => { e.preventDefault(); onSave(f) }} onClick={e => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 space-y-3">
        <h3 className="font-black text-base text-blue-800">{initial ? '✏️ Sửa thành viên VIP' : '➕ Thêm thành viên VIP thủ công'}</h3>
        <input value={f.hoTen} onChange={e => setF(p => ({ ...p, hoTen: e.target.value }))} required placeholder="Họ tên *" className={inp} />
        <div className="grid grid-cols-2 gap-2">
          <input value={f.zalo} onChange={e => setF(p => ({ ...p, zalo: e.target.value }))} required placeholder="Zalo / SĐT *" className={inp} />
          <input type="number" value={f.price} onChange={e => setF(p => ({ ...p, price: e.target.value }))} placeholder="Số tiền đã thu" className={inp} />
        </div>
        <input value={f.linkFacebook} onChange={e => setF(p => ({ ...p, linkFacebook: e.target.value }))} required placeholder="Link Facebook *" className={inp} />
        <div className="grid grid-cols-3 gap-2">
          <select value={f.duration} onChange={e => setF(p => ({ ...p, duration: e.target.value }))} className={inp}>
            {VIP_FB_DURATIONS.map(d => <option key={d.key} value={d.key}>{d.label}</option>)}
          </select>
          <input type="date" value={f.startDate} onChange={e => setF(p => ({ ...p, startDate: e.target.value }))} required className={inp} />
          <input type="date" value={f.customEnd} onChange={e => setF(p => ({ ...p, customEnd: e.target.value }))} className={inp} title="Ngày hết hạn (trống = tự tính)" />
        </div>
        <input value={f.ghiChu} onChange={e => setF(p => ({ ...p, ghiChu: e.target.value }))} placeholder="Ghi chú nội bộ" className={inp} />
        <label className="flex items-center gap-2 text-xs font-bold">
          <input type="checkbox" checked={f.fbVipInstalled} onChange={e => setF(p => ({ ...p, fbVipInstalled: e.target.checked }))} />
          📘 Đã cài quyền duyệt bài tự động trên Group Facebook
        </label>
        <div className="flex gap-2 pt-2">
          <button type="submit" className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-black text-sm">💾 Lưu</button>
          <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl bg-gray-100 font-bold text-sm">Huỷ</button>
        </div>
      </form>
    </div>
  )
}

function DateActionModal({ title, defaultDur, onConfirm, onClose }) {
  const [dur, setDur]     = useState(defaultDur)
  const [start, setStart] = useState(new Date().toISOString().slice(0, 10))
  const [end, setEnd]     = useState('')
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3" onClick={e => e.stopPropagation()}>
        <h3 className="font-black text-base">{title}</h3>
        <select value={dur} onChange={e => setDur(e.target.value)} className={inp}>
          {VIP_FB_DURATIONS.map(d => <option key={d.key} value={d.key}>{d.label}</option>)}
        </select>
        <div><label className="text-xs text-gray-500">Ngày bắt đầu</label><input type="date" value={start} onChange={e => setStart(e.target.value)} className={inp} /></div>
        <div><label className="text-xs text-gray-500">Ngày hết hạn tuỳ chỉnh (để trống = tự tính)</label><input type="date" value={end} onChange={e => setEnd(e.target.value)} className={inp} /></div>
        <div className="flex gap-2 pt-1">
          <button onClick={() => onConfirm(dur, start, end)} className="flex-1 py-2.5 rounded-xl bg-green-600 text-white font-black text-sm">✅ Xác nhận</button>
          <button onClick={onClose} className="px-4 py-2.5 rounded-xl bg-gray-100 font-bold text-sm">Huỷ</button>
        </div>
      </div>
    </div>
  )
}

function TipFormModal({ initial, onSave, onClose }) {
  const [f, setF] = useState({ ...initial })
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={e => { e.preventDefault(); onSave(f) }} onClick={e => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-3">
        <h3 className="font-black text-base">💡 Mẹo đăng bài &amp; quản lý Group FB</h3>
        <input value={f.group || ''} onChange={e => setF(p => ({ ...p, group: e.target.value }))} placeholder="Nhóm mẹo (VD: Mẹo đăng bài / Quy tắc duyệt bài)" className={inp} />
        <input value={f.title || ''} onChange={e => setF(p => ({ ...p, title: e.target.value }))} required placeholder="Tiêu đề mẹo *" className={inp} />
        <input value={f.subtitle || ''} onChange={e => setF(p => ({ ...p, subtitle: e.target.value }))} placeholder="Mô tả ngắn" className={inp} />
        <textarea value={f.contentHtml || ''} onChange={e => setF(p => ({ ...p, contentHtml: e.target.value }))} rows={7} required placeholder="Nội dung chi tiết (hỗ trợ HTML <ul><li>... hoặc văn bản thường)" className={inp} />
        <div className="flex gap-2">
          <button type="submit" className="flex-1 py-2.5 rounded-xl bg-green-600 text-white font-black text-sm">💾 Lưu mẹo</button>
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl bg-gray-100 font-bold text-sm">Huỷ</button>
        </div>
      </form>
    </div>
  )
}
