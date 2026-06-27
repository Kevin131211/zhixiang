import { useLocation, Link } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'

const routeNames: Record<string, string> = {
  dashboard: '主页',
  analysis: '分析报告',
  settings: '设置',
  ai: 'AI配置',
  github: 'GitHub配置',
  help: '帮助',
}

export default function Breadcrumb() {
  const location = useLocation()
  const pathSegments = location.pathname.split('/').filter(Boolean)

  if (pathSegments.length === 0 || pathSegments[0] === 'dashboard') {
    return null
  }

  return (
    <nav className="flex items-center space-x-2 text-sm mb-6">
      <Link
        to="/dashboard"
        className="flex items-center text-muted hover:text-terracotta transition-colors"
      >
        <Home className="w-4 h-4" />
      </Link>
      {pathSegments.map((segment, index) => {
        const path = `/${pathSegments.slice(0, index + 1).join('/')}`
        const isLast = index === pathSegments.length - 1
        const name = routeNames[segment] || segment

        return (
          <div key={path} className="flex items-center space-x-2">
            <ChevronRight className="w-4 h-4 text-border" />
            {isLast ? (
              <span className="text-ink font-medium">{name}</span>
            ) : (
              <Link
                to={path}
                className="text-muted hover:text-terracotta transition-colors"
              >
                {name}
              </Link>
            )}
          </div>
        )
      })}
    </nav>
  )
}
