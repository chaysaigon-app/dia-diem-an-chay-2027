import './globals.css'
import { AuthProvider } from '@/hooks/useAuth'
import LayoutShell from '@/components/LayoutShell'

export const metadata = {
  title: 'Địa Điểm Ăn Chay — Chợ Sản Phẩm Chay, Quán Chay & Món Chay Toàn Quốc',
  description: 'Sàn mua sắm sản phẩm chay đa nhà bán hàng, danh bạ quán chay 34 tỉnh thành, công thức món chay và tin tức dinh dưỡng sức khoẻ.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body>
        <AuthProvider>
          <LayoutShell>{children}</LayoutShell>
        </AuthProvider>
      </body>
    </html>
  )
}
