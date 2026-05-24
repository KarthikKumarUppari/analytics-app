import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Menu, Search, Bell, Sun, Moon, LogOut, User, ChevronRight } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import { useSocket } from '../../contexts/SocketContext'

const pageTitles = {
  '/': 'Dashboard',
  '/analytics': 'Analytics',
  '/reports': 'Reports',
  '/users': 'Users',
  '/settings': 'Settings',
}

export default function Header({ onMenuClick }) {
  const { user, logout } = useAuth()
  const { darkMode, toggleDarkMode } = useTheme()
  const { connected } = useSocket()
  const location = useLocation()
  const navigate = useNavigate()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef(null)

  const pageTitle = pageTitles[location.pathname] || 'Dashboard'

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'NA'

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-30 glass-card-static rounded-none border-b border-glass-border px-4 lg:px-6 py-3">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Hamburger + Breadcrumb */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-xl hover:bg-glass-hover transition-colors text-slate-400 hover:text-white"
          >
            <Menu className="w-5 h-5" />
          </button>

          <nav className="flex items-center gap-2 text-sm">
            <span className="text-slate-500">Home</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-slate-200 font-medium">{pageTitle}</span>
          </nav>
        </div>

        {/* Right: Search, Notifications, Theme, Avatar */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Search */}
          <div className="hidden sm:block relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="glass-input pl-9 pr-4 py-2 w-48 lg:w-64 text-sm"
            />
          </div>

          {/* Connection status */}
          <div className="flex items-center gap-1.5 px-2">
            <div
              className={`w-2 h-2 rounded-full ${
                connected ? 'bg-accent-emerald animate-pulse-glow' : 'bg-accent-rose'
              }`}
              style={connected ? { boxShadow: '0 0 8px rgba(16,185,129,0.5)' } : {}}
            />
            <span className="hidden lg:inline text-xs text-slate-500">
              {connected ? 'Live' : 'Offline'}
            </span>
          </div>

          {/* Notifications */}
          <button className="relative p-2 rounded-xl hover:bg-glass-hover transition-colors text-slate-400 hover:text-white">
            <Bell className="w-5 h-5" />
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-accent-rose text-[10px] font-bold text-white rounded-full flex items-center justify-center">
              3
            </span>
          </button>

          {/* Theme toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-xl hover:bg-glass-hover transition-colors text-slate-400 hover:text-white"
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Avatar Dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              onClick={() => setDropdownOpen((o) => !o)}
              className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-glass-hover transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-xs font-bold text-white">
                {initials}
              </div>
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 glass-card p-2 animate-slideDown z-50">
                <div className="px-3 py-2 mb-1">
                  <p className="text-sm font-medium text-slate-200">{user?.name || 'User'}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email || 'user@email.com'}</p>
                </div>
                <div className="border-t border-glass-border my-1" />
                <button
                  onClick={() => { navigate('/settings'); setDropdownOpen(false) }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-400 hover:text-white hover:bg-glass-hover rounded-lg transition-colors"
                >
                  <User className="w-4 h-4" /> Profile
                </button>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-accent-rose hover:bg-accent-rose/10 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
