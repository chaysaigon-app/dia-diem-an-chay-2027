'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { collection, getDocs, query, orderBy } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import AdminShell from '@/components/AdminShell'
import ImagePicker from '@/components/ImagePicker'
import AddressSelector from '@/components/AddressSelector'
import { EMPTY_ADDRESS, enrichAddress, isAddressComplete } from '@/lib/vn-address'
import {
  listShops, saveShopProfile, adminUpdateShop, deleteShop,
  listClaimRequests, resolveClaimRequest,
} from '@/lib/db'
import { PROVINCES, SHOP_TYPES, SHOP_TYPE_MAP, VEGAN_TYPES, MENU_CATS, fmtDate, detectProvince } from '@/lib/constants'

const EMPTY = {
  name: '', slug: '', type: 'restaurant', veganType: 'thuần chay', priceRange: 2,
  address: '', addressDetail: EMPTY_ADDRESS, province: '', phone: '', zalo: '', hours: '07:00 - 21:00',
  bio: '', facebook: '', website: '', lat: '', lng: '',
  expressDelivery: true, expressFee: '0', standardDelivery: false, standardFee: '0', pickupAvailable: true,
  bankName: '', bankAccount: '', bankOwner: '',
  logo: [], cover: [], spaceImages: [], menuPhotos: [], sampleMenu: [], verified: false, status: 'active',
}
const inp = 'w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-pink-600'

