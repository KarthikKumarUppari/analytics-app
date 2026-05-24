import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  BarChart3,
  FileText,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/reports', icon: FileText, label: 'Reports' },
  { to: '/users', icon: Users, label: 'Users' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { user } = useAuth()
  const location = useLocation()

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'NA'

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={`flex items-center gap-3 px-5 py-6 ${collapsed ? 'justify-center px-3' : ''}`}>
        <div className="relative">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
        </div>
        {!collapsed && (
          <div className="animate-fadeIn">
            <span className="text-xl font-bold gradient-text">Nexus</span>
            <span className="text-sm text-slate-400 block -mt-1 tracking-wide">Analytics</span>
          </div>
        )}
        {/* Mobile close */}
        {mobileOpen && (
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto lg:hidden p-1 rounded-lg hover:bg-glass-hover transition-colors"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 mt-2 space-y-1">
        {navItems.map((item) => {
          const isActive =
            item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen?.(false)}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-primary/15 text-primary-light border-l-2 border-primary shadow-sm shadow-primary/10'
                  : 'text-slate-400 hover:bg-glass-hover hover:text-slate-200'
              } ${collapsed ? 'justify-center px-2' : ''}`}
            >
              <item.icon
                className={`w-5 h-5 shrink-0 transition-colors ${
                  isActive ? 'text-primary-light' : 'text-slate-500 group-hover:text-slate-300'
                }`}
              />
              {!collapsed && (
                <span className="animate-fadeIn truncate">{item.label}</span>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* User Info */}
      <div className={`px-3 pb-4 ${collapsed ? 'px-2' : ''}`}>
        <div
          className={`flex items-center gap-3 px-3 py-3 rounded-xl bg-dark-800/50 border border-glass-border ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-sm font-bold text-white shrink-0">
            {initials}
          </div>
          {!collapsed && (
            <div className="animate-fadeIn min-w-0">
              <p className="text-sm font-medium text-slate-200 truncate">{user?.name || 'User'}</p>
              <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-primary-light bg-primary/15 px-2 py-0.5 rounded-full">
                {user?.role || 'Admin'}
              </span>
            </div>
          )}
        </div>

        {/* Collapse Button (desktop only) */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex w-full items-center justify-center mt-3 py-2 rounded-xl text-slate-500 hover:text-slate-300 hover:bg-glass-hover transition-all duration-200"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col fixed inset-y-0 left-0 z-40 transition-all duration-300 ease-in-out glass-card-static border-r border-glass-border rounded-none ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 h-full glass-card-static border-r border-glass-border rounded-none animate-slideDown">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  )
}
