import '../styles/globals.css'
import Header from '../components/Header'
import Providers from '../components/Providers'

export const metadata = {
  title: 'Sistem Pengumpulan Tugas',
  description: 'Aplikasi pengumpulan tugas mahasiswa'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-gray-50 text-gray-900">
        <Providers>
          <Header />
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  )
}
