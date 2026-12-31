// 34 tỉnh thành Việt Nam (Nghị quyết 202/2025/QH15)
export const PROVINCES = [
  'TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Hải Phòng', 'Huế', 'Cần Thơ',
  'An Giang', 'Bắc Giang', 'Bạc Liêu', 'Cao Bằng', 'Đắk Lắk', 'Điện Biên',
  'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Tĩnh', 'Hưng Yên', 'Khánh Hòa',
  'Lai Châu', 'Lâm Đồng', 'Lạng Sơn', 'Lào Cai', 'Nghệ An', 'Ninh Bình',
  'Phú Thọ', 'Quảng Ngãi', 'Quảng Ninh', 'Quảng Trị', 'Sơn La', 'Tây Ninh',
  'Thái Nguyên', 'Thanh Hóa', 'Tuyên Quang', 'Vĩnh Long',
]

// Giới hạn sản phẩm miễn phí cho thành viên thường
export const FREE_PRODUCT_LIMIT = 10

export const PRODUCT_CATS = [
  { value: 'food',      label: '🍜 Món ăn & Thực phẩm chay' },
  { value: 'seasoning', label: '🧂 Gia vị & Nước chấm' },
  { value: 'dry',       label: '🫘 Đồ khô & Hạt dinh dưỡng' },
  { value: 'frozen',    label: '❄️ Đồ chay cấp đông' },
  { value: 'cake',      label: '🍰 Bánh kẹo chay' },
  { value: 'drink',     label: '🍵 Sữa hạt & Đồ uống' },
  { value: 'cosmetic',  label: '🌿 Mỹ phẩm thuần chay' },
  { value: 'other',     label: '📦 Khác' },
]
export const PRODUCT_CAT_MAP = Object.fromEntries(PRODUCT_CATS.map(c => [c.value, c.label]))

// 2 Hình thức giao nhận rõ ràng
export const SHIPPING_METHODS = [
  {
    value: 'pickup',
    icon:  '🏪',
    label: 'Nhận tại nhà hàng (Miễn phí)',
    short: 'Tại nhà hàng · 0đ',
    desc:  'Đặt trước, ghé nhận trực tiếp tại nhà hàng / gian hàng — miễn phí giao hàng',
  },
  {
    value: 'delivery',
    icon:  '🚚',
    label: 'Giao tận nơi (Báo giá trước)',
    short: 'Giao tận nơi',
    desc:  'Nhà hàng sẽ gọi điện & gửi báo giá phí giao hàng để bạn xác nhận trước khi giao',
  },
]
export const SHIPPING_MAP = Object.fromEntries(SHIPPING_METHODS.map(s => [s.value, s]))

// 2 Hình thức thanh toán (tự thoả thuận trực tiếp giữa người mua & nhà hàng)
export const PAYMENT_METHODS = [
  { value: 'cash',     icon: '💵', label: 'Tiền mặt' },
  { value: 'transfer', icon: '🏦', label: 'Chuyển khoản' },
]
export const PAYMENT_MAP = Object.fromEntries(PAYMENT_METHODS.map(p => [p.value, p]))

export const SHOP_TYPES = [
  { value: 'restaurant', label: '🍽️ Nhà hàng / Quán chay' },
  { value: 'shop',       label: '🏪 Shop / Siêu thị chay' },
  { value: 'homemade',   label: '👩‍🍳 Bếp chay nhà làm' },
]
export const SHOP_TYPE_MAP = Object.fromEntries(SHOP_TYPES.map(s => [s.value, s.label]))

export const VEGAN_TYPES = [
  { value: 'thuần chay',     label: '🌱 Thuần chay (100% Vegan)' },
  { value: 'có trứng sữa',   label: '🥚 Chay có trứng sữa' },
  { value: 'vegan-friendly', label: '✅ Có thực đơn chay' },
]

export const MENU_CATS = ['Món chính', 'Cơm & Bún', 'Súp & Canh', 'Món phụ', 'Tráng miệng', 'Đồ uống', 'Khác']

