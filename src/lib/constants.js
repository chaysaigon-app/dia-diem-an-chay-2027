// 34 tỉnh thành Việt Nam (Nghị quyết 202/2025/QH15)
export const PROVINCES = [
  'TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Hải Phòng', 'Huế', 'Cần Thơ',
  'An Giang', 'Bắc Giang', 'Bạc Liêu', 'Cao Bằng', 'Đắk Lắk', 'Điện Biên',
  'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Tĩnh', 'Hưng Yên', 'Khánh Hòa',
  'Lai Châu', 'Lâm Đồng', 'Lạng Sơn', 'Lào Cai', 'Nghệ An', 'Ninh Bình',
  'Phú Thọ', 'Quảng Ngãi', 'Quảng Ninh', 'Quảng Trị', 'Sơn La', 'Tây Ninh',
  'Thái Nguyên', 'Thanh Hóa', 'Tuyên Quang', 'Vĩnh Long',
]

// Phân vùng 3 miền cho bộ lọc Khu vực -> Tỉnh/Thành
export const REGIONS = [
  {
    value: 'mien-nam',
    label: '🌴 Miền Nam',
    provinces: ['TP. Hồ Chí Minh', 'Cần Thơ', 'Đồng Nai', 'Tây Ninh', 'Vĩnh Long', 'Đồng Tháp', 'An Giang', 'Bạc Liêu'],
  },
  {
    value: 'mien-trung',
    label: '🏖️ Miền Trung & Tây Nguyên',
    provinces: ['Đà Nẵng', 'Huế', 'Thanh Hóa', 'Nghệ An', 'Hà Tĩnh', 'Quảng Trị', 'Quảng Ngãi', 'Gia Lai', 'Đắk Lắk', 'Khánh Hòa', 'Lâm Đồng'],
  },
  {
    value: 'mien-bac',
    label: '🏔️ Miền Bắc',
    provinces: ['Hà Nội', 'Hải Phòng', 'Quảng Ninh', 'Bắc Giang', 'Phú Thọ', 'Hưng Yên', 'Ninh Bình', 'Thái Nguyên', 'Tuyên Quang', 'Lào Cai', 'Lạng Sơn', 'Cao Bằng', 'Sơn La', 'Điện Biên', 'Lai Châu'],
  },
]

export function getRegionByProvince(province = '') {
  const found = REGIONS.find(r => r.provinces.includes(province))
  return found ? found.value : ''
}

export const FREE_PRODUCT_LIMIT = 10

export const MIN_PRODUCT_PRICE = 1000

export const CANCEL_REASONS_BUYER = [
  'Phí giao hàng cao hơn dự kiến',
  'Đổi ý / muốn đặt món khác',
  'Nhập nhầm địa chỉ hoặc số lượng',
  'Chờ nhà hàng phản hồi quá lâu',
  'Không liên hệ được với nhà hàng',
]

export const CANCEL_REASONS_SELLER = [
  'Hết hàng / tạm ngưng món hôm nay',
  'Không gọi được cho khách hàng để xác nhận',
  'Khu vực giao hàng quá xa',
  'Khách hàng yêu cầu huỷ qua điện thoại/Zalo',
  'Khách không nhận hàng khi giao tới',
]

export function friendlyAuthError(err) {
  const code = err?.code || ''
  if (code.includes('email-already-in-use')) return 'Email này đã được đăng ký. Bạn hãy bấm Đăng nhập nhé.'
  if (code.includes('invalid-email'))        return 'Địa chỉ email không đúng định dạng.'
  if (code.includes('weak-password'))        return 'Mật khẩu quá yếu — cần tối thiểu 6 ký tự.'
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'Email hoặc mật khẩu chưa đúng. Hãy kiểm tra lại hoặc bấm Quên mật khẩu.'
  }
  if (code.includes('too-many-requests'))    return 'Bạn thử quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.'
  if (code.includes('popup-closed-by-user')) return 'Bạn đã đóng cửa sổ đăng nhập Google.'
  if (code.includes('unauthorized-domain'))  return 'Tên miền chưa được bật trong Firebase Auth → Authorized domains.'
  return err?.message || 'Có lỗi xảy ra, vui lòng thử lại.'
}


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

