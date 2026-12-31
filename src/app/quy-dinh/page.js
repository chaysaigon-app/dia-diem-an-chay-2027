import Link from 'next/link'
import { PLATFORM_DISCLAIMER, FREE_PRODUCT_LIMIT } from '@/lib/constants'

export const metadata = {
  title: 'Quy Định Hoạt Động & Miễn Trừ Trách Nhiệm | CHỢ CHAY VN',
}

export default function QuyDinhPage() {
  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-6 space-y-5">
      <div className="bg-mall-gradient text-white rounded-3xl p-6 sm:p-8 shadow-md">
        <span className="inline-block bg-yellow-400 text-purple-950 text-xs font-black px-3 py-1 rounded-full mb-3">
          ⚖️ Minh Bạch &amp; Rõ Ràng
        </span>
        <h1 className="text-2xl sm:text-3xl font-black">{PLATFORM_DISCLAIMER.title}</h1>
        <p className="text-sm text-purple-100 mt-2 leading-relaxed">
          Chợ Chay VN là nền tảng kết nối cộng đồng ăn chay hoàn toàn miễn phí giao dịch. Vui lòng đọc rõ quy định trước khi mua sắm hoặc đăng bán.
        </p>
      </div>

      {/* 1. Không thu phí & Tự chịu trách nhiệm */}
      <section className="bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 space-y-3 shadow-sm">
        <h2 className="font-black text-lg text-purple-950">1. Web không thu phí · Thành viên tự chịu trách nhiệm kinh doanh</h2>
        <ul className="space-y-2.5 text-sm text-zinc-700 leading-relaxed">
          {PLATFORM_DISCLAIMER.points.map((pt, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-800 text-xs font-black flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 2. Quy trình giao hàng & thanh toán */}
      <section className="bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 space-y-3 shadow-sm">
        <h2 className="font-black text-lg text-purple-950">2. Quy trình Giao hàng &amp; Thanh toán</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-1">
            <p className="font-black text-emerald-800">🏪 1. Nhận tại nhà hàng (Miễn phí)</p>
            <p className="text-xs text-emerald-900 leading-relaxed">
              Khách đặt trước trên web → Nhà hàng xác nhận &amp; chuẩn bị hàng → Khách ghé lấy trực tiếp, không tốn phí giao hàng.
            </p>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 space-y-1">
            <p className="font-black text-purple-900">🚚 2. Giao tận nơi (Báo giá trước)</p>
            <p className="text-xs text-purple-950 leading-relaxed">
              Khách đặt đơn → Nhà hàng gọi điện &amp; gửi <strong>báo giá phí giao hàng</strong> trên web → Khách bấm <strong>Xác nhận đồng ý</strong> → Nhà hàng chuẩn bị hàng, giao hàng và bấm <strong>Hoàn thành</strong>.
            </p>
          </div>
        </div>
        <p className="text-xs text-zinc-600 bg-zinc-50 rounded-xl p-3">
          💳 <strong>Thanh toán:</strong> Khách chọn <strong>💵 Tiền mặt</strong> hoặc <strong>🏦 Chuyển khoản</strong> và tự thoả thuận trực tiếp với nhà hàng. Website không thu hộ hay trung gian giữ tiền.
        </p>
      </section>

      {/* 3. Chính sách đăng sản phẩm */}
      <section className="bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 space-y-3 shadow-sm">
        <h2 className="font-black text-lg text-purple-950">3. Chính sách đăng sản phẩm (10 sản phẩm miễn phí)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="border-2 border-purple-100 rounded-2xl p-4">
            <p className="font-black text-zinc-900">🌱 Thành viên Miễn phí</p>
            <p className="text-2xl font-black text-purple-700 my-1">0đ</p>
            <p className="text-xs text-zinc-600">Được đăng tối đa <strong>{FREE_PRODUCT_LIMIT} sản phẩm chay</strong>, nhận đơn không giới hạn, không thu hoa hồng.</p>
          </div>
          <div className="border-2 border-purple-500 bg-purple-50/60 rounded-2xl p-4">
            <p className="font-black text-purple-900">⭐ Thành viên VIP</p>
            <p className="text-xs text-purple-800 mt-1 mb-3">Đăng <strong>trên {FREE_PRODUCT_LIMIT} sản phẩm không giới hạn</strong>, ưu tiên hiển thị &amp; hỗ trợ trực tiếp từ Admin.</p>
            <Link href="/nang-cap-vip" className="inline-block bg-cta-gradient text-white text-xs font-black px-4 py-2 rounded-xl">
              Đăng ký nâng cấp VIP →
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