// Luồng trạng thái đơn hàng 2 chiều (Có bước Báo giá ship -> Khách xác nhận)
export const ORDER_STATUS = {
  pending:   { label: '⏳ Chờ nhà hàng xác nhận / báo giá', cls: 'bg-amber-100 text-amber-800' },
  quoted:    { label: '💬 Đã báo phí ship — Chờ khách duyệt', cls: 'bg-fuchsia-100 text-fuchsia-800' },
  preparing: { label: '👨‍🍳 Đang chuẩn bị hàng',               cls: 'bg-blue-100 text-blue-800' },
  shipping:  { label: '🚚 Đang giao / Sẵn sàng nhận',        cls: 'bg-purple-100 text-purple-800' },
  completed: { label: '🎉 Hoàn thành',                       cls: 'bg-emerald-100 text-emerald-800' },
  cancelled: { label: '❌ Đã huỷ',                           cls: 'bg-rose-100 text-rose-700' },
}

export const PLATFORM_DISCLAIMER = {
  title: '⚖️ Quy định hoạt động & Miễn trừ trách nhiệm',
  short: 'Website KHÔNG thu phí giao dịch của người mua và người bán. Việc thanh toán & giao nhận do hai bên tự thoả thuận trực tiếp. Thành viên / Nhà hàng tự chịu trách nhiệm hoàn toàn về hoạt động kinh doanh, chất lượng và nguồn gốc sản phẩm của mình.',
  points: [
    'Website đóng vai trò nền tảng kết nối miễn phí — KHÔNG thu hoa hồng, KHÔNG thu phí giao dịch của người mua và người bán, KHÔNG giữ tiền hộ.',
    'Mọi thành viên được đăng tối đa 10 sản phẩm miễn phí. Khi có nhu cầu đăng trên 10 sản phẩm, nhà bán hàng đăng ký gói VIP để duy trì hạ tầng hệ thống.',
    'Người mua và Nhà hàng tự thoả thuận phương thức thanh toán (Tiền mặt hoặc Chuyển khoản) và phí giao tận nơi (nhà hàng báo giá trước, khách đồng ý mới chuẩn bị và giao hàng).',
    'Thành viên / Nhà hàng tự chịu trách nhiệm hoàn toàn trước pháp luật và khách hàng về tính chính xác của thông tin, chất lượng sản phẩm, vệ sinh an toàn thực phẩm, nguồn gốc thuần chay và nghĩa vụ kinh doanh của mình.',
  ],
}

export const VIP_FB_DURATIONS = [
  { key: '1thang', label: '1 tháng', months: 1, save: '' },
  { key: '3thang', label: '3 tháng', months: 3, save: 'Tiết kiệm 13%' },
  { key: '6thang', label: '6 tháng', months: 6, save: 'Tiết kiệm 23%' },
  { key: '1nam',   label: '1 năm',   months: 12, save: 'Tiết kiệm 33%' },
]
export const VIP_FB_DURATION_LABEL = Object.fromEntries(VIP_FB_DURATIONS.map(d => [d.key, d.label]))
export const VIP_FB_MONTHS = Object.fromEntries(VIP_FB_DURATIONS.map(d => [d.key, d.months]))


export const DEFAULT_VIP_SELLER_CONFIG = {
  pricing: { '1thang': 99000, '3thang': 270000, '6thang': 500000, '1nam': 900000 },
  payment: { bank: '', account: '', name: '', zaloAdmin: '' },
  note:    'Gói VIP Member dành riêng cho Nhà hàng / Nhà bán hàng trên Website muốn đăng trên 10 sản phẩm (không liên quan VIP Group Facebook).',
}

export const DEFAULT_VIP_FB_CONFIG = {
  groupUrl:  'https://www.facebook.com/groups/anchaysaigon',
  groupName: 'Ăn Chay Sài Gòn',
  pricing:   { '1thang': 50000, '3thang': 130000, '6thang': 230000, '1nam': 400000 },
  payment:   { bank: '', account: '', name: '', zaloAdmin: '' },
  messages: {
    yellow: 'Xin chào {tenNick}! 🌿\nGói VIP của bạn sắp hết hạn vào ngày {ngayHetHan}.\nVui lòng gia hạn để tiếp tục sử dụng quyền lợi VIP nhé! 🙏',
    red:    'Xin chào {tenNick}! 🌿\nGói VIP của bạn đã hết hạn từ {ngayHetHan}.\nNếu muốn gia hạn lại vui lòng nhắn Admin qua Zalo nhé! 🙏',
  },
}

