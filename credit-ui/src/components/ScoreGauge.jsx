import ScoreBadge from './ScoreBadge'
import { formatScore } from '../utils/formatters'
import { GAUGE_COLORS, SCORE_MAX, SCORE_MIN, getScoreCategory, scorePercent } from '../utils/scoreCategory'

export default function ScoreGauge({ score }) {
  const numeric = Number(score)
  const valid = Number.isFinite(numeric)
  const ratio = scorePercent(valid ? numeric : null) / 100
  const category = getScoreCategory(valid ? numeric : null)
  const stroke = category ? GAUGE_COLORS[category.tone] : '#94a3b8'
  const label = valid ? `Credit score ${formatScore(numeric)}, ${category ? category.label : 'uncategorized'}` : 'No credit score'

  return (
    <figure className="mx-auto w-full max-w-xs" aria-label={label}>
      <svg viewBox="0 0 220 132" className="w-full" role="img">
        <title>{label}</title>
        <path
          d="M20 112 A90 90 0 0 1 200 112"
          fill="none"
          stroke="currentColor"
          strokeWidth="16"
          strokeLinecap="round"
          className="text-slate-200 dark:text-slate-700"
        />
        <path
          d="M20 112 A90 90 0 0 1 200 112"
          fill="none"
          stroke={stroke}
          strokeWidth="16"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray={`${ratio * 100} 100`}
        />
        <text x="20" y="128" className="fill-slate-400 text-[11px] dark:fill-slate-500">
          {SCORE_MIN}
        </text>
        <text x="200" y="128" textAnchor="end" className="fill-slate-400 text-[11px] dark:fill-slate-500">
          {SCORE_MAX}
        </text>
        <text
          x="110"
          y="102"
          textAnchor="middle"
          className="fill-slate-900 text-[32px] font-semibold dark:fill-white"
        >
          {valid ? formatScore(numeric) : '—'}
        </text>
      </svg>
      <figcaption className="-mt-1 flex justify-center">
        <ScoreBadge score={valid ? numeric : null} />
      </figcaption>
    </figure>
  )
}
