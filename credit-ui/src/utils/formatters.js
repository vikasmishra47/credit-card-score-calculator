export function formatScore(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  if (Number.isInteger(number)) return String(number)
  return number.toFixed(2)
}

export function formatDate(value) {
  if (!value) return '—'
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value))
  if (!match) return String(value)
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatClock(date) {
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function prettyPrint(data) {
  if (data == null || data === '') return 'Empty response'
  if (typeof data === 'string') return data
  try {
    return JSON.stringify(data, null, 2)
  } catch {
    return String(data)
  }
}

export function redactSecrets(value) {
  if (!value) return ''
  const text = String(value)
  const withoutQuery = text.replace(/([?&]password=)[^&]*/gi, '$1••••••')
  return withoutQuery.replace(/("password"\s*:\s*")[^"]*(")/gi, '$1••••••$2')
}
