# 🪷 CHỢ CHAY VN (v5) — Sàn Thương Mại Chay Chạy Sạch Từ Đầu

Sàn thương mại sản phẩm chay 0đ phí giao dịch theo mô hình Shopee (màu Tím Sen Hoàng Gia), tối ưu 0đ Firestore, khởi động sạch 100% — **không cần kéo dữ liệu quán/sản phẩm cũ của web cũ**.

## Điểm nổi bật
- **Nhà bán hàng = Nhà hàng chay (`shops`):** Chủ quán tự mở gian hàng, đăng sản phẩm, tự thoả thuận thanh toán (Tiền mặt / Chuyển khoản).
- **2 Hình thức giao nhận rõ ràng:**
  1. `🏪 Nhận tại nhà hàng (Miễn phí)`
  2. `🚚 Giao tận nơi (Báo giá trước)`: Nhà hàng gọi & nhập phí ship trên web → Khách xác nhận đồng ý → Nhà hàng chuẩn bị & giao hàng → Hoàn thành.
- **Tách biệt hoàn toàn 2 hệ thống VIP:**
  - **⭐ VIP Member Website (`/nang-cap-vip` & `/admin/vip-member`):** Member thường đăng tối đa 10 sản phẩm miễn phí; trên 10 sản phẩm đăng ký VIP Member Website.
  - **📘 VIP Group Facebook (`/dang-ky-vip-facebook` & `/admin/vip-facebook`):** Công cụ gắn thêm độc lập trong Admin để quản lý thành viên VIP Group *Ăn Chay Sài Gòn* + kho mẹo đăng bài Group (không liên quan gì tới website).
- **⚖️ Quy định & Miễn trừ trách nhiệm (`/quy-dinh`):** Công khai rõ web không thu phí người mua/người bán, thành viên tự chịu trách nhiệm về hoạt động kinh doanh của mình.

## Deploy nhanh (4 bước)
1. Tạo Project Firebase mới → bật **Authentication** (Email + Google) → tạo **Firestore** (`asia-southeast1`) → dán `firestore.rules` và bấm **Publish**.
2. Giải nén zip và kéo thả toàn bộ (~49 file) lên repo GitHub mới (1 lần duy nhất).
3. Deploy repo GitHub lên **Vercel** với 8 biến môi trường trong `.env.example` (6 biến Firebase mới + 2 biến Cloudinary).
4. Vào `/dang-ky` tạo tài khoản → đổi `role` thành `"admin"` trong `users/{uid}` trên Firebase Console → vào `/admin`.

*(Tuỳ chọn: nếu chỉ muốn chuyển danh sách thành viên VIP Group Facebook + Mẹo Group từ Firebase cũ sang mà không nhập tay lại, chạy duy nhất `node scripts/migrate-vip-fb-only.js`.)*