export const DEFAULT_GROUP_TIPS = [
  {
    id: 'tip-tu-khoa-bi-chan',
    group: 'Mẹo đăng bài & Duyệt bài Group',
    title: 'Tránh từ khoá nhạy cảm để bài không bị Facebook ẩn',
    subtitle: 'Cách viết caption bán hàng chay an toàn, giữ tương tác tự nhiên cao',
    contentHtml: '<ul><li>Không spam link rút gọn (bit.ly) trực tiếp trong bài viết — hãy đặt link sản phẩm ở bình luận đầu tiên.</li><li>Hạn chế viết hoa toàn bộ (ALL CAPS) và chỉ dùng tối đa 3 hashtag.</li><li>Ảnh thật món ăn/sản phẩm rõ nét, ít chữ trên ảnh (&lt;20% diện tích) sẽ được Facebook ưu tiên hiển thị.</li></ul>',
  },
  {
    id: 'tip-khung-gio-vang',
    group: 'Mẹo đăng bài & Duyệt bài Group',
    title: 'Khung giờ vàng đăng bài bán đồ chay trên Group',
    subtitle: 'Thời điểm khách hàng chốt đơn mạnh nhất trong ngày và tháng',
    contentHtml: '<ul><li><strong>Sáng:</strong> 07:00 – 08:30 (đặt đồ ăn sáng).</li><li><strong>Trưa:</strong> 10:30 – 12:00 (đặt cơm trưa văn phòng).</li><li><strong>Tối:</strong> 19:30 – 21:30 (đặt đồ khô, gia vị, thực phẩm cấp đông).</li><li><strong>Đỉnh điểm tháng:</strong> Trước Rằm (13–15 âm lịch) và Mùng 1 (29–1 âm lịch) đơn hàng tăng gấp 3 lần.</li></ul>',
  },
  {
    id: 'tip-mau-duyet-bai-qtv',
    group: 'Quản lý bài & Quy tắc Group',
    title: 'Checklist nhanh khi duyệt bài thành viên trên Group',
    subtitle: 'Giữ Group sạch sẽ, đúng sản phẩm chay, tránh bài rác',
    contentHtml: '<ol><li>Kiểm tra đúng 100% sản phẩm/món chay (không lẫn mặn/hải sản).</li><li>Bài bán hàng cần có giá bán, khu vực và ảnh thực tế.</li><li>Thành viên VIP đã cài duyệt tự động sẽ lên bài ngay — kiểm tra định kỳ hạn VIP tại tab Thành viên.</li></ol>',
  },
]

// ── Utility helpers ───────────────────────────────────────────────────────────
export function norm(str = '') {
  return String(str).toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

export function slugify(str = '') {
  return norm(str).replace(/\s+/g, '-').slice(0, 70) || 'shop'
}

export function fmtVnd(n) {
  const num = Number(n) || 0
  if (num <= 0) return 'Thoả thuận'
  return new Intl.NumberFormat('vi-VN').format(num) + 'đ'
}

export function fmtMoney(n) {
  const num = Number(n) || 0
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

export function isUserVip(profile) {
  if (!profile) return false
  if (profile.role === 'admin') return true
  if (!profile.isVip) return false
  if (!profile.vipExpiry) return true
  const d = profile.vipExpiry.toDate ? profile.vipExpiry.toDate() : new Date(profile.vipExpiry)
  return d.getTime() > Date.now()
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

export function buildMapsDir(shop) {
  if (!shop) return '#'
  if (shop.lat && shop.lng) {
    return `https://www.google.com/maps/dir/?api=1&destination=${shop.lat},${shop.lng}`
  }
  const q = [shop.name, shop.address, shop.province && shop.province !== 'Chưa phân loại' ? shop.province : '']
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
