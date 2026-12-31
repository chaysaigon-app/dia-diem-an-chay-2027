// Bộ tải địa chỉ hành chính Việt Nam 2 CẤP (hiệu lực 01/07/2025 — Nghị quyết 202/2025/QH15)
// Cấp 1: 34 Tỉnh / Thành phố trực thuộc Trung ương (bỏ cấp Quận/Huyện)
// Cấp 2: Phường / Xã / Đặc khu
// 0đ Firestore — tải từ API hành chính 2 cấp công khai + cache bộ nhớ + dự phòng

import { PROVINCES, detectProvince, norm } from './constants'

const cache = {
  provinces: null,
  wards: new Map(), // provinceCode -> [{ code, name }]
}

// Danh sách 34 Tỉnh/Thành chuẩn (dùng làm nguồn gốc & fallback)
const DEFAULT_34_PROVINCES = PROVINCES.map((name, idx) => ({
  code: String(idx + 1).padStart(2, '0'),
  name,
  _src: 'local',
}))

// Dự phòng một số Phường/Xã/Đặc khu phổ biến nếu mất kết nối API ngoài
const FALLBACK_WARDS = {
  'TP. Hồ Chí Minh': [
    'Phường Sài Gòn', 'Phường Bến Thành', 'Phường Tân Định', 'Phường Cầu Ông Lãnh',
    'Phường Bàn Cờ', 'Phường Xuân Hòa', 'Phường Nhiêu Lộc', 'Phường Chợ Lớn',
    'Phường An Đông', 'Phường Chợ Quán', 'Phường Tân Hưng', 'Phường Phú Mỹ',
    'Phường Gia Định', 'Phường Bình Thạnh', 'Phường Phú Nhuận', 'Phường Tân Bình',
    'Phường Tân Sơn Nhất', 'Phường Gò Vấp', 'Phường Thủ Đức', 'Phường Thảo Điền',
    'Phường Thủ Dầu Một', 'Phường Dĩ An', 'Phường Thuận An', 'Phường Vũng Tàu',
    'Phường Bà Rịa', 'Đặc khu Côn Đảo',
  ],
  'Hà Nội': [
    'Phường Hoàn Kiếm', 'Phường Cửa Nam', 'Phường Ba Đình', 'Phường Ngọc Hà',
    'Phường Tây Hồ', 'Phường Đống Đa', 'Phường Hai Bà Trưng', 'Phường Cầu Giấy',
    'Phường Thanh Xuân', 'Phường Hoàng Mai', 'Phường Long Biên', 'Phường Hà Đông',
    'Phường Từ Liêm', 'Phường Sơn Tây', 'Xã Đông Anh', 'Xã Gia Lâm',
  ],
  'Đà Nẵng': [
    'Phường Hải Châu', 'Phường Hòa Cường', 'Phường Thanh Khê', 'Phường An Khê',
    'Phường An Hải', 'Phường Sơn Trà', 'Phường Ngũ Hành Sơn', 'Phường Hòa Khánh',
    'Phường Liên Chiểu', 'Phường Cẩm Lệ', 'Phường Hội An', 'Phường Tam Kỳ',
    'Xã Hòa Vang', 'Đặc khu Hoàng Sa',
  ],
  'Hải Phòng': [
    'Phường Hồng Bàng', 'Phường Ngô Quyền', 'Phường Lê Chân', 'Phường Hải An',
    'Phường Kiến An', 'Phường Đồ Sơn', 'Phường Thủy Nguyên', 'Phường Hải Dương',
    'Đặc khu Cát Hải', 'Đặc khu Bạch Long Vĩ',
  ],
  'Huế': [
    'Phường Phú Xuân', 'Phường Thuận Hóa', 'Phường Hương Thủy', 'Phường Hương Trà',
    'Phường Phong Điền', 'Xã Phú Lộc', 'Xã A Lưới',
  ],
  'Cần Thơ': [
    'Phường Ninh Kiều', 'Phường Cái Răng', 'Phường Bình Thủy', 'Phường Ô Môn',
    'Phường Thốt Nốt', 'Phường Sóc Trăng', 'Phường Vị Thanh',
  ],
}

async function fetchJsonWithTimeout(url, ms = 6000) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), ms)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

function cleanProvName(raw = '') {
  return String(raw).replace(/^(Thành phố|Tỉnh)\s+/i, '').trim()
}

