import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { UNREACHABLE_MESSAGE } from '../api/client'

export default function ErrorBanner({ error, notFoundMessage }) {
  if (!error) return null

  if (error.unreachable) {
    return (
      <div
        role="alert"
        className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-100"
      >
        <AlertTriangle aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
        <p>{UNREACHABLE_MESSAGE}</p>
      </div>
    )
  }

  if (error.authRequired) {
    return (
      <div
        role="alert"
        className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
      >
        <AlertTriangle aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
        <p>
          Login required
          {error.status ? ` (HTTP ${error.status})` : ''}.{' '}
          <Link to="/users" className="font-semibold text-indigo-700 underline underline-offset-2 dark:text-indigo-300">
            Go to User Management
          </Link>
          {error.message && error.message !== 'Login required' ? ` ${error.message}` : ''}
        </p>
      </div>
    )
  }

  if (error.notFound) {
    return (
      <div
        role="status"
        className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <p className="font-medium">{notFoundMessage || 'Not found.'}</p>
        {error.status ? <p className="mt-1 text-slate-500 dark:text-slate-400">HTTP {error.status}</p> : null}
      </div>
    )
  }

  return (
    <div
      role="alert"
      className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-100"
    >
      <AlertTriangle aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
      <p>
        {error.status ? `HTTP ${error.status}. ` : ''}
        {error.message || 'Something went wrong.'}
      </p>
    </div>
  )
}
