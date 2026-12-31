# 🌿 Địa Điểm Ăn Chay v2 — Mini-Shopee Chay Tinh Gọn

Nền tảng ăn chay tinh gọn, siêu nhẹ code, tối ưu 0đ Firestore (không bản đồ Leaflet, không tìm xung quanh GPS, không Firebase Storage, không Green Coin, không AI Agent).

## 3 Trụ Cột Chính + Tin Tức + VIP Group Facebook
1. **Sản phẩm chay (`/san-pham`, `/shop/[slug]`):** Đa nhà bán hàng, giá bán, đặt hàng nhanh 1 khung (COD / Chuyển khoản) + Zalo/Gọi, Review có sao & ảnh, Import hàng loạt JSON/CSV/Excel.
2. **Quán chay (`/quan-an`):** Lọc 34 tỉnh thành (Nghị quyết 202/2025/QH15), địa chỉ, SĐT, Zalo, Menu tham khảo (món + ảnh menu), nút Chỉ đường Google Maps, đánh giá & Claim quán.
3. **Món chay (`/mon-chay`):** 10 nhóm công thức, hình ảnh, nguyên liệu, các bước làm, bình luận & tự động gợi ý sản phẩm liên quan.
4. **Tin tức (`/tin-tuc`):** Chỉ Sức khoẻ, Dinh dưỡng ăn chay và Mẹo nấu ăn.
5. **VIP Group Facebook (`/dang-ky-vip-facebook`) & Admin Toàn Quyền (`/admin`):** Quản lý toàn bộ sản phẩm, shop, đơn hàng, 1000+ quán, món chay, tin tức, bình luận/từ cấm, thành viên, VIP Group FB và kho Mẹo đăng bài/quản lý Group.

---

## Hướng dẫn cài đặt & Deploy (5 bước)

### Bước 1: Tạo Project Firebase Mới
1. Vào [console.firebase.google.com](https://console.firebase.google.com) → **Create a project**.
2. Vào **Authentication → Sign-in method** → Bật **Email/Password** và **Google**.
3. Vào **Firestore Database → Create database** → Chọn region `asia-southeast1` (Singapore).
4. Vào tab **Rules** của Firestore → Copy toàn bộ nội dung file `firestore.rules` dán vào và bấm **Publish**.
5. Tạo Indexes: cài Firebase CLI hoặc bấm vào link tự tạo index hiện trong console trình duyệt lần đầu truy vấn (hoặc chạy `firebase deploy --only firestore:indexes` với file `firestore.indexes.json`).
6. Vào **Project Settings → Your apps → Web (`</>`)** để lấy 6 biến `NEXT_PUBLIC_FIREBASE_*`.

### Bước 2: Lấy Cloudinary (miễn phí, lưu 100% ảnh)
1. Vào [cloudinary.com](https://cloudinary.com) → **Settings → Upload → Upload presets → Add upload preset**.
2. Chọn **Signing Mode: Unsigned**, đặt tên preset (ví dụ `diadiemanchay`), lưu lại.
3. Lấy `Cloud Name` và `Upload Preset` điền vào biến môi trường.

### Bước 3: Chuyển dữ liệu từ Firebase cũ sang Firebase mới (tuỳ chọn)
```bash
npm install firebase-admin
# Đặt serviceAccount-old.json và serviceAccount-new.json ở thư mục gốc
node scripts/1-export-old-db.js
node scripts/2-import-new-db.js
```
File thống kê 34 tỉnh thành quán chay xuất tại `backup-old-db/report-provinces.json`.

### Bước 4: Upload lên GitHub Web (1 lần duy nhất!)
- Dự án được thiết kế tinh gọn dưới 55 file (< giới hạn 100 file của GitHub web).
- Tạo repo mới trên GitHub → bấm **uploading an existing file** → kéo thả toàn bộ thư mục bên trong file zip đã giải nén → **Commit changes**.
*(Lưu ý: KHÔNG upload các file `serviceAccount*.json` hay `.env.local` lên GitHub.)*

### Bước 5: Deploy lên Vercel & Cấp quyền Admin đầu tiên
1. Vào [vercel.com](https://vercel.com) → **Add New Project** → chọn repo GitHub vừa tạo.
2. Thêm đủ 8 biến môi trường từ `.env.example` vào **Environment Variables** → bấm **Deploy**.
3. Mở web vừa deploy → vào `/dang-ky` đăng ký tài khoản Admin của bạn.
4. Vào Firebase Console → Firestore → collection `users` → mở document tài khoản vừa tạo → đổi trường `role` từ `"user"` thành `"admin"`.
5. F5 lại web → truy cập `/admin` để quản lý toàn bộ hệ thống!
