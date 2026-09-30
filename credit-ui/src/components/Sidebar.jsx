import { useEffect, useRef, useState } from 'react'
import { Activity, Calculator, LayoutDashboard, Terminal, Users } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/calculate', label: 'Calculate', icon: Calculator },
  { to: '/users', label: 'Users', icon: Users },
  { to: '/status', label: 'Status', icon: Activity },
  { to: '/console', label: 'API Console', icon: Terminal },
]

export default function Sidebar({ open, onClose }) {
  const asideRef = useRef(null)
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches)

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)')
    const onChange = () => setDesktop(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const node = asideRef.current
    if (!node) return
    if (desktop || open) node.removeAttribute('inert')
    else node.setAttribute('inert', '')
  }, [desktop, open])

  return (
    <>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          aria-label="Close menu"
          onClick={onClose}
        />
      ) : null}
      <aside
        ref={asideRef}
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-950 text-slate-300 transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 px-5 py-5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-sm font-bold text-white">CS</span>
          <div>
            <p className="text-sm font-semibold text-white">Credit Score</p>
            <p className="text-xs text-slate-400">Analysis Tool</p>
          </div>
        </div>
        <nav aria-label="Primary" className="flex-1 space-y-1 px-3">
          {links.map((link) => {
            const Icon = link.icon
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    isActive ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon aria-hidden="true" size={18} />
                {link.label}
              </NavLink>
            )
          })}
        </nav>
        <p className="px-5 py-4 text-xs text-slate-500">Gateway localhost:8080</p>
      </aside>
    </>
  )
}
