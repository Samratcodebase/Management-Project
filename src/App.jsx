import './App.css'
import { PublicUI } from './components/public/PublicUI'
import { AdminUI } from './components/admin/AdminUI'

export default function App() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
  const basePath = import.meta.env.BASE_URL.replace(/\/+$/, '')
  const isAdmin = pathname === '/admin' || pathname === `${basePath}/admin`

  return isAdmin ? <AdminUI /> : <PublicUI />
}
