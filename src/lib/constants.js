// 34 tỉnh thành Việt Nam (Nghị quyết 202/2025/QH15)
export const PROVINCES = [
  'TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Hải Phòng', 'Huế', 'Cần Thơ',
  'An Giang', 'Bắc Giang', 'Bạc Liêu', 'Cao Bằng', 'Đắk Lắk', 'Điện Biên',
  'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Tĩnh', 'Hưng Yên', 'Khánh Hòa',
  'Lai Châu', 'Lâm Đồng', 'Lạng Sơn', 'Lào Cai', 'Nghệ An', 'Ninh Bình',
  'Phú Thọ', 'Quảng Ngãi', 'Quảng Ninh', 'Quảng Trị', 'Sơn La', 'Tây Ninh',
  'Thái Nguyên', 'Thanh Hóa', 'Tuyên Quang', 'Vĩnh Long',
]

export const PRODUCT_CATS = [
  { value: 'food',      label: '🥗 Thực phẩm chay' },
  { value: 'seasoning', label: '🧂 Gia vị & Nước chấm' },
  { value: 'dry',       label: '🫘 Đồ khô & Hạt' },
  { value: 'cake',      label: '🍰 Bánh kẹo chay' },
  { value: 'drink',     label: '🍵 Đồ uống & Sữa hạt' },
  { value: 'cosmetic',  label: '🌿 Mỹ phẩm thuần chay' },
  { value: 'other',     label: '📦 Khác' },
]
export const PRODUCT_CAT_MAP = Object.fromEntries(PRODUCT_CATS.map(c => [c.value, c.label]))

export const RESTAURANT_TYPES = [
  { value: 'thuần chay',     label: '🌱 Thuần chay (Vegan)' },
  { value: 'có trứng sữa',   label: '🥚 Chay có trứng sữa' },
  { value: 'vegan-friendly', label: '✅ Có món chay' },
]

export const MENU_CATS = ['Món chính', 'Cơm & Bún', 'Súp & Canh', 'Món phụ', 'Tráng miệng', 'Đồ uống', 'Khác']

export const RECIPE_CATS = [
  { value: 'nuoc-cham-nuoc-dung', label: '🥣 Nước chấm & Nước dùng' },
  { value: 'goi-salad',           label: '🥗 Gỏi & Salad' },
  { value: 'mon-chien',           label: '🍳 Món chiên' },
  { value: 'mon-xao',             label: '🥬 Món xào' },
  { value: 'canh-soup',           label: '🍲 Canh & Súp' },
  { value: 'com-bun-chao',        label: '🍚 Cơm · Bún · Cháo' },
  { value: 'kho-hap',             label: '🍆 Món kho & Hấp' },
  { value: 'banh-man',            label: '🥟 Bánh mặn' },
  { value: 'an-vat-muoi',         label: '🍠 Ăn vặt & Muối chua' },
  { value: 'trang-mieng-do-uong', label: '🍮 Tráng miệng & Đồ uống' },
]
export const RECIPE_CAT_MAP = Object.fromEntries(RECIPE_CATS.map(c => [c.value, c.label]))

export const ARTICLE_CATS = [
  { value: 'suc-khoe-dinh-duong', label: '🥗 Sức khoẻ & Dinh dưỡng' },
  { value: 'kinh-nghiem-nau-chay', label: '🍳 Kinh nghiệm nấu chay' },
]
export const ARTICLE_CAT_MAP = Object.fromEntries(ARTICLE_CATS.map(c => [c.value, c.label]))

export const ORDER_STATUS = {
  pending:   { label: '⏳ Chờ xác nhận', cls: 'bg-amber-100 text-amber-800' },
  confirmed: { label: '✅ Đã xác nhận',  cls: 'bg-blue-100 text-blue-800' },
  shipping:  { label: '🚚 Đang giao',    cls: 'bg-purple-100 text-purple-800' },
  completed: { label: '🎉 Hoàn thành',   cls: 'bg-green-100 text-green-800' },
  cancelled: { label: '❌ Đã huỷ',       cls: 'bg-red-100 text-red-700' },
}

export const DELIVERY_MODES = [
  { value: 'both',     label: '🤝 Tại chỗ & Giao hàng' },
  { value: 'delivery', label: '🚚 Chỉ giao hàng' },
  { value: 'pickup',   label: '🚶 Nhận tại chỗ' },
]

