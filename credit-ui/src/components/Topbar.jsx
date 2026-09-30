import { LogOut, Menu, Moon, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import { useToast } from '../hooks/useToast'

export default function Topbar({ onMenu, menuOpen }) {
  const { theme, toggleTheme } = useTheme()
  const { user, isAuthenticated, logout } = useAuth()
  const { push } = useToast()
  const dark = theme === 'dark'

  function handleLogout() {
    logout()
    push({ tone: 'success', title: 'Logged out' })
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
      <button
        type="button"
        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 lg:hidden dark:text-slate-200 dark:hover:bg-slate-800"
        aria-label="Open menu"
        aria-controls="app-sidebar"
        aria-expanded={menuOpen ? 'true' : 'false'}
        onClick={onMenu}
      >
        <Menu aria-hidden="true" size={20} />
      </button>
      <p className="hidden text-sm font-medium text-slate-500 sm:block dark:text-slate-400">Credit Score Analysis</p>
      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-pressed={dark}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {dark ? <Sun aria-hidden="true" size={18} /> : <Moon aria-hidden="true" size={18} />}
        </button>
        {isAuthenticated || user.username ? (
          <div className="flex items-center gap-2">
            <p className="max-w-[12rem] truncate text-sm text-slate-700 dark:text-slate-200">
              Logged in as <span className="font-semibold">{user.username || 'user'}</span>
              {user.role ? <span className="text-slate-400"> · {user.role}</span> : null}
            </p>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <LogOut aria-hidden="true" size={16} />
              Logout
            </button>
          </div>
        ) : (
          <Link
            to="/users"
            className="rounded-lg px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-300 dark:hover:bg-slate-800"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  )
}