// Chủ đề hợp lệ của chuyên mục Ăn Chay Sống Khoẻ
export const WELLNESS_TOPICS = [
  { value: 'dinh-duong',  label: '🥗 Dinh dưỡng thực vật' },
  { value: 'suc-khoe',    label: '💚 Sức khoẻ & Phòng bệnh' },
  { value: 'loi-song',    label: '🌿 Lối sống chay lành mạnh' },
  { value: 'kinh-nghiem', label: '✨ Kinh nghiệm ăn chay' },
]
export const WELLNESS_TOPIC_MAP = Object.fromEntries(WELLNESS_TOPICS.map(t => [t.value, t.label]))

export const WELLNESS_RULES = {
  title: '📌 Quy định đăng bài chuyên mục Ăn Chay Sống Khoẻ',
  allowed: 'Chỉ đăng bài chia sẻ kiến thức dinh dưỡng thực vật, chăm sóc sức khoẻ, lối sống xanh và kinh nghiệm ăn chay hữu ích cho cộng đồng.',
  forbidden: [
    'KHÔNG dùng mục này để đăng bài quảng cáo bán hàng, rao vặt, khuyến mãi, chèn bảng giá hay câu kéo mua sản phẩm.',
    'KHÔNG đăng nội dung không liên quan đến ăn chay & sức khoẻ, tin đồn sai sự thật, hoặc công kích cá nhân/nhà hàng khác.',
    'Admin có quyền gỡ bài và HẠN CHẾ hoặc KHOÁ TÀI KHOẢN vĩnh viễn nếu vi phạm quy định đăng bài hoặc bị người dùng báo cáo gian lận, gian dối trong bán hàng và đăng bài.',
  ],
}

export const REPORT_REASONS = [
  'Quảng cáo bán hàng trá hình / Sai chuyên mục',
  'Nội dung không liên quan đến ăn chay sống khoẻ',
  'Gian lận, gian dối trong bán hàng / Giao hàng không đúng mô tả',
  'Thông tin sai sự thật / Sản phẩm không phải đồ chay',
  'Spam hoặc ngôn từ không phù hợp',
]

