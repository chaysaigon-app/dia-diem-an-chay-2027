import './globals.css'
import { AuthProvider } from '@/hooks/useAuth'
import LayoutShell from '@/components/LayoutShell'

export const metadata = {
  title: 'Chợ Chay Hoa Sen Việt Nam — Chợ Sản Phẩm Chay Miễn Phí 100%',
  description: 'Sàn thương mại sản phẩm chay miễn phí 100%, 0đ hoa hồng. Kết nối trực tiếp nhà hàng chay và người tiêu dùng 34 tỉnh thành.',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#831843',
}

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body className="antialiased">
        <AuthProvider>
          <LayoutShell>{children}</LayoutShell>
        </AuthProvider>
      </body>
    </html>
  )
}
