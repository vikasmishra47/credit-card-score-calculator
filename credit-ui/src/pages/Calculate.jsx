import { useState } from 'react'
import { calculateScore, getScore, refreshScores } from '../api/scoreApi'
import ErrorBanner from '../components/ErrorBanner'
import FormField, { textInputProps } from '../components/FormField'
import ScoreGauge from '../components/ScoreGauge'
import Spinner from '../components/Spinner'
import { useApi } from '../hooks/useApi'
import { useToast } from '../hooks/useToast'
import { formatDate, formatScore } from '../utils/formatters'
import { cardClass, primaryButtonClass, secondaryButtonClass } from '../utils/styles'

function todayInputValue() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

const emptyErrors = { userId: '', score: '', date: '' }

export default function Calculate() {
  const { push } = useToast()
  const resultApi = useApi()
  const [form, setForm] = useState({ userId: '1', score: '710', date: todayInputValue() })
  const [errors, setErrors] = useState(emptyErrors)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState(null)
  const [confirmRefresh, setConfirmRefresh] = useState(false)

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function validateUserId() {
    if (!/^[1-9]\d*$/.test(form.userId.trim())) return 'Enter a whole number greater than 0.'
    return ''
  }

  function validateCalculate() {
    const next = { ...emptyErrors }
    next.userId = validateUserId()
    if (!form.score.trim()) next.score = 'Score is required.'
    else if (!/^\d+$/.test(form.score.trim())) next.score = 'Score must be a whole number.'
    else {
      const score = Number(form.score)
      if (score < 300 || score > 850) next.score = 'Score must be between 300 and 850.'
    }
    if (!form.date) next.date = 'Date is required.'
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) next.date = 'Use a valid date.'
    setErrors(next)
    return !next.userId && !next.score && !next.date
  }

  async function handleCalculate(event) {
    event.preventDefault()
    if (!validateCalculate()) return
    const payload = {
      userId: Number(form.userId.trim()),
      score: Number(form.score.trim()),
      date: form.date,
    }
    try {
      const result = await resultApi.run(() => calculateScore(payload))
      push({ tone: 'success', title: 'Score saved', message: `User ${result?.userId ?? payload.userId} is at ${formatScore(result?.score)}.` })
    } catch (error) {
      push({ tone: 'error', title: 'Calculate failed', message: error.authRequired ? 'Login required' : error.message })
    }
  }

  async function handleGetScore() {
    const userIdError = validateUserId()
    setErrors((current) => ({ ...current, userId: userIdError }))
    if (userIdError) return
    try {
      const result = await resultApi.run(() => getScore(Number(form.userId.trim())))
      if (result == null) {
        push({ tone: 'error', title: 'No score found', message: `User ${form.userId.trim()} has no score.` })
        return
      }
      push({ tone: 'success', title: 'Score loaded', message: `User ${result.userId} · ${formatScore(result.score)}` })
    } catch (error) {
      const message = error.notFound ? `No score found for user ${form.userId.trim()}.` : error.message
      push({ tone: 'error', title: 'Could not load score', message: error.authRequired ? 'Login required' : message })
    }
  }

  async function handleRefresh() {
    if (!confirmRefresh) {
      setConfirmRefresh(true)
      return
    }
    setRefreshing(true)
    setRefreshError(null)
    try {
      await refreshScores()
      setConfirmRefresh(false)
      push({ tone: 'success', title: 'Scores refreshed', message: 'The credit service updated every stored score.' })
    } catch (error) {
      setRefreshError(error)
      push({ tone: 'error', title: 'Refresh failed', message: error.authRequired ? 'Login required' : error.message })
    } finally {
      setRefreshing(false)
    }
  }

  const result = resultApi.data && typeof resultApi.data === 'object' ? resultApi.data : null

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">Calculate Score</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
          Sends userId, score, and date to POST /score/calculate. The user must already be registered, because the credit service looks up that id first.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={handleCalculate} noValidate className={`${cardClass} space-y-4`}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Score request</h2>
          <FormField id="calc-user-id" label="User ID" error={errors.userId} hint="Integer userId from userms.">
            <input
              {...textInputProps('calc-user-id', errors.userId)}
              inputMode="numeric"
              value={form.userId}
              onChange={(event) => update('userId', event.target.value)}
            />
          </FormField>
          <FormField id="calc-score" label="Score" error={errors.score} hint="Whole number from 300 to 850.">
            <input
              {...textInputProps('calc-score', errors.score)}
              inputMode="numeric"
              value={form.score}
              onChange={(event) => update('score', event.target.value)}
            />
          </FormField>
          <FormField id="calc-date" label="Date" error={errors.date} hint="Stored as a yyyy-mm-dd string.">
            <input
              {...textInputProps('calc-date', errors.date)}
              type="date"
              value={form.date}
              onChange={(event) => update('date', event.target.value)}
            />
          </FormField>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="submit" className={primaryButtonClass} disabled={resultApi.loading}>
              {resultApi.loading ? <Spinner label="Working" /> : 'Calculate score'}
            </button>
            <button type="button" className={secondaryButtonClass} onClick={handleGetScore} disabled={resultApi.loading}>
              Get score
            </button>
          </div>
        </form>

        <article className={cardClass}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Result</h2>
          {resultApi.error ? (
            <div className="mt-4">
              <ErrorBanner error={resultApi.error} notFoundMessage={`No score found for user ${form.userId || '—'}.`} />
            </div>
          ) : null}
          {result ? (
            <div className="mt-2">
              <ScoreGauge score={result.score} />
              <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">User</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{result.userId ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Score</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{formatScore(result.score)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Date</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{formatDate(result.date)}</dd>
                </div>
              </dl>
            </div>
          ) : !resultApi.error ? (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">Submit a score or load the latest one for this user.</p>
          ) : null}
        </article>
      </div>

      <section className={`${cardClass} flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`}>
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Refresh all scores</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sends PUT /score/refresh. The credit service updates every stored score.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondaryButtonClass} onClick={handleRefresh} disabled={refreshing}>
            {refreshing ? <Spinner label="Refreshing" /> : confirmRefresh ? 'Confirm refresh' : 'Refresh all'}
          </button>
          {confirmRefresh ? (
            <button type="button" className={secondaryButtonClass} onClick={() => setConfirmRefresh(false)}>
              Cancel
            </button>
          ) : null}
        </div>
      </section>
      {refreshError ? <ErrorBanner error={refreshError} /> : null}
    </div>
  )
}
