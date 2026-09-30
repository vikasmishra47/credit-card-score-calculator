const CATEGORIES = [
  { key: 'poor', label: 'Poor', tone: 'rose', min: 300, max: 579, hint: 'Under 580' },
  { key: 'fair', label: 'Fair', tone: 'amber', min: 580, max: 669, hint: '580–669' },
  { key: 'good', label: 'Good', tone: 'sky', min: 670, max: 739, hint: '670–739' },
  { key: 'very-good', label: 'Very Good', tone: 'indigo', min: 740, max: 799, hint: '740–799' },
  { key: 'excellent', label: 'Excellent', tone: 'emerald', min: 800, max: 850, hint: '800 and above' },
]

export const SCORE_MIN = 300
export const SCORE_MAX = 850

export function getScoreCategory(score) {
  const value = Number(score)
  if (!Number.isFinite(value)) return null
  if (value < 580) return CATEGORIES[0]
  if (value <= 669) return CATEGORIES[1]
  if (value <= 739) return CATEGORIES[2]
  if (value <= 799) return CATEGORIES[3]
  return CATEGORIES[4]
}

export function scorePercent(score) {
  const value = Number(score)
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, ((value - SCORE_MIN) / (SCORE_MAX - SCORE_MIN)) * 100))
}

export const GAUGE_COLORS = {
  rose: '#e11d48',
  amber: '#d97706',
  sky: '#0284c7',
  indigo: '#4f46e5',
  emerald: '#059669',
}
