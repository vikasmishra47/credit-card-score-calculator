import { useState } from 'react'
import client from '../api/client'
import ErrorBanner from '../components/ErrorBanner'
import FormField, { textInputProps } from '../components/FormField'
import Spinner from '../components/Spinner'
import { prettyPrint, redactSecrets } from '../utils/formatters'
import { cardClass, inputClass, primaryButtonClass, secondaryButtonClass } from '../utils/styles'

const presets = [
  { label: 'Average', method: 'GET', url: '/score/average', body: '' },
  { label: 'History', method: 'GET', url: '/score/history/1', body: '' },
  { label: 'User email', method: 'GET', url: '/users/1', body: '' },
  {
    label: 'Calculate',
    method: 'POST',
    url: '/score/calculate',
    body: '{\n  "userId": 1,\n  "score": 710,\n  "date": "2026-09-30"\n}',
  },
]

function statusTone(status) {
  if (status >= 200 && status < 300) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
  if (status >= 400 && status < 500) return 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
  if (status >= 500) return 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200'
  return 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
}

export default function Console() {
  const [method, setMethod] = useState('GET')
  const [url, setUrl] = useState('/score/average')
  const [body, setBody] = useState('')
  const [bodyError, setBodyError] = useState('')
  const [urlError, setUrlError] = useState('')
  const [sending, setSending] = useState(false)
  const [current, setCurrent] = useState(null)
  const [history, setHistory] = useState([])

  const allowsBody = method === 'POST' || method === 'PUT'

  async function handleSubmit(event) {
    event.preventDefault()
    const path = url.trim()
    if (!path.startsWith('/')) {
      setUrlError('Use a relative path such as /score/average so the dev proxy can reach the gateway.')
      return
    }
    setUrlError('')

    let parsedBody
    if (allowsBody && body.trim()) {
      try {
        parsedBody = JSON.parse(body)
      } catch {
        setBodyError('Body must be valid JSON.')
        return
      }
    }
    setBodyError('')
    setSending(true)
    const started = performance.now()
    const safeUrl = redactSecrets(path)
    const safeBody = redactSecrets(allowsBody ? body : '')

    try {
      const response = await client.request({
        method,
        url: path,
        data: allowsBody ? parsedBody : undefined,
        validateStatus: () => true,
      })
      const entry = {
        id: globalThis.crypto?.randomUUID?.() || `${Date.now()}`,
        method,
        url: safeUrl,
        body: safeBody,
        status: response.status,
        ms: Math.round(performance.now() - started),
        ok: response.status >= 200 && response.status < 300,
        responseText: prettyPrint(response.data),
        authRequired: response.status === 401 || response.status === 403,
      }
      setCurrent(entry)
      setHistory((items) => [entry, ...items].slice(0, 10))
    } catch (error) {
      const entry = {
        id: globalThis.crypto?.randomUUID?.() || `${Date.now()}`,
        method,
        url: safeUrl,
        body: safeBody,
        status: error.status || 0,
        ms: Math.round(performance.now() - started),
        ok: false,
        responseText: error.message || 'Request failed',
        unreachable: Boolean(error.unreachable),
        authRequired: Boolean(error.authRequired),
      }
      setCurrent(entry)
      setHistory((items) => [entry, ...items].slice(0, 10))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">API Console</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Call the gateway through the Vite proxy. The last 10 requests stay in this page.
        </p>
      </header>

      <form onSubmit={handleSubmit} className={`${cardClass} space-y-4`} noValidate>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className={secondaryButtonClass}
              onClick={() => {
                setMethod(preset.method)
                setUrl(preset.url)
                setBody(preset.body)
                setBodyError('')
                setUrlError('')
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-[8rem_1fr]">
          <FormField id="console-method" label="Method">
            <select
              id="console-method"
              className={inputClass}
              value={method}
              onChange={(event) => setMethod(event.target.value)}
            >
              <option>GET</option>
              <option>POST</option>
              <option>PUT</option>
              <option>DELETE</option>
            </select>
          </FormField>
          <FormField id="console-url" label="URL" error={urlError}>
            <input
              {...textInputProps('console-url', urlError)}
              value={url}
              spellCheck="false"
              onChange={(event) => setUrl(event.target.value)}
            />
          </FormField>
        </div>
        <FormField id="console-body" label="JSON body" error={bodyError} hint={allowsBody ? 'Optional for POST and PUT.' : 'Ignored for this method.'}>
          <textarea
            {...textInputProps('console-body', bodyError)}
            rows={8}
            value={body}
            spellCheck="false"
            disabled={!allowsBody}
            className={`${inputClass} font-mono disabled:opacity-60`}
            onChange={(event) => setBody(event.target.value)}
          />
        </FormField>
        <button type="submit" className={primaryButtonClass} disabled={sending}>
          {sending ? <Spinner label="Sending" /> : 'Send'}
        </button>
      </form>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <article className={cardClass}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Response</h2>
            {current ? (
              <>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusTone(current.status)}`}>
                  {current.status || 'Network'}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{current.ms} ms</span>
              </>
            ) : null}
          </div>
          {current?.unreachable ? <ErrorBanner error={{ unreachable: true }} /> : null}
          {current?.authRequired ? <div className="mb-3"><ErrorBanner error={{ authRequired: true, status: current.status, message: 'Login required' }} /></div> : null}
          <pre className="max-h-96 overflow-auto rounded-lg bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
            {current ? current.responseText : 'Send a request to see the response.'}
          </pre>
        </article>
        <article className={cardClass}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recent</h2>
          {history.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No requests yet.</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {history.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="w-full rounded-lg px-2 py-2 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800"
                    onClick={() => setCurrent(item)}
                  >
                    <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {item.method} {item.url}
                    </span>
                    <span className="text-xs text-slate-500">HTTP {item.status || 0} · {item.ms} ms</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </article>
      </section>
    </div>
  )
}
