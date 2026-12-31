import Link from 'next/link'
import { PLATFORM_DISCLAIMER, WELLNESS_RULES, FREE_PRODUCT_LIMIT } from '@/lib/constants'

export const metadata = {
  title: 'Quy Định Hoạt Động & Miễn Trừ Trách Nhiệm | CHỢ CHAY VN',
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
        <h2 className="font-black text-lg text-purple-950">1. Không thu phí · Thành viên tự chịu trách nhiệm &amp; Xử lý gian lận</h2>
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
        <h2 className="font-black text-lg text-purple-950">2. Quy định chuyên mục 🌿 Ăn Chay Sống Khoẻ</h2>
        <p className="text-sm text-emerald-800 font-semibold">✅ {WELLNESS_RULES.allowed}</p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-rose-800">
          {WELLNESS_RULES.forbidden.map((r, i) => <li key={i}>{r}</li>)}
        </ul>
      </section>

      <section className="bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 space-y-3 shadow-sm">
        <h2 className="font-black text-lg text-purple-950">3. Quy trình Giao nhận &amp; Thanh toán</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-1">
            <p className="font-black text-emerald-800">🏪 1. Nhận tại nhà hàng (Miễn phí)</p>
            <p className="text-xs text-emerald-900 leading-relaxed">Khách đặt trước → Nhà hàng chuẩn bị hàng → Khách ghé lấy trực tiếp, 0đ phí ship.</p>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 space-y-1">
            <p className="font-black text-purple-900">🚚 2. Giao tận nơi (Báo giá trước)</p>
            <p className="text-xs text-purple-950 leading-relaxed">Khách đặt đơn → Nhà hàng gọi &amp; gửi báo giá phí giao hàng trên web → Khách bấm xác nhận đồng ý → Nhà hàng chuẩn bị &amp; giao hàng.</p>
          </div>
        </div>
        <p className="text-xs text-zinc-600 bg-zinc-50 rounded-xl p-3">
          💳 Thanh toán Tiền mặt hoặc Chuyển khoản do hai bên tự thoả thuận. Mỗi tài khoản được đăng miễn phí {FREE_PRODUCT_LIMIT} sản phẩm chay.
        </p>
      </section>
    </div>
  )
}
