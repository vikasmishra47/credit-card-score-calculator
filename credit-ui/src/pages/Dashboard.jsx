import { useEffect, useState } from 'react'
import { Hash, Sigma, UserRound, Award } from 'lucide-react'
import { getAverageScore, getScore, getScoreHistory } from '../api/scoreApi'
import ErrorBanner from '../components/ErrorBanner'
import HistoryChart from '../components/HistoryChart'
import HistoryTable from '../components/HistoryTable'
import ScoreBadge from '../components/ScoreBadge'
import ScoreGauge from '../components/ScoreGauge'
import { Skeleton } from '../components/Spinner'
import StatCard from '../components/StatCard'
import Spinner from '../components/Spinner'
import FormField, { textInputProps } from '../components/FormField'
import { flattenHistory } from '../utils/parseHistory'
import { formatDate, formatScore } from '../utils/formatters'
import { getScoreCategory } from '../utils/scoreCategory'
import { cardClass, primaryButtonClass } from '../utils/styles'

const SELECTED_USER_KEY = 'credit-selected-user'

function readSelectedUserId() {
  try {
    const value = Number(sessionStorage.getItem(SELECTED_USER_KEY))
    return Number.isInteger(value) && value > 0 ? value : 1
  } catch {
    return 1
  }
}

function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value)
  return null
}

function readScoreRecord(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  if (data.score == null) return null
  const score = toNumber(data.score)
  if (score == null) return null
  return { userId: data.userId, score, date: data.date || '' }
}

function sectionError(error) {
  if (!error || error.unreachable || error.authRequired) return null
  return error
}

export default function Dashboard() {
  const [userId, setUserId] = useState(readSelectedUserId)
  const [draft, setDraft] = useState(() => String(readSelectedUserId()))
  const [fieldError, setFieldError] = useState('')
  const [loading, setLoading] = useState(true)
  const [banner, setBanner] = useState(null)
  const [average, setAverage] = useState(null)
  const [averageError, setAverageError] = useState(null)
  const [latest, setLatest] = useState(null)
  const [latestError, setLatestError] = useState(null)
  const [rows, setRows] = useState([])
  const [historyError, setHistoryError] = useState(null)

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      const [averageResult, historyResult, scoreResult] = await Promise.allSettled([
        getAverageScore(),
        getScoreHistory(userId),
        getScore(userId),
      ])
      if (!active) return

      const failures = [averageResult, historyResult, scoreResult]
        .filter((result) => result.status === 'rejected')
        .map((result) => result.reason)
      setBanner(failures.find((error) => error?.unreachable) || failures.find((error) => error?.authRequired) || null)

      if (averageResult.status === 'fulfilled') {
        setAverage(toNumber(averageResult.value))
        setAverageError(null)
      } else {
        setAverage(null)
        setAverageError(sectionError(averageResult.reason))
      }

      if (historyResult.status === 'fulfilled') {
        setRows(flattenHistory(historyResult.value))
        setHistoryError(null)
      } else {
        setRows([])
        setHistoryError(sectionError(historyResult.reason))
      }

      if (scoreResult.status === 'fulfilled') {
        setLatest(readScoreRecord(scoreResult.value))
        setLatestError(scoreResult.value == null ? { notFound: true, status: 404, message: 'Not found' } : null)
      } else {
        setLatest(null)
        setLatestError(sectionError(scoreResult.reason))
      }

      setLoading(false)
    }

    load()
    return () => {
      active = false
    }
  }, [userId])

  function handleSubmit(event) {
    event.preventDefault()
    if (!/^[1-9]\d*$/.test(draft.trim())) {
      setFieldError('Enter a whole number greater than 0.')
      return
    }
    const next = Number(draft.trim())
    setFieldError('')
    try {
      sessionStorage.setItem(SELECTED_USER_KEY, String(next))
    } catch {
      /* the in-memory selection still updates */
    }
    setUserId(next)
  }

  const category = getScoreCategory(latest?.score)
  const showHistory = !banner && !historyError

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Average across every stored score, plus history for one user.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end" noValidate>
          <FormField id="dashboard-user-id" label="User ID" error={fieldError}>
            <input
              {...textInputProps('dashboard-user-id', fieldError)}
              inputMode="numeric"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
          </FormField>
          <button type="submit" className={primaryButtonClass} disabled={loading}>
            {loading ? <Spinner label="Loading" /> : 'Load user'}
          </button>
        </form>
      </header>

      {banner ? <ErrorBanner error={banner} /> : null}

      {loading && !latest && average == null && rows.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Average score"
            icon={Sigma}
            value={formatScore(average)}
            hint={averageError ? `HTTP ${averageError.status || ''} ${averageError.message || ''}`.trim() : 'All stored scores'}
          />
          <StatCard
            label="Latest score"
            icon={UserRound}
            value={formatScore(latest?.score)}
            hint={latest ? `User ${userId}${latest.date ? ` · ${formatDate(latest.date)}` : ''}` : `User ${userId}`}
          />
          <StatCard label="History records" icon={Hash} value={historyError || banner ? '—' : String(rows.length)} hint="Flattened history rows" />
          <StatCard
            label="Score category"
            icon={Award}
            value={latest ? <ScoreBadge score={latest.score} /> : '—'}
            hint={category ? category.hint : '300–850 scale'}
          />
        </div>
      )}

      {latestError ? <ErrorBanner error={latestError} notFoundMessage={`No score found for user ${userId}.`} /> : null}
      {averageError ? <ErrorBanner error={averageError} /> : null}

      <section className="grid gap-4 lg:grid-cols-5">
        <article className={`${cardClass} lg:col-span-2`}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Latest score</h2>
          <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">Semicircle gauge from 300 to 850.</p>
          {loading && !latest ? <Skeleton className="mx-auto h-40 w-full max-w-xs" /> : <ScoreGauge score={latest?.score} />}
        </article>
        <article className={`${cardClass} lg:col-span-3`}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Score history</h2>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">User {userId}, oldest to newest.</p>
          {loading && rows.length === 0 && !historyError ? (
            <Skeleton className="h-72" />
          ) : historyError ? (
            <ErrorBanner error={historyError} notFoundMessage="No score history yet" />
          ) : showHistory ? (
            <HistoryChart rows={rows} />
          ) : null}
        </article>
      </section>

      <section className={cardClass}>
        <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">History table</h2>
        {loading && rows.length === 0 && !historyError ? (
          <Skeleton className="h-40" />
        ) : historyError ? (
          <ErrorBanner error={historyError} notFoundMessage="No score history yet" />
        ) : showHistory ? (
          <HistoryTable rows={rows} />
        ) : null}
      </section>
    </div>
  )
}