export default function AdminGianHangPage() {
  const [tab, setTab]           = useState('list') // list | form | claims | bulk
  const [items, setItems]       = useState([])
  const [claims, setClaims]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [province, setProvince] = useState('')
  const [editId, setEditId]     = useState(null)
  const [form, setForm]         = useState(EMPTY)
  const [saving, setSaving]     = useState(false)
  const [msg, setMsg]           = useState('')
  const [bulkJson, setBulkJson] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)

  async function load() {
    setLoading(true)
    const [res, cl] = await Promise.all([
      listShops({ province, search, status: 'all', pageSize: 100 }),
      listClaimRequests().catch(() => []),
    ])
    setItems(res.items); setClaims(cl); setLoading(false)
  }
  useEffect(() => { load() }, [province])

  function openEdit(s) {
    setEditId(s.id)
    setForm({
      name: s.name || '', slug: s.slug || '', type: s.type || 'restaurant', veganType: s.veganType || 'thuần chay',
      priceRange: s.priceRange || 2, address: s.address || '', addressDetail: s.addressDetail || EMPTY_ADDRESS, province: s.province || '',
      phone: s.phone || '', zalo: s.zalo || '', hours: s.hours || '', bio: s.bio || '',
      facebook: s.facebook || '', website: s.website || '', lat: s.lat || '', lng: s.lng || '',
      expressDelivery: s.expressDelivery !== false, expressFee: String(s.expressFee || 0),
      standardDelivery: Boolean(s.standardDelivery), standardFee: String(s.standardFee || 0),
      pickupAvailable: s.pickupAvailable !== false,
      bankName: s.bankName || '', bankAccount: s.bankAccount || '', bankOwner: s.bankOwner || '',
      logo: s.logo ? [s.logo] : [], cover: s.cover ? [s.cover] : [],
      spaceImages: s.spaceImages || [], menuPhotos: s.menuPhotos || [], sampleMenu: s.sampleMenu || [],
      verified: Boolean(s.verified), status: s.status || 'active',
    })
    setTab('form'); setMsg('')
  }

  async function handleSave(e) {
    e.preventDefault(); setSaving(true); setMsg('')
    try {
      const hasStructured = isAddressComplete(form.addressDetail)
      const cleanAddr = hasStructured ? enrichAddress(form.addressDetail) : null
      await saveShopProfile(editId, null, {
        ...form,
        address: cleanAddr ? cleanAddr.fullAddress : form.address,
        addressDetail: cleanAddr || form.addressDetail || null,
        province: cleanAddr ? (cleanAddr.canonicalProvince || cleanAddr.province) : form.province,
        logo: form.logo[0] || '',
        cover: form.cover[0] || '',
      }, true)
      setMsg(editId ? '✅ Đã cập nhật Nhà hàng / Shop' : '✅ Đã thêm Nhà hàng / Shop mới')
      setEditId(null); setForm(EMPTY); setTab('list'); load()
    } catch (ex) { setMsg('❌ ' + ex.message) }
    setSaving(false)
  }

  async function handleFullExport() {
    setMsg('⏳ Đang xuất toàn bộ dữ liệu Nhà hàng & Shop...')
    const snap = await getDocs(query(collection(db, 'shops'), orderBy('qualityScore', 'desc')))
    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `nha-hang-shop-chay-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setMsg(`✅ Đã xuất ${data.length} nhà hàng / gian hàng (đầy đủ menu, ảnh & cấu hình ship)`)
  }

  async function handleBulkImport() {
    setBulkBusy(true); setMsg('')
    try {
      const rows = JSON.parse(bulkJson)
      if (!Array.isArray(rows)) throw new Error('JSON phải là mảng [...]')
      let ok = 0, fail = 0
      for (const r of rows) {
        if (!r.name) { fail++; continue }
        await saveShopProfile(null, null, {
          ...r, province: r.province || detectProvince(r.address, r.city),
          logo: r.logo || r.images?.[0] || '', cover: r.cover || '',
        }, true)
        ok++
      }
      setMsg(`✅ Import xong: ${ok} thành công, ${fail} bỏ qua`)
      setBulkJson(''); setTab('list'); load()
    } catch (ex) { setMsg('❌ ' + ex.message) }
    setBulkBusy(false)
  }

  const pendingClaims = claims.filter(c => c.status === 'pending').length

  return (
    <AdminShell title={`🏪 Quản lý Nhà Hàng & Shop Chay (${items.length})`}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex gap-1.5 flex-wrap">
            {[
              ['list', '📋 Danh sách'],
              ['form', editId ? '✏️ Đang sửa' : '+ Thêm Nhà hàng / Shop'],
              ['claims', `🔑 Duyệt Claim${pendingClaims ? ` (${pendingClaims})` : ''}`],
              ['bulk', '📥 Import JSON'],
            ].map(([k, l]) => (
              <button key={k} onClick={() => { if (k === 'form' && tab !== 'form') { setEditId(null); setForm(EMPTY) } setTab(k) }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold ${tab === k ? 'bg-cta-gradient text-white' : 'bg-white border border-pink-100 text-zinc-700'}`}>
                {l}
              </button>
            ))}
          </div>
          <button onClick={handleFullExport} className="px-3.5 py-2 rounded-xl bg-pink-50 text-pink-800 border border-pink-200 text-xs font-extrabold">
            ⬇️ Export toàn bộ JSON
          </button>
        </div>

        {msg && <div className="bg-pink-50 border border-pink-200 text-pink-900 text-xs font-bold p-3 rounded-xl">{msg}</div>}

        {tab === 'list' && (
          <>
            <form onSubmit={e => { e.preventDefault(); load() }} className="bg-white rounded-2xl border border-pink-100 p-3.5 flex flex-wrap gap-2">
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Tìm tên quán, tên shop, địa chỉ..." className="flex-1 min-w-[200px] rounded-xl border border-pink-200 px-3 py-2 text-sm" />
              <select value={province} onChange={e => setProvince(e.target.value)} className="rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white">
                <option value="">Tất cả 34 tỉnh thành</option>
                <option value="Chưa phân loại">⚠️ Chưa phân loại</option>
                {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <button type="submit" className="bg-cta-gradient text-white text-xs font-bold px-4 py-2 rounded-xl">Tìm</button>
            </form>

            <div className="bg-white rounded-2xl border border-pink-100 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-pink-50 text-xs text-pink-900 border-b">
                  <tr>
                    <th className="text-left p-3">Nhà hàng / Gian hàng</th>
                    <th className="text-left p-3">Tỉnh thành</th>
                    <th className="text-left p-3">Giao hàng &amp; Menu</th>
                    <th className="text-right p-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-50">
                  {loading ? <tr><td colSpan={4} className="p-8 text-center text-zinc-400">⏳ Đang tải...</td></tr>
                  : items.map(s => (
                    <tr key={s.id} className="hover:bg-pink-50/30">
                      <td className="p-3">
                        <Link href={`/shop/${s.slug || s.id}`} target="_blank" className="font-bold text-zinc-900 hover:text-pink-700">
                          {s.name} {s.verified && <span className="text-pink-600 text-xs">✓</span>}
                        </Link>
                        <p className="text-xs text-zinc-400 line-clamp-1">{SHOP_TYPE_MAP[s.type]} · {s.address || 'Chưa có địa chỉ'}</p>
                      </td>
                      <td className="p-3 text-xs font-bold">{s.province || 'Chưa phân loại'}</td>
                      <td className="p-3 text-xs">
                        <div className="flex gap-1 flex-wrap mb-0.5">
                          {s.expressDelivery !== false && <span className="px-1.5 py-0.5 rounded bg-yellow-100 text-pink-950 font-bold text-[10px]">⚡ Hoả tốc</span>}
                          {s.standardDelivery && <span className="px-1.5 py-0.5 rounded bg-pink-50 text-pink-700 font-bold text-[10px]">🚚 Toàn quốc</span>}
                        </div>
                        <p className="text-zinc-400">{s.phone || '—'} · {(s.sampleMenu || []).length} món · {(s.menuPhotos || []).length} ảnh menu</p>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap space-x-1">
                        <button onClick={() => openEdit(s)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-pink-50 text-pink-700">Sửa</button>
                        <button onClick={() => adminUpdateShop(s.id, { verified: !s.verified }).then(load)}
                          className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800">{s.verified ? 'Gỡ ✓' : 'Cấp ✓'}</button>
                        <button onClick={() => adminUpdateShop(s.id, { status: s.status === 'active' ? 'hidden' : 'active' }).then(load)}
                          className="text-xs font-bold px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-600">{s.status === 'active' ? 'Ẩn' : 'Hiện'}</button>
                        <button onClick={() => confirm(`Xoá "${s.name}"?`) && deleteShop(s.id).then(load)}
                          className="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600">Xoá</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'form' && (
          <form onSubmit={handleSave} className="bg-white rounded-2xl border border-pink-100 p-5 space-y-4 max-w-3xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2"><label className="text-xs font-bold text-zinc-500">Tên Nhà hàng / Shop *</label><input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required className={inp} /></div>
              <div className="sm:col-span-2">
                <AddressSelector
                  value={form.addressDetail}
                  onChange={v => setForm(p => ({ ...p, addressDetail: v, address: v.fullAddress || p.address, province: v.canonicalProvince || p.province }))}
                  label="Địa chỉ Nhà hàng / Gian hàng (Chọn từ danh sách)"
                  legacyAddress={!form.addressDetail?.provinceCode ? form.address : ''}
                  required={!form.address}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-500">Mô hình</label>
                <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} className={inp}>
                  {SHOP_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div><label className="text-xs font-bold text-zinc-500">Điện thoại</label><input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} className={inp} /></div>
              <div><label className="text-xs font-bold text-zinc-500">Giờ mở cửa</label><input value={form.hours} onChange={e => setForm(p => ({ ...p, hours: e.target.value }))} className={inp} /></div>
              <div><label className="text-xs font-bold text-zinc-500">Loại chay</label>
                <select value={form.veganType} onChange={e => setForm(p => ({ ...p, veganType: e.target.value }))} className={inp}>
                  {VEGAN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div><label className="text-xs font-bold text-zinc-500">Zalo</label><input value={form.zalo} onChange={e => setForm(p => ({ ...p, zalo: e.target.value }))} className={inp} /></div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-bold bg-pink-50 p-3 rounded-xl">
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.expressDelivery} onChange={e => setForm(p => ({ ...p, expressDelivery: e.target.checked }))} /> ⚡ Hoả tốc</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.standardDelivery} onChange={e => setForm(p => ({ ...p, standardDelivery: e.target.checked }))} /> 🚚 Toàn quốc</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.pickupAvailable} onChange={e => setForm(p => ({ ...p, pickupAvailable: e.target.checked }))} /> 🏪 Tại quán</label>
              <label className="flex items-center gap-1.5 text-pink-700"><input type="checkbox" checked={form.verified} onChange={e => setForm(p => ({ ...p, verified: e.target.checked }))} /> ✓ Xác minh chính chủ</label>
            </div>

            <ImagePicker value={form.logo} onChange={v => setForm(p => ({ ...p, logo: v }))} max={1} folder="shops" label="Logo / Ảnh bìa chính" />
            <ImagePicker value={form.menuPhotos} onChange={v => setForm(p => ({ ...p, menuPhotos: v }))} max={6} folder="menus" label="Ảnh chụp thực đơn" />
            <ImagePicker value={form.spaceImages} onChange={v => setForm(p => ({ ...p, spaceImages: v }))} max={6} folder="spaces" label="Ảnh không gian quán" />

            <div className="border-t pt-3 space-y-2">
              <div className="flex justify-between items-center">
                <p className="font-bold text-sm">📋 Menu tham khảo ({form.sampleMenu.length})</p>
                <button type="button" onClick={() => setForm(p => ({ ...p, sampleMenu: [...p.sampleMenu, { name: '', price: 0, category: 'Món chính' }] }))} className="text-xs font-extrabold text-pink-700">+ Thêm món</button>
              </div>
              {form.sampleMenu.map((m, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input value={m.name} onChange={e => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) }))} placeholder="Tên món" className={inp + ' col-span-5'} />
                  <input value={m.price} onChange={e => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, price: e.target.value } : x) }))} placeholder="Giá" className={inp + ' col-span-3'} />
                  <select value={m.category} onChange={e => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, category: e.target.value } : x) }))} className={inp + ' col-span-3'}>
                    {MENU_CATS.map(c => <option key={c}>{c}</option>)}
                  </select>
                  <button type="button" onClick={() => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.filter((_, i) => i !== idx) }))} className="col-span-1 text-rose-500 font-bold">✕</button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-xl">{saving ? '⏳...' : '💾 Lưu'}</button>
              <button type="button" onClick={() => setTab('list')} className="bg-zinc-100 text-zinc-700 font-bold text-sm px-5 py-2.5 rounded-xl">Huỷ</button>
            </div>
          </form>
        )}

        {tab === 'claims' && (
          <div className="space-y-3">
            {claims.length === 0 ? <div className="bg-white rounded-2xl p-8 text-center text-zinc-400 text-sm">Chưa có yêu cầu nhận gian hàng.</div>
            : claims.map(c => (
              <div key={c.id} className="bg-white rounded-2xl border border-pink-100 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm">
                  <p className="font-black text-zinc-900">{c.shopName}</p>
                  <p className="text-xs text-zinc-600">Chủ quán: <strong>{c.ownerName}</strong> · SĐT: <strong>{c.ownerPhone}</strong> · {fmtDate(c.createdAt)}</p>
                  {c.proofImage && <a href={c.proofImage} target="_blank" rel="noreferrer" className="text-xs text-pink-700 underline">Xem ảnh chứng minh →</a>}
                </div>
                <div className="flex gap-2">
                  {c.status === 'pending' ? (
                    <>
                      <button onClick={() => resolveClaimRequest(c, true).then(load)} className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">✅ Duyệt</button>
                      <button onClick={() => resolveClaimRequest(c, false).then(load)} className="px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold">❌ Từ chối</button>
                    </>
                  ) : <span className="text-xs font-bold text-zinc-500">{c.status}</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'bulk' && (
          <div className="bg-white rounded-2xl border border-pink-100 p-5 space-y-3 max-w-3xl">
            <p className="font-black text-sm">📥 Import hàng loạt Nhà hàng / Shop chay từ JSON (KHÔNG cần lat/lng)</p>
            <textarea value={bulkJson} onChange={e => setBulkJson(e.target.value)} rows={10}
              placeholder='[{"name":"Veggie Saigon","address":"76 Thủ Khoa Huân, Sơn Trà","province":"Đà Nẵng","phone":"0901234567","expressDelivery":true}]'
              className="w-full rounded-xl border border-pink-200 p-3 font-mono text-xs" />
            <button onClick={handleBulkImport} disabled={bulkBusy || !bulkJson.trim()} className="bg-cta-gradient text-white font-black text-sm px-6 py-2.5 rounded-xl">
              {bulkBusy ? '⏳ Đang import...' : '🚀 Chạy Import'}
            </button>
          </div>
        )}
      </div>
    </AdminShell>
  )
}