export async function fetchProvinces() {
  if (cache.provinces) return cache.provinces

  // Nguồn 1: esgoo.net API 2 cấp mới (34 tỉnh/thành)
  try {
    const res = await fetchJsonWithTimeout('https://esgoo.net/api-tinhthanh-new/1/0.htm')
    if (res?.error === 0 && Array.isArray(res.data) && res.data.length >= 30 && res.data.length <= 40) {
      cache.provinces = res.data.map(p => ({
        code: String(p.id),
        name: p.full_name || p.name,
        canonical: detectProvince('', p.full_name || p.name),
        _src: 'esgoo-new',
      }))
      return cache.provinces
    }
  } catch {}

  // Nguồn 2: provinces.open-api.vn v2 (2 cấp mới)
  try {
    const arr = await fetchJsonWithTimeout('https://provinces.open-api.vn/api/v2/p/')
    if (Array.isArray(arr) && arr.length >= 30 && arr.length <= 40) {
      cache.provinces = arr.map(p => ({
        code: String(p.code),
        name: p.name,
        canonical: detectProvince('', p.name),
        _src: 'openapi-v2',
      }))
      return cache.provinces
    }
  } catch {}

  // Dự phòng: 34 Tỉnh/Thành chuẩn trong constants.js
  cache.provinces = DEFAULT_34_PROVINCES.map(p => ({ ...p, canonical: p.name }))
  return cache.provinces
}

export async function fetchWardsByProvince(provinceObj) {
  if (!provinceObj?.code) return []
  const key = `${provinceObj._src || 'local'}:${provinceObj.code}`
  if (cache.wards.has(key)) return cache.wards.get(key)

  // Nguồn 1: esgoo.net API 2 cấp mới (lấy thẳng Phường/Xã/Đặc khu theo Tỉnh)
  if (provinceObj._src === 'esgoo-new') {
    try {
      const res = await fetchJsonWithTimeout(`https://esgoo.net/api-tinhthanh-new/2/${provinceObj.code}.htm`)
      if (res?.error === 0 && Array.isArray(res.data) && res.data.length > 0) {
        const list = res.data.map(w => ({ code: String(w.id), name: w.full_name || w.name }))
        cache.wards.set(key, list)
        return list
      }
    } catch {}
  }

  // Nguồn 2: provinces.open-api.vn v2 (depth=2 trả về wards trực tiếp dưới province)
  if (provinceObj._src === 'openapi-v2') {
    try {
      const codeNum = parseInt(provinceObj.code, 10)
      const data = await fetchJsonWithTimeout(`https://provinces.open-api.vn/api/v2/p/${codeNum}?depth=2`)
      if (Array.isArray(data?.wards) && data.wards.length > 0) {
        const list = data.wards.map(w => ({ code: String(w.code), name: w.name }))
        cache.wards.set(key, list)
        return list
      }
    } catch {}
  }

  // Dự phòng local cho các thành phố lớn
  const canonical = provinceObj.canonical || detectProvince('', provinceObj.name)
  const fb = (FALLBACK_WARDS[canonical] || FALLBACK_WARDS[cleanProvName(provinceObj.name)] || [])
    .map((name, i) => ({ code: `fb_${i}`, name }))
  cache.wards.set(key, fb)
  return fb
}

export const EMPTY_ADDRESS = {
  province: '',
  provinceCode: '',
  district: '', // Không dùng ở hành chính 2 cấp (giữ trường trống để tương thích ngược)
  districtCode: '',
  ward: '',
  wardCode: '',
  street: '',
  fullAddress: '',
  canonicalProvince: '',
}

export function formatFullAddress(a) {
  if (!a) return ''
  // Hành chính 2 cấp: Số nhà/Đường, Phường/Xã/Đặc khu, Tỉnh/Thành phố
  return [a.street?.trim(), a.ward?.trim(), a.province?.trim()]
    .filter(Boolean)
    .join(', ')
}

export function enrichAddress(a) {
  const base = { ...EMPTY_ADDRESS, ...(a || {}), district: '', districtCode: '' }
  const fullAddress = formatFullAddress(base)
  const canonicalProvince = base.province ? detectProvince(fullAddress, base.province) : (base.canonicalProvince || '')
  return { ...base, fullAddress, canonicalProvince }
}

export function isAddressComplete(a) {
  return Boolean(a?.province && a?.ward && String(a?.street || '').trim().length >= 2)
}

export function validateAddressError(a) {
  if (!a?.province) return 'Vui lòng chọn Tỉnh / Thành phố (34 tỉnh thành) từ danh sách'
  if (!a?.ward)     return 'Vui lòng chọn Phường / Xã / Đặc khu từ danh sách'
  if (String(a?.street || '').trim().length < 2) return 'Vui lòng nhập Số nhà, Tên đường cụ thể'
  return ''
}

export function filterWardsByQuery(wards, q) {
  if (!q?.trim()) return wards
  const kw = norm(q)
  return wards.filter(w => norm(w.name).includes(kw))
}
