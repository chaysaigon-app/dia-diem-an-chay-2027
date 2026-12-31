'use client'
import { useEffect, useState } from 'react'
import {
  fetchProvinces, fetchWardsByProvince, filterWardsByQuery,
  EMPTY_ADDRESS, enrichAddress,
} from '@/lib/vn-address'

const selCls = 'w-full rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-sm font-medium text-zinc-900 focus:outline-none focus:border-pink-600 disabled:bg-zinc-50 disabled:text-zinc-400'
const inpCls = 'w-full rounded-xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-pink-600'

export default function AddressSelector({
  value,
  onChange,
  label = 'Địa chỉ hành chính 2 cấp (Tỉnh/Thành → Phường/Xã)',
  legacyAddress = '',
  streetPlaceholder = 'Số nhà, tên đường, toà nhà, hẻm...',
  required = true,
  showStreet = true,
  compact = false,
}) {
  const val = value || EMPTY_ADDRESS
  const [provinces, setProvinces] = useState([])
  const [wards, setWards]         = useState([])
  const [wardSearch, setWardQ]    = useState('')
  const [loadingP, setLoadingP]   = useState(true)
  const [loadingW, setLoadingW]   = useState(false)

  // 1. Tải danh sách 34 Tỉnh / Thành phố
  useEffect(() => {
    let alive = true
    setLoadingP(true)
    fetchProvinces().then(list => {
      if (!alive) return
      setProvinces(list)
      setLoadingP(false)
      if (val.province && !val.provinceCode) {
        const clean = s => s.toLowerCase().replace(/^(thành phố|tỉnh|tp\.)\s*/i, '').trim()
        const matched = list.find(p => p.name === val.province || p.canonical === val.province || clean(p.name) === clean(val.province))
        if (matched) {
          onChange(enrichAddress({ ...val, province: matched.name, provinceCode: matched.code, _src: matched._src }))
        }
      }
    })
    return () => { alive = false }
  }, [])

  // 2. Tải danh sách Phường / Xã / Đặc khu theo Tỉnh/Thành (hành chính 2 cấp)
  useEffect(() => {
    if (!val.provinceCode || provinces.length === 0) { setWards([]); return }
    const pObj = provinces.find(p => p.code === val.provinceCode)
    if (!pObj) return
    let alive = true
    setLoadingW(true)
    fetchWardsByProvince(pObj).then(list => {
      if (!alive) return
      setWards(list)
      setLoadingW(false)
      if (val.ward && !val.wardCode) {
        const matched = list.find(w => w.name === val.ward)
        if (matched) {
          onChange(enrichAddress({ ...val, ward: matched.name, wardCode: matched.code }))
        }
      }
    })
    return () => { alive = false }
  }, [val.provinceCode, provinces.length])

  function handleProvinceChange(e) {
    const code = e.target.value
    const p = provinces.find(x => x.code === code)
    setWards([]); setWardQ('')
    onChange(enrichAddress({
      ...val,
      province: p?.name || '',
      provinceCode: code,
      _src: p?._src || 'local',
      ward: '',
      wardCode: '',
    }))
  }

  function handleWardChange(e) {
    const code = e.target.value
    const w = wards.find(x => x.code === code)
    onChange(enrichAddress({
      ...val,
      ward: w?.name || '',
      wardCode: code,
    }))
  }

  function handleStreetChange(e) {
    onChange(enrichAddress({ ...val, street: e.target.value }))
  }

  const visibleWards = filterWardsByQuery(wards, wardSearch)
  const preview = showStreet
    ? enrichAddress(val).fullAddress
    : [val.ward, val.province].filter(Boolean).join(', ')

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5 bg-pink-50/40 border border-pink-100 rounded-2xl p-3.5'}>
      {label && (
        <label className="block text-xs font-extrabold text-pink-900 uppercase">
          📍 {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {legacyAddress && !val.provinceCode && (
        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
          Địa chỉ cũ: <strong>{legacyAddress}</strong> — hãy chọn lại theo hành chính 2 cấp mới bên dưới.
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {/* Cấp 1: 34 Tỉnh / Thành phố */}
        <div>
          <label className="block text-[11px] font-bold text-zinc-600 mb-1">1. Tỉnh / Thành phố {required && '*'}</label>
          <select value={val.provinceCode || ''} onChange={handleProvinceChange} required={required} disabled={loadingP} className={selCls}>
            <option value="">{loadingP ? '⏳ Đang tải 34 tỉnh thành...' : '-- Chọn Tỉnh / Thành phố --'}</option>
            {provinces.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
          </select>
        </div>

        {/* Cấp 2: Phường / Xã / Đặc khu */}
        <div>
          <label className="block text-[11px] font-bold text-zinc-600 mb-1">2. Phường / Xã / Đặc khu {required && '*'}</label>
          {wards.length > 0 || !val.provinceCode || loadingW ? (
            <div className="space-y-1.5">
              {wards.length > 25 && (
                <input
                  value={wardSearch}
                  onChange={e => setWardQ(e.target.value)}
                  placeholder="🔍 Gõ tên Phường / Xã để lọc nhanh..."
                  className="w-full rounded-lg border border-pink-200 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-pink-600"
                />
              )}
              <select value={val.wardCode || ''} onChange={handleWardChange} required={required} disabled={!val.provinceCode || loadingW} className={selCls}>
                <option value="">
                  {!val.provinceCode
                    ? '-- Chọn Tỉnh / Thành trước --'
                    : loadingW
                      ? '⏳ Đang tải Phường / Xã...'
                      : `-- Chọn Phường / Xã (${visibleWards.length}) --`}
                </option>
                {visibleWards.map(w => <option key={w.code} value={w.code}>{w.name}</option>)}
              </select>
            </div>
          ) : (
            <input
              value={val.ward || ''}
              onChange={e => onChange(enrichAddress({ ...val, ward: e.target.value, wardCode: 'manual' }))}
              required={required}
              placeholder="Nhập tên Phường / Xã / Đặc khu"
              className={inpCls}
            />
          )}
        </div>
      </div>

      {/* Số nhà, tên đường cụ thể (khi cần địa chỉ đầy đủ) */}
      {showStreet && (
        <div>
          <label className="block text-[11px] font-bold text-zinc-600 mb-1">3. Số nhà, Tên đường, Toà nhà {required && '*'}</label>
          <input value={val.street || ''} onChange={handleStreetChange} required={required} placeholder={streetPlaceholder} className={inpCls} />
        </div>
      )}

      {preview && (
        <div className="bg-white border border-emerald-200 rounded-xl px-3 py-2 text-xs text-zinc-700 flex items-start gap-1.5">
          <span className="text-emerald-600 flex-shrink-0">✅</span>
          <span>
            <strong className="text-emerald-800">{showStreet ? 'Địa chỉ chuẩn:' : 'Khu vực bán:'}</strong> {preview}
          </span>
        </div>
      )}
    </div>
  )
}
