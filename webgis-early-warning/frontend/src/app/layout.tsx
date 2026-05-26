import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'WebGIS Cảnh báo Sớm Thiên tai',
  description: 'Hệ thống giám sát và cảnh báo sớm thiên tai môi trường — Cháy rừng & Sạt lở đất',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  )
}