// 2 Hình thức giao nhận (chỉ hiển thị khi đặt hàng)
export const SHIPPING_METHODS = [
  {
    value: 'pickup',
    icon:  '🏪',
    label: 'Nhận tại nhà hàng (Miễn phí)',
    short: 'Tại nhà hàng · 0đ',
    desc:  'Đặt trước, ghé nhận trực tiếp tại nhà hàng — miễn phí giao hàng',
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

export const ORDER_STATUS = {
  pending:   { label: '⏳ Chờ nhà hàng xác nhận / báo giá', cls: 'bg-amber-100 text-amber-800' },
  quoted:    { label: '💬 Đã báo phí ship — Chờ khách duyệt', cls: 'bg-pink-100 text-rose-800' },
  preparing: { label: '👨‍🍳 Đang chuẩn bị hàng',               cls: 'bg-blue-100 text-blue-800' },
  shipping:  { label: '🚚 Đang giao / Sẵn sàng nhận',        cls: 'bg-pink-100 text-pink-800' },
  completed: { label: '🎉 Hoàn thành',                       cls: 'bg-emerald-100 text-emerald-800' },
  cancelled: { label: '❌ Đã huỷ',                           cls: 'bg-rose-100 text-rose-700' },
}

export const PLATFORM_DISCLAIMER = {
  title: '⚖️ Quy định hoạt động & Miễn trừ trách nhiệm',
  short: 'Website KHÔNG thu phí người mua và người bán. Việc thanh toán & giao nhận do hai bên tự thoả thuận. Thành viên / Nhà hàng tự chịu trách nhiệm về việc kinh doanh của mình; Admin có quyền hạn chế hoặc khoá tài khoản nếu vi phạm quy định hay bị báo cáo gian lận, gian dối.',
  points: [
    'Website là nền tảng kết nối miễn phí — KHÔNG thu hoa hồng, KHÔNG thu phí giao dịch của người mua và người bán, KHÔNG giữ tiền hộ.',
    'Người mua và Nhà hàng tự thoả thuận thanh toán (Tiền mặt / Chuyển khoản) và phí giao tận nơi (nhà hàng báo giá trước, khách đồng ý mới chuẩn bị và giao hàng).',
    'Thành viên / Nhà hàng tự chịu trách nhiệm hoàn toàn trước pháp luật và khách hàng về chất lượng, vệ sinh an toàn thực phẩm, nguồn gốc thuần chay và hoạt động kinh doanh của mình.',
    'Mục Ăn Chay Sống Khoẻ chỉ dành cho chia sẻ sức khoẻ, dinh dưỡng và lối sống chay — nghiêm cấm đăng quảng cáo bán hàng hoặc nội dung không liên quan.',
    'Admin có toàn quyền ẩn/xoá nội dung, HẠN CHẾ hoặc KHOÁ TÀI KHOẢN khi phát hiện vi phạm quy định hoặc nhận báo cáo gian lận, gian dối trong bán hàng và đăng bài.',
  ],
}

export const VIP_FB_DURATIONS = [
  { key: '1thang', label: '1 tháng', months: 1,  save: '' },
  { key: '3thang', label: '3 tháng', months: 3,  save: '' },
  { key: '6thang', label: '6 tháng', months: 6,  save: 'Tiết kiệm 33%' },
  { key: '1nam',   label: '1 năm',   months: 12, save: 'Tiết kiệm 50%' },
]
export const VIP_FB_DURATION_LABEL = Object.fromEntries(VIP_FB_DURATIONS.map(d => [d.key, d.label]))
export const VIP_FB_MONTHS = Object.fromEntries(VIP_FB_DURATIONS.map(d => [d.key, d.months]))


// Thông tin liên hệ Admin mặc định (Zalo chính thức)

// Email Quản trị viên gốc (tự động nhận diện quyền Admin)
export const ADMIN_EMAILS = ['chaysaigon@gmail.com']

export function isAdminAccount(user, profile) {
  if (profile?.role === 'admin') return true
  const email = String(user?.email || profile?.email || '').trim().toLowerCase()
  return Boolean(email && ADMIN_EMAILS.includes(email))
}

export const ADMIN_CONTACT = {
  phone:        '0909108890',
  phoneDisplay: '0909 108 890',
  zaloUrl:      'https://zalo.me/0909108890',
}

export const DEFAULT_VIP_SELLER_CONFIG = {
  pricing: { '1thang': 99000, '3thang': 270000, '6thang': 500000, '1nam': 900000 },
  payment: { bank: 'MB Bank', account: '0909108890', name: 'NGUYEN THANH PHU', zaloAdmin: 'https://zalo.me/0909108890', phoneAdmin: '0909108890' },
  note:    'Gói VIP Member dành riêng cho Nhà hàng / Nhà bán hàng trên Website muốn đăng trên 10 sản phẩm.',
}

export const DEFAULT_VIP_FB_CONFIG = {
  groupUrl:  'https://www.facebook.com/groups/anchaysaigon',
  groupName: 'Ăn Chay Sài Gòn',
  pricing:   { '1thang': 100000, '3thang': 300000, '6thang': 400000, '1nam': 600000 },
  payment:   {
    bank:      'MB Bank',
    account:   '0909108890',
    name:      'NGUYEN THANH PHU',
    zaloAdmin: 'https://zalo.me/0909108890',
  },
  messages: {
    yellow: 'Xin chào {tenNick}! 🌿\nGói VIP Group Facebook của bạn sắp hết hạn vào ngày {ngayHetHan}.\nVui lòng gia hạn để tiếp tục được duyệt bài tự động nhé! 🙏',
    red:    'Xin chào {tenNick}! 🌿\nGói VIP Group Facebook của bạn đã hết hạn từ {ngayHetHan}.\nNếu muốn gia hạn lại vui lòng nhắn Admin qua Zalo nhé! 🙏',
  },
}

export const DEFAULT_GROUP_TIPS = [
  {
    id: 'tip-tu-khoa-bi-chan',
    group: 'Mẹo đăng bài & Duyệt bài Group',
    title: 'Tránh từ khoá nhạy cảm để bài không bị Facebook ẩn',
    subtitle: 'Cách viết caption bán hàng chay an toàn, giữ tương tác tự nhiên cao',
    contentHtml: '<ul><li>Không spam link rút gọn (bit.ly) trực tiếp trong bài viết — hãy đặt link ở bình luận đầu tiên.</li><li>Hạn chế viết hoa toàn bộ (ALL CAPS) và chỉ dùng tối đa 3 hashtag.</li><li>Ảnh thật món ăn/sản phẩm rõ nét, ít chữ trên ảnh (&lt;20% diện tích).</li></ul>',
  },
  {
    id: 'tip-khung-gio-vang',
    group: 'Mẹo đăng bài & Duyệt bài Group',
    title: 'Khung giờ vàng đăng bài bán đồ chay trên Group',
    subtitle: 'Thời điểm khách hàng chốt đơn mạnh nhất trong ngày và tháng',
    contentHtml: '<ul><li><strong>Sáng:</strong> 07:00 – 08:30 · <strong>Trưa:</strong> 10:30 – 12:00 · <strong>Tối:</strong> 19:30 – 21:30.</li><li><strong>Đỉnh điểm tháng:</strong> Trước Rằm (13–15 âm lịch) và Mùng 1 (29–1 âm lịch).</li></ul>',
  },
  {
    id: 'tip-mau-duyet-bai-qtv',
    group: 'Quản lý bài & Quy tắc Group',
    title: 'Checklist nhanh khi duyệt bài thành viên trên Group',
    subtitle: 'Giữ Group sạch sẽ, đúng sản phẩm chay, tránh bài rác',
    contentHtml: '<ol><li>Kiểm tra đúng 100% sản phẩm/món chay.</li><li>Bài bán hàng cần có giá bán, khu vực và ảnh thực tế.</li><li>Thành viên VIP duyệt tự động — kiểm tra định kỳ hạn VIP tại tab Thành viên.</li></ol>',
  },
]

// ── Helpers ───────────────────────────────────────────────────────────────────
export function norm(str = '') {
  return String(str).toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

export function slugify(str = '') {
  return norm(str).replace(/\s+/g, '-').slice(0, 70) || 'item'
}

export function fmtVnd(n) {
  if (n === null || n === undefined || n === '') return 'Chưa cập nhật giá'
  const num = Number(n)
  if (Number.isNaN(num) || num < 0) return 'Chưa cập nhật giá'
  if (num === 0) return '0đ'
  return new Intl.NumberFormat('vi-VN').format(num) + 'đ'
}


// Tính giá bán thực tế, giá gạch ngang, % giảm & nhận diện Sản phẩm tặng tri ân (0đ)
export function getSaleInfo(p) {
  const hasPrice  = p?.price !== null && p?.price !== undefined && p?.price !== ''
  const listPrice = hasPrice ? Number(p.price) : -1
  if (listPrice === 0) {
    return {
      finalPrice:  0,
      strikePrice: 0,
      discountPct: 0,
      isOnSale:    false,
      isFreeGift:  true,
    }
  }
  const safePrice = Math.max(0, Number(p?.price) || 0)
  const salePrice = Number(p?.salePrice) || 0
  if (salePrice >= MIN_PRODUCT_PRICE && salePrice < safePrice) {
    return {
      finalPrice:  salePrice,
      strikePrice: safePrice,
      discountPct: Math.round((1 - salePrice / safePrice) * 100),
      isOnSale:    true,
      isFreeGift:  false,
    }
  }
  const orig = Number(p?.originalPrice) || 0
  if (orig > safePrice && safePrice >= MIN_PRODUCT_PRICE) {
    return {
      finalPrice:  safePrice,
      strikePrice: orig,
      discountPct: Math.round((1 - safePrice / orig) * 100),
      isOnSale:    true,
      isFreeGift:  false,
    }
  }
  return {
    finalPrice:  safePrice,
    strikePrice: 0,
    discountPct: 0,
    isOnSale:    false,
    isFreeGift:  false,
  }
}

// Trạng thái tồn kho sản phẩm (null = không giới hạn, 0 = hết hàng, 1..5 = sắp hết)
export function getStockInfo(p) {
  if (p?.stock === null || p?.stock === undefined || p?.stock === '') {
    return { tracked: false, count: null, isOutOfStock: false, isLowStock: false, label: 'Không giới hạn' }
  }
  const count = Math.max(0, Math.floor(Number(p.stock) || 0))
  return {
    tracked:      true,
    count,
    isOutOfStock: count === 0,
    isLowStock:   count > 0 && count <= 5,
    label:        count === 0 ? 'Hết hàng' : `Còn ${count}`,
  }
}

export function fmtMoney(n) {
  return new Intl.NumberFormat('vi-VN').format(Number(n) || 0) + 'đ'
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
  if (isAdminAccount(null, profile)) return true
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
  if (shop.lat && shop.lng) return `https://www.google.com/maps/dir/?api=1&destination=${shop.lat},${shop.lng}`
  const q = [shop.name, shop.address, shop.province && shop.province !== 'Chưa phân loại' ? shop.province : ''].filter(Boolean).join(', ')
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
  for (const p of PROVINCES) if (hay.includes(norm(p))) return p
  for (const [prov, aliases] of PROVINCE_DETECT_MAP) if (aliases.some(a => hay.includes(a))) return prov
  return 'Chưa phân loại'
}
