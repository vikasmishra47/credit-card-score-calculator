import { useCallback, useEffect, useState } from 'react'
import { Database, Radio, Server } from 'lucide-react'
import { ping } from '../api/client'
import Spinner from '../components/Spinner'
import { formatClock } from '../utils/formatters'
import { cardClass, secondaryButtonClass } from '../utils/styles'

const initialPing = { up: false, status: 0, ms: 0, checked: false }

function StatusDot({ up, checked, name }) {
  const label = !checked ? 'Not checked yet' : up ? 'Up' : 'Down'
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold">
      <span
        className={`h-2.5 w-2.5 rounded-full ${!checked ? 'bg-slate-300 dark:bg-slate-600' : up ? 'bg-emerald-500' : 'bg-rose-500'}`}
        aria-hidden="true"
      />
      <span>
        <span className="sr-only">{name} is </span>
        {label}
      </span>
    </span>
  )
}

function ServiceCard({ title, detail, pingState, icon: Icon }) {
  return (
    <article className={cardClass}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon aria-hidden="true" size={18} className="text-indigo-600 dark:text-indigo-300" />
          <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
        </div>
        <StatusDot up={pingState.up} checked={pingState.checked} name={title} />
      </div>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{detail}</p>
      {pingState.checked && pingState.status > 0 ? (
        <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
          HTTP {pingState.status} · {pingState.ms} ms
        </p>
      ) : null}
    </article>
  )
}

function InfoCard({ title, detail }) {
  return (
    <article className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{detail}</p>
      <p className="mt-2 text-xs font-medium uppercase tracking-wide text-slate-400">Not checked from the browser</p>
    </article>
  )
}

export default function Status() {
  const [userPing, setUserPing] = useState(initialPing)
  const [creditPing, setCreditPing] = useState(initialPing)
  const [checking, setChecking] = useState(false)
  const [checkedAt, setCheckedAt] = useState(null)

  const check = useCallback(async () => {
    setChecking(true)
    const [userResult, creditResult] = await Promise.all([ping('/users/1'), ping('/score/average')])
    setUserPing({ ...userResult, checked: true })
    setCreditPing({ ...creditResult, checked: true })
    setCheckedAt(new Date())
    setChecking(false)
  }, [])

  useEffect(() => {
    check()
    const timer = setInterval(check, 10000)
    return () => clearInterval(timer)
  }, [check])

  const gatewayUp = userPing.checked && (userPing.status > 0 || creditPing.status > 0)
  const gatewayChecked = userPing.checked

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">System Status</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            A green dot means the route returned any HTTP response. A network failure is down. MySQL, Redis, and Kafka are shown for context only.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {checkedAt ? <p className="text-xs text-slate-500 dark:text-slate-400">Checked {formatClock(checkedAt)}</p> : null}
          <button type="button" className={secondaryButtonClass} onClick={check} disabled={checking}>
            {checking ? <Spinner label="Checking" /> : 'Check now'}
          </button>
        </div>
      </header>

      <section aria-label="Request path" className="space-y-3">
        <article className={`${cardClass} mx-auto max-w-md text-center`}>
          <h2 className="font-semibold text-slate-900 dark:text-white">Browser</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">This UI on localhost:5173. Calls use relative /users and /score paths.</p>
        </article>
        <div className="flex justify-center text-slate-400" aria-hidden="true">↓</div>
        <article className={`${cardClass} mx-auto max-w-md`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">Spring Cloud Gateway</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">localhost:8080 routes /users and /score.</p>
            </div>
            <StatusDot up={gatewayUp} checked={gatewayChecked} name="Gateway" />
          </div>
        </article>
        <div className="flex justify-center text-slate-400" aria-hidden="true">↓</div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <ServiceCard title="User service" detail="userms on port 8082. Pinged with GET /users/1." pingState={userPing} icon={Server} />
            <InfoCard title="MySQL" detail="User accounts are stored by userms." />
          </div>
          <div className="space-y-3">
            <ServiceCard title="Credit service" detail="credit on port 8081. Pinged with GET /score/average." pingState={creditPing} icon={Server} />
            <div className="grid gap-3 sm:grid-cols-3">
              <InfoCard title="MySQL" detail="Score rows." />
              <InfoCard title="Redis" detail="Score cache." />
              <InfoCard title="Kafka" detail="Score events." />
            </div>
          </div>
        </div>
      </section>

      <p className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1"><Database aria-hidden="true" size={14} /> Data stores are informational.</span>
        <span className="inline-flex items-center gap-1"><Radio aria-hidden="true" size={14} /> Checks repeat every 10 seconds.</span>
      </p>
    </div>
  )
}
