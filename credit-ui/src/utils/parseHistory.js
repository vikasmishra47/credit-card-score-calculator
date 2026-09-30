/**
 * History payload: [{ userId, scores: [{ score, date }] }, ...]
 * Flattened into one list sorted by date ascending.
 */
function toScore(value) {
  if (value == null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

export function flattenHistory(payload) {
  const list = Array.isArray(payload) ? payload : payload ? [payload] : []
  const rows = []

  list.forEach((entry) => {
    if (!entry || typeof entry !== 'object') return
    const userId = entry.userId
    if (Array.isArray(entry.scores)) {
      entry.scores.forEach((item) => {
        if (!item || typeof item !== 'object') return
        rows.push({
          userId,
          score: toScore(item.score),
          date: item.date ?? '',
        })
      })
      return
    }
    if (entry.score != null || entry.date) {
      rows.push({
        userId,
        score: toScore(entry.score),
        date: entry.date ?? '',
      })
    }
  })

  return rows.sort((a, b) => {
    if (!a.date && !b.date) return 0
    if (!a.date) return 1
    if (!b.date) return -1
    return String(a.date).localeCompare(String(b.date))
  })
}
