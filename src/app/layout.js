import './globals.css'
import { AuthProvider } from '@/hooks/useAuth'
import LayoutShell from '@/components/LayoutShell'

export const metadata = {
  title: 'Chợ Chay Hoa Sen Việt Nam — Chợ Sản Phẩm Chay Miễn Phí 100%',
  description: 'Sàn thương mại sản phẩm chay đa nhà bán hàng 0đ phí sàn. Giao hoả tốc 30–60 phút nội thành & giao tiêu chuẩn 34 tỉnh thành. Nhà hàng chay chính là nhà bán hàng.',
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
