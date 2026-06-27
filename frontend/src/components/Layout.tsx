import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Breadcrumb from './Breadcrumb'

export default function Layout() {
  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="pt-16">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <Breadcrumb />
          <Outlet />
        </div>
      </div>
    </div>
  )
}