export const VIP_FB_DURATIONS = [
  { key: '1thang', label: '1 tháng', months: 1, save: '' },
  { key: '3thang', label: '3 tháng', months: 3, save: 'Tiết kiệm 13%' },
  { key: '6thang', label: '6 tháng', months: 6, save: 'Tiết kiệm 23%' },
  { key: '1nam',   label: '1 năm',   months: 12, save: 'Tiết kiệm 33%' },
]
export const VIP_FB_DURATION_LABEL = Object.fromEntries(VIP_FB_DURATIONS.map(d => [d.key, d.label]))
export const VIP_FB_MONTHS = Object.fromEntries(VIP_FB_DURATIONS.map(d => [d.key, d.months]))

export const DEFAULT_VIP_FB_CONFIG = {
  groupUrl:  'https://www.facebook.com/groups/anchaysaigon',
  groupName: 'Ăn Chay Sài Gòn',
  pricing:   { '1thang': 50000, '3thang': 130000, '6thang': 230000, '1nam': 400000 },
  payment:   { bank: '', account: '', name: '', zaloAdmin: '' },
  messages: {
    yellow: 'Xin chào {tenNick}! 🌿\nGói VIP Group Facebook Ăn Chay Sài Gòn của bạn sắp hết hạn vào ngày {ngayHetHan}.\nVui lòng gia hạn để tiếp tục được duyệt bài tự động nhé! 🙏',
    red:    'Xin chào {tenNick}! 🌿\nGói VIP Group Facebook của bạn đã hết hạn từ {ngayHetHan}.\nTài khoản đã chuyển về duyệt thường. Nếu muốn tiếp tục sử dụng VIP, vui lòng nhắn Admin qua Zalo nhé! 🙏',
  },
}

export const DEFAULT_GROUP_TIPS = [
  {
    id: 'tip-tu-khoa-bi-chan',
    group: 'Mẹo đăng bài & Duyệt bài Group',
    title: 'Tránh từ khoá nhạy cảm để bài không bị Facebook ẩn',
    subtitle: 'Cách viết caption bán hàng chay an toàn, giữ tương tác tự nhiên cao',
    contentHtml: '<ul><li>Không spam link rút gọn (bit.ly) trực tiếp trong bài viết — hãy đặt link ở bình luận đầu tiên.</li><li>Hạn chế chữ in hoa toàn bộ (ALL CAPS) và quá 3 hashtag.</li><li>Ảnh thật món ăn rõ nét, ít chữ trên ảnh (&lt;20% diện tích) sẽ được Facebook ưu tiên hiển thị.</li></ul>',
    tags: ['reach', 'facebook group', 'duyệt bài'],
  },
  {
    id: 'tip-khung-gio-vang',
    group: 'Mẹo đăng bài & Duyệt bài Group',
    title: 'Khung giờ vàng đăng bài trên Group Ăn Chay',
    subtitle: 'Thời điểm thành viên hoạt động mạnh nhất trong ngày và tháng',
    contentHtml: '<ul><li><strong>Sáng:</strong> 07:00 – 08:30 (tìm đồ ăn sáng, công thức nhanh).</li><li><strong>Trưa:</strong> 11:00 – 12:30 (tìm quán ăn chay gần chỗ làm).</li><li><strong>Tối:</strong> 19:30 – 21:30 (lên thực đơn ngày mai, đặt đồ chay online).</li><li><strong>Đỉnh điểm tháng:</strong> Trước Rằm (13–15 âm lịch) và Mùng 1 (29–1 âm lịch) lượng tìm kiếm tăng gấp 3 lần.</li></ul>',
    tags: ['giờ vàng', 'rằm', 'mùng 1'],
  },
  {
    id: 'tip-mau-duyet-bai-qtv',
    group: 'Quản lý bài & Quy tắc Group',
    title: 'Checklist nhanh khi duyệt bài thành viên trên Group',
    subtitle: 'Giữ Group sạch sẽ, chuẩn thuần chay, tránh bài rác và lừa đảo',
    contentHtml: '<ol><li>Kiểm tra món ăn / sản phẩm có đúng đồ chay không (không lẫn mặn/hải sản).</li><li>Bài bán hàng cần có giá rõ ràng, khu vực bán và ảnh thật.</li><li>Thành viên VIP đã cài quyền duyệt tự động sẽ hiển thị thẳng — định kỳ đối chiếu ngày hết hạn tại tab Thành viên VIP.</li></ol>',
    tags: ['quản lý group', 'duyệt bài', 'vip'],
  },
]

