'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { collection, getDocs, query, orderBy } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import AdminShell from '@/components/AdminShell'
import ImagePicker from '@/components/ImagePicker'
import {
  listRestaurants, createRestaurant, updateRestaurant, deleteRestaurant,
  listClaimRequests, resolveClaimRequest,
} from '@/lib/db'
import { PROVINCES, RESTAURANT_TYPES, MENU_CATS, fmtVnd, fmtDate, detectProvince } from '@/lib/constants'

const EMPTY = {
  name: '', address: '', province: '', phone: '', zalo: '', hours: '07:00 - 21:00',
  type: 'thuần chay', priceRange: 2, description: '', facebookPage: '', website: '',
  lat: '', lng: '', images: [], spaceImages: [], menuPhotos: [],
  sampleMenu: [], verified: false, status: 'active',
}
const inp = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-green-500'

export default function AdminQuanAnPage() {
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
      listRestaurants({ province, search, status: 'all', pageSize: 100 }),
      listClaimRequests().catch(() => []),
    ])
    setItems(res.items)
    setClaims(cl)
    setLoading(false)
  }

  useEffect(() => { load() }, [province])

  function openEdit(r) {
    setEditId(r.id)
    setForm({
      name: r.name || '', address: r.address || '', province: r.province || '',
      phone: r.phone || '', zalo: r.zalo || '', hours: r.hours || '',
      type: r.type || 'thuần chay', priceRange: r.priceRange || 2,
      description: r.description || '', facebookPage: r.facebookPage || '', website: r.website || '',
      lat: r.lat || '', lng: r.lng || '',
      images: r.images || (r.coverImage ? [r.coverImage] : []),
      spaceImages: r.spaceImages || [],
      menuPhotos: r.menuPhotos || [],
      sampleMenu: r.sampleMenu || [],
      verified: Boolean(r.verified),
      status: r.status || 'active',
    })
    setTab('form'); setMsg('')
  }

  async function handleSave(e) {
    e.preventDefault(); setSaving(true); setMsg('')
    try {
      const payload = {
        ...form,
        priceRange: parseInt(form.priceRange) || 2,
        lat: form.lat ? parseFloat(form.lat) : null,
        lng: form.lng ? parseFloat(form.lng) : null,
        sampleMenu: (form.sampleMenu || []).filter(m => m.name?.trim()).map(m => ({
          name: m.name.trim(), price: parseInt(String(m.price || 0).replace(/\D/g, '')) || 0,
          category: m.category || 'Món chính', description: m.description || '',
        })),
      }
      if (editId) {
        await updateRestaurant(editId, payload)
        setMsg('✅ Đã cập nhật quán chay')
      } else {
        await createRestaurant(payload)
        setMsg('✅ Đã thêm quán chay mới')
      }
      setEditId(null); setForm(EMPTY); setTab('list'); load()
    } catch (ex) { setMsg('❌ ' + ex.message) }
    setSaving(false)
  }

  async function handleFullExport() {
    setMsg('⏳ Đang xuất toàn bộ dữ liệu quán...')
    const snap = await getDocs(query(collection(db, 'restaurants'), orderBy('qualityScore', 'desc')))
    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `quan-chay-full-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setMsg(`✅ Đã xuất ${data.length} quán (đầy đủ ảnh, menuPhotos & sampleMenu)`)
  }

  async function handleBulkImport() {
    setBulkBusy(true); setMsg('')
    try {
      const rows = JSON.parse(bulkJson)
      if (!Array.isArray(rows)) throw new Error('JSON phải là mảng [...]')
      let ok = 0, fail = 0
      for (const r of rows) {
        if (!r.name || !r.address) { fail++; continue }
        await createRestaurant({
          ...r,
          province: r.province || detectProvince(r.address, r.city),
        })
        ok++
      }
      setMsg(`✅ Import xong: ${ok} thành công, ${fail} bỏ qua`)
      setBulkJson(''); setTab('list'); load()
    } catch (ex) { setMsg('❌ ' + ex.message) }
    setBulkBusy(false)
  }

  const pendingClaims = claims.filter(c => c.status === 'pending').length

  return (
    <AdminShell title={`🍽️ Quản lý Quán Chay (${items.length})`}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex gap-1.5 flex-wrap">
            {[
              ['list', '📋 Danh sách quán'],
              ['form', editId ? '✏️ Đang sửa quán' : '+ Thêm quán'],
              ['claims', `🔑 Duyệt Claim${pendingClaims ? ` (${pendingClaims})` : ''}`],
              ['bulk', '📥 Import JSON'],
            ].map(([k, l]) => (
              <button key={k} onClick={() => { if (k === 'form' && tab !== 'form') { setEditId(null); setForm(EMPTY) } setTab(k) }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold ${tab === k ? 'bg-green-600 text-white' : 'bg-white border border-gray-200 text-gray-700'}`}>
                {l}
              </button>
            ))}
          </div>
          <button onClick={handleFullExport} className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-extrabold">
            ⬇️ Export toàn bộ JSON
          </button>
        </div>

        {msg && <div className="bg-green-50 border border-green-200 text-green-800 text-xs font-bold p-3 rounded-xl">{msg}</div>}

        {/* TAB: LIST */}
        {tab === 'list' && (
          <>
            <form onSubmit={e => { e.preventDefault(); load() }} className="bg-white rounded-2xl border border-gray-200 p-3.5 flex flex-wrap gap-2">
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Tìm tên quán, địa chỉ..."
                className="flex-1 min-w-[200px] rounded-xl border border-gray-200 px-3 py-2 text-sm" />
              <select value={province} onChange={e => setProvince(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
                <option value="">Tất cả 34 tỉnh thành</option>
                <option value="Chưa phân loại">⚠️ Chưa phân loại</option>
                {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <button type="submit" className="bg-green-600 text-white text-xs font-bold px-4 py-2 rounded-xl">Tìm</button>
            </form>

            <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 border-b">
                  <tr>
                    <th className="text-left p-3">Quán chay</th>
                    <th className="text-left p-3">Tỉnh thành</th>
                    <th className="text-left p-3">SĐT / Menu</th>
                    <th className="text-left p-3">Trạng thái</th>
                    <th className="text-right p-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? <tr><td colSpan={5} className="p-8 text-center text-gray-400">⏳ Đang tải...</td></tr>
                  : items.map(r => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="p-3">
                        <Link href={`/quan-an/${r.slug || r.id}`} target="_blank" className="font-bold text-gray-900 hover:text-green-700">
                          {r.name} {r.verified && <span className="text-green-600 text-xs">✓</span>}
                        </Link>
                        <p className="text-xs text-gray-400 line-clamp-1">{r.address}</p>
                      </td>
                      <td className="p-3 text-xs font-semibold">{r.province || 'Chưa phân loại'}</td>
                      <td className="p-3 text-xs">
                        <p>{r.phone || '—'}</p>
                        <p className="text-gray-400">{(r.sampleMenu || []).length} món · {(r.menuPhotos || []).length} ảnh menu</p>
                      </td>
                      <td className="p-3">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${r.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                        <button onClick={() => openEdit(r)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700">Sửa</button>
                        <button onClick={() => updateRestaurant(r.id, { status: r.status === 'active' ? 'hidden' : 'active' }).then(load)}
                          className="text-xs font-bold px-2.5 py-1 rounded-lg bg-gray-100 text-gray-600">
                          {r.status === 'active' ? 'Ẩn' : 'Hiện'}
                        </button>
                        <button onClick={() => confirm(`Xoá "${r.name}"?`) && deleteRestaurant(r.id).then(load)}
                          className="text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 text-red-600">Xoá</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* TAB: ADD / EDIT FORM */}
        {tab === 'form' && (
          <form onSubmit={handleSave} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 max-w-3xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-gray-500">Tên quán *</label>
                <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required className={inp} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-gray-500">Địa chỉ *</label>
                <input value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} required className={inp} />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">Tỉnh thành *</label>
                <select value={form.province} onChange={e => setForm(p => ({ ...p, province: e.target.value }))} required className={inp}>
                  <option value="">-- Chọn tỉnh --</option>
                  {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">Loại hình</label>
                <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} className={inp}>
                  {RESTAURANT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div><label className="text-xs font-bold text-gray-500">Điện thoại</label><input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} className={inp} /></div>
              <div><label className="text-xs font-bold text-gray-500">Zalo</label><input value={form.zalo} onChange={e => setForm(p => ({ ...p, zalo: e.target.value }))} className={inp} /></div>
              <div><label className="text-xs font-bold text-gray-500">Giờ mở cửa</label><input value={form.hours} onChange={e => setForm(p => ({ ...p, hours: e.target.value }))} className={inp} /></div>
              <div><label className="text-xs font-bold text-gray-500">Facebook</label><input value={form.facebookPage} onChange={e => setForm(p => ({ ...p, facebookPage: e.target.value }))} className={inp} /></div>
              <div><label className="text-xs font-bold text-gray-500">Vĩ độ lat (tuỳ chọn, chỉ cho link chỉ đường)</label><input value={form.lat} onChange={e => setForm(p => ({ ...p, lat: e.target.value }))} className={inp} /></div>
              <div><label className="text-xs font-bold text-gray-500">Kinh độ lng (tuỳ chọn)</label><input value={form.lng} onChange={e => setForm(p => ({ ...p, lng: e.target.value }))} className={inp} /></div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-gray-500">Mô tả</label>
                <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={3} className={inp} />
              </div>
            </div>

            <ImagePicker value={form.images} onChange={v => setForm(p => ({ ...p, images: v }))} max={4} folder="restaurants" label="Ảnh bìa & món ăn" />
            <ImagePicker value={form.menuPhotos} onChange={v => setForm(p => ({ ...p, menuPhotos: v }))} max={6} folder="menus" label="Ảnh chụp tờ menu" />
            <ImagePicker value={form.spaceImages} onChange={v => setForm(p => ({ ...p, spaceImages: v }))} max={6} folder="spaces" label="Ảnh không gian quán" />

            {/* Sample Menu Editor */}
            <div className="border-t pt-3 space-y-2">
              <div className="flex justify-between items-center">
                <p className="font-bold text-sm">📋 Danh sách món tham khảo ({form.sampleMenu.length})</p>
                <button type="button" onClick={() => setForm(p => ({ ...p, sampleMenu: [...p.sampleMenu, { name: '', price: 0, category: 'Món chính' }] }))}
                  className="text-xs font-extrabold text-green-700">+ Thêm dòng món</button>
              </div>
              {form.sampleMenu.map((m, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input value={m.name} onChange={e => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) }))} placeholder="Tên món" className={inp + ' col-span-5'} />
                  <input value={m.price} onChange={e => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, price: e.target.value } : x) }))} placeholder="Giá" className={inp + ' col-span-3'} />
                  <select value={m.category} onChange={e => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.map((x, i) => i === idx ? { ...x, category: e.target.value } : x) }))} className={inp + ' col-span-3'}>
                    {MENU_CATS.map(c => <option key={c}>{c}</option>)}
                  </select>
                  <button type="button" onClick={() => setForm(p => ({ ...p, sampleMenu: p.sampleMenu.filter((_, i) => i !== idx) }))} className="col-span-1 text-red-500 font-bold">✕</button>
                </div>
              ))}
            </div>

            <label className="flex items-center gap-2 text-sm font-bold">
              <input type="checkbox" checked={form.verified} onChange={e => setForm(p => ({ ...p, verified: e.target.checked }))} />
              ✓ Đánh dấu quán đã xác minh
            </label>

            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="bg-green-600 text-white font-black text-sm px-6 py-2.5 rounded-xl">
                {saving ? '⏳ Đang lưu...' : '💾 Lưu quán chay'}
              </button>
              <button type="button" onClick={() => setTab('list')} className="bg-gray-100 text-gray-700 font-bold text-sm px-5 py-2.5 rounded-xl">Huỷ</button>
            </div>
          </form>
        )}

        {/* TAB: CLAIMS */}
        {tab === 'claims' && (
          <div className="space-y-3">
            {claims.length === 0 ? <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-sm">Chưa có yêu cầu nhận quán nào.</div>
            : claims.map(c => (
              <div key={c.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm">
                  <p className="font-black text-gray-900">{c.restaurantName}</p>
                  <p className="text-xs text-gray-600">Chủ quán: <strong>{c.ownerName}</strong> · SĐT: <strong>{c.ownerPhone}</strong> · {fmtDate(c.createdAt)}</p>
                  {c.proofImage && <a href={c.proofImage} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline">Xem ảnh chứng minh →</a>}
                </div>
                <div className="flex gap-2 items-center">
                  {c.status === 'pending' ? (
                    <>
                      <button onClick={() => resolveClaimRequest(c, true).then(load)} className="px-3.5 py-1.5 rounded-xl bg-green-600 text-white text-xs font-bold">✅ Duyệt</button>
                      <button onClick={() => resolveClaimRequest(c, false).then(load)} className="px-3.5 py-1.5 rounded-xl bg-red-50 text-red-600 text-xs font-bold">❌ Từ chối</button>
                    </>
                  ) : (
                    <span className="text-xs font-bold text-gray-500">{c.status}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB: BULK IMPORT */}
        {tab === 'bulk' && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 max-w-3xl">
            <p className="font-black text-sm">📥 Import hàng loạt Quán Chay từ JSON (KHÔNG cần lat/lng)</p>
            <textarea value={bulkJson} onChange={e => setBulkJson(e.target.value)} rows={10}
              placeholder='[{"name":"Quán Chay An Lạc","address":"12 Lê Lợi, Hải Châu, Đà Nẵng","province":"Đà Nẵng","phone":"0901234567","hours":"07:00-21:00","sampleMenu":[{"name":"Cơm chay","price":35000,"category":"Món chính"}]}]'
              className="w-full rounded-xl border border-gray-200 p-3 font-mono text-xs" />
            <button onClick={handleBulkImport} disabled={bulkBusy || !bulkJson.trim()} className="bg-green-600 text-white font-black text-sm px-6 py-2.5 rounded-xl">
              {bulkBusy ? '⏳ Đang import...' : '🚀 Chạy Import'}
            </button>
          </div>
        )}
      </div>
    </AdminShell>
  )
}
