import Link from 'next/link'
import { PLATFORM_DISCLAIMER, WELLNESS_RULES, FREE_PRODUCT_LIMIT, ADMIN_CONTACT } from '@/lib/constants'

export const metadata = {
  title: 'Quy Định Hoạt Động & Miễn Trừ Trách Nhiệm | Chợ Chay Hoa Sen Việt Nam',
}

export default function QuyDinhPage() {
  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-6 space-y-5">
      <div className="bg-mall-gradient text-white rounded-3xl p-6 sm:p-8 shadow-md">
        <span className="inline-block bg-yellow-400 text-pink-950 text-xs font-black px-3 py-1 rounded-full mb-3">
          💯 MUA BÁN MIỄN PHÍ 100% · KHÔNG THU PHÍ
        </span>
        <h1 className="text-2xl sm:text-3xl font-black">{PLATFORM_DISCLAIMER.title}</h1>
        <p className="text-sm text-pink-100 mt-2 leading-relaxed">
          Chợ Chay Hoa Sen Việt Nam là sàn kết nối cộng đồng ăn chay hoàn toàn không thu phí giao dịch cho cả người mua lẫn nhà hàng / người bán.
        </p>
      </div>

      <section className="bg-white rounded-2xl border border-pink-100 p-5 sm:p-6 space-y-3 shadow-sm">
        <h2 className="font-black text-lg text-pink-950">1. Không thu phí · Thành viên tự chịu trách nhiệm &amp; Xử lý gian lận</h2>
        <ul className="space-y-2.5 text-sm text-zinc-700 leading-relaxed">
          {PLATFORM_DISCLAIMER.points.map((pt, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-pink-100 text-pink-800 text-xs font-black flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white rounded-2xl border border-pink-100 p-5 sm:p-6 space-y-3 shadow-sm">
        <h2 className="font-black text-lg text-pink-950">2. Quy định chuyên mục 🌿 Ăn Chay Sống Khoẻ</h2>
        <p className="text-sm text-emerald-800 font-semibold">✅ {WELLNESS_RULES.allowed}</p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-rose-800">
          {WELLNESS_RULES.forbidden.map((r, i) => <li key={i}>{r}</li>)}
        </ul>
      </section>

      <section className="bg-white rounded-2xl border border-pink-100 p-5 sm:p-6 space-y-3 shadow-sm">
        <h2 className="font-black text-lg text-pink-950">3. Quy trình Giao nhận &amp; Thanh toán</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-1">
            <p className="font-black text-emerald-800">🏪 1. Nhận tại nhà hàng (Miễn phí)</p>
            <p className="text-xs text-emerald-900 leading-relaxed">Khách đặt trước → Nhà hàng chuẩn bị hàng → Khách ghé lấy trực tiếp, 0đ phí ship.</p>
          </div>
          <div className="bg-pink-50 border border-pink-200 rounded-2xl p-4 space-y-1">
            <p className="font-black text-pink-900">🚚 2. Giao tận nơi (Báo giá trước)</p>
            <p className="text-xs text-pink-950 leading-relaxed">Khách đặt đơn → Nhà hàng gọi &amp; gửi báo giá phí giao hàng trên web → Khách bấm xác nhận đồng ý → Nhà hàng chuẩn bị &amp; giao hàng.</p>
          </div>
        </div>
        <p className="text-xs text-zinc-600 bg-zinc-50 rounded-xl p-3">
          💳 Thanh toán Tiền mặt hoặc Chuyển khoản do hai bên tự thoả thuận. Mỗi tài khoản được đăng miễn phí {FREE_PRODUCT_LIMIT} sản phẩm chay.
        </p>
      </section>

      <section className="bg-blue-50 border border-blue-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-black text-base text-blue-950">💬 Cần hỗ trợ, góp ý hoặc báo cáo vi phạm?</h2>
          <p className="text-xs text-blue-900 mt-1">
            Liên hệ trực tiếp Ban Quản Trị qua Zalo <strong>{ADMIN_CONTACT.phoneDisplay}</strong> để được hỗ trợ nhanh nhất.
          </p>
        </div>
        <a href={ADMIN_CONTACT.zaloUrl} target="_blank" rel="noreferrer"
          className="flex-shrink-0 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs text-center shadow-sm">
          💬 Nhắn Zalo Admin ngay →
        </a>
      </section>
    </div>
  )
}