// ── Utility helpers ───────────────────────────────────────────────────────────
export function norm(str = '') {
  return String(str).toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

export function slugify(str = '') {
  return norm(str).replace(/\s+/g, '-').slice(0, 70) || 'item'
}

export function fmtVnd(n) {
  const num = Number(n) || 0
  if (num <= 0) return 'Thoả thuận'
  return new Intl.NumberFormat('vi-VN').format(num) + 'đ'
}

export function fmtDate(ts) {
  if (!ts) return '—'
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('vi-VN')
}

export function daysLeft(ts) {
  if (!ts) return null
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  if (isNaN(d.getTime())) return null
  return Math.ceil((d.getTime() - Date.now()) / 86400000)
}

export function addMonths(date, months) {
  const d = new Date(date)
  d.setMonth(d.getMonth() + months)
  return d
}

export function buildZalo(phone) {
  if (!phone) return null
  const digits = String(phone).replace(/\D/g, '')
  return digits.length >= 9 ? `https://zalo.me/${digits}` : null
}

export function buildTel(phone) {
  if (!phone) return null
  const digits = String(phone).replace(/\D/g, '')
  return digits.length >= 8 ? `tel:${digits}` : null
}

export function buildMapsDir(r) {
  if (!r) return '#'
  if (r.lat && r.lng) {
    return `https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}`
  }
  const q = [r.name, r.address, r.province && r.province !== 'Chưa phân loại' ? r.province : '']
    .filter(Boolean).join(', ')
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`
}

export function isOpenNow(hours) {
  if (!hours) return null
  try {
    const cur = new Date().getHours() * 60 + new Date().getMinutes()
    const m = String(hours).match(/(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/)
    if (!m) return null
    return cur >= parseInt(m[1]) * 60 + parseInt(m[2]) && cur <= parseInt(m[3]) * 60 + parseInt(m[4])
  } catch { return null }
}

const PROVINCE_DETECT_MAP = [
  ['TP. Hồ Chí Minh', ['ho chi minh','hcm','sai gon','saigon','binh duong','vung tau','ba ria','thu duc']],
  ['Hà Nội',          ['ha noi','hanoi']],
  ['Đà Nẵng',         ['da nang','danang','quang nam','hoi an']],
  ['Hải Phòng',       ['hai phong','hai duong']],
  ['Huế',             ['hue']],
  ['Cần Thơ',         ['can tho','soc trang','hau giang']],
  ['Khánh Hòa',       ['khanh hoa','nha trang','ninh thuan']],
  ['Lâm Đồng',        ['lam dong','da lat','dalat','binh thuan','phan thiet','dak nong']],
  ['Đồng Nai',        ['dong nai','bien hoa','binh phuoc']],
  ['Tây Ninh',        ['tay ninh','long an']],
  ['Vĩnh Long',       ['vinh long','ben tre','tra vinh']],
  ['Đồng Tháp',       ['dong thap','tien giang','my tho']],
  ['An Giang',        ['an giang','kien giang','phu quoc','rach gia']],
  ['Bạc Liêu',        ['bac lieu','ca mau']],
  ['Gia Lai',         ['gia lai','binh dinh','quy nhon']],
  ['Đắk Lắk',         ['dak lak','buon ma thuot','phu yen']],
  ['Quảng Ngãi',      ['quang ngai','kon tum']],
  ['Quảng Trị',       ['quang tri','quang binh']],
  ['Ninh Bình',       ['ninh binh','ha nam','nam dinh','thai binh']],
  ['Bắc Giang',       ['bac giang','bac ninh']],
  ['Phú Thọ',         ['phu tho','vinh phuc','hoa binh']],
  ['Thái Nguyên',     ['thai nguyen','bac kan']],
  ['Tuyên Quang',     ['tuyen quang','ha giang']],
  ['Lào Cai',         ['lao cai','yen bai','sapa']],
]

export function detectProvince(address = '', city = '') {
  const hay = norm(`${city} ${address}`)
  for (const p of PROVINCES) {
    if (hay.includes(norm(p))) return p
  }
  for (const [prov, aliases] of PROVINCE_DETECT_MAP) {
    if (aliases.some(a => hay.includes(a))) return prov
  }
  return 'Chưa phân loại'
}
