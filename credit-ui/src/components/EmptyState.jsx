import { Inbox } from 'lucide-react'

export default function EmptyState({ title, message }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
      <span className="mb-3 rounded-full bg-slate-100 p-3 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
        <Inbox aria-hidden="true" size={22} />
      </span>
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</p>
      {message ? <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{message}</p> : null}
    </div>
  )
}
