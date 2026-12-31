import Link from 'next/link'
import { PLATFORM_DISCLAIMER, FREE_PRODUCT_LIMIT } from '@/lib/constants'

export const metadata = {
  title: 'Quy Định 0đ Phí & Miễn Trừ Trách Nhiệm | CHỢ CHAY VN',
}

export default function QuyDinhPage() {
  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-6 space-y-5">
      <div className="bg-mall-gradient text-white rounded-3xl p-6 sm:p-8 shadow-md">
        <span className="inline-block bg-yellow-400 text-purple-950 text-xs font-black px-3 py-1 rounded-full mb-3">
          💯 MUA BÁN MIỄN PHÍ 100% · KHÔNG THU PHÍ
        </span>
        <h1 className="text-2xl sm:text-3xl font-black">{PLATFORM_DISCLAIMER.title}</h1>
        <p className="text-sm text-purple-100 mt-2 leading-relaxed">
          Chợ Chay VN là sàn kết nối cộng đồng ăn chay hoàn toàn không thu phí giao dịch cho cả người mua lẫn nhà hàng / người bán.
        </p>
      </div>

      <section className="bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 space-y-3 shadow-sm">
        <h2 className="font-black text-lg text-purple-950">1. Không thu phí giao dịch · Thành viên tự chịu trách nhiệm kinh doanh</h2>
        <ul className="space-y-2.5 text-sm text-zinc-700 leading-relaxed">
          {PLATFORM_DISCLAIMER.points.map((pt, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-800 text-xs font-black flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 space-y-3 shadow-sm">
        <h2 className="font-black text-lg text-purple-950">2. Quy trình Giao nhận &amp; Thanh toán</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-1">
            <p className="font-black text-emerald-800">🏪 1. Nhận tại nhà hàng (Miễn phí)</p>
            <p className="text-xs text-emerald-900 leading-relaxed">
              Khách đặt trước → Nhà hàng xác nhận &amp; chuẩn bị hàng → Khách ghé lấy trực tiếp, không mất phí giao hàng.
            </p>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 space-y-1">
            <p className="font-black text-purple-900">🚚 2. Giao tận nơi (Báo giá trước)</p>
            <p className="text-xs text-purple-950 leading-relaxed">
              Khách đặt đơn → Nhà hàng gọi &amp; gửi <strong>báo giá phí giao hàng</strong> trên web → Khách bấm <strong>Xác nhận đồng ý</strong> → Nhà hàng chuẩn bị, giao hàng &amp; bấm hoàn thành.
            </p>
          </div>
        </div>
        <p className="text-xs text-zinc-600 bg-zinc-50 rounded-xl p-3">
          💳 <strong>Thanh toán:</strong> Chọn <strong>💵 Tiền mặt</strong> hoặc <strong>🏦 Chuyển khoản</strong> và tự thoả thuận trực tiếp với nhà hàng. Web không thu hộ.
        </p>
      </section>

      <section className="bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 space-y-2 shadow-sm text-sm text-zinc-700">
        <h2 className="font-black text-lg text-purple-950">3. Quyền lợi đăng sản phẩm miễn phí</h2>
        <p>
          Mỗi tài khoản nhà hàng / thành viên được đăng miễn phí tối đa <strong>{FREE_PRODUCT_LIMIT} sản phẩm chay</strong>, nhận đơn không giới hạn và <strong>0đ hoa hồng</strong>. Khi gian hàng cần đăng nhiều hơn {FREE_PRODUCT_LIMIT} sản phẩm, hệ thống sẽ hiện nút liên hệ Admin để hỗ trợ mở rộng không giới hạn.
        </p>
        <div className="pt-2">
          <Link href="/dang-bai" className="inline-block bg-cta-gradient text-white text-xs font-black px-5 py-2.5 rounded-xl">
            + Bắt đầu đăng bán miễn phí →
          </Link>
        </div>
      </section>
    </div>
  )
}
