import EmptyState from './EmptyState'
import ScoreBadge from './ScoreBadge'
import { formatDate, formatScore } from '../utils/formatters'
import { GAUGE_COLORS, getScoreCategory, scorePercent } from '../utils/scoreCategory'

export default function HistoryTable({ rows }) {
  if (!rows.length) {
    return <EmptyState title="No score history yet" message="Records for the selected user will appear in this table." />
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <caption className="sr-only">Score history for the selected user</caption>
        <thead className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
          <tr className="border-b border-slate-200 dark:border-slate-800">
            <th scope="col" className="px-3 py-3 font-medium">Date</th>
            <th scope="col" className="px-3 py-3 font-medium">Score</th>
            <th scope="col" className="px-3 py-3 font-medium">Range</th>
            <th scope="col" className="px-3 py-3 font-medium">Category</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const category = getScoreCategory(row.score)
            const width = scorePercent(row.score)
            const color = category ? GAUGE_COLORS[category.tone] : '#94a3b8'
            return (
              <tr key={`${row.date}-${row.score}-${index}`} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                <td className="whitespace-nowrap px-3 py-3 text-slate-700 dark:text-slate-200">{formatDate(row.date)}</td>
                <td className="px-3 py-3 font-semibold text-slate-900 dark:text-white">{formatScore(row.score)}</td>
                <td className="min-w-40 px-3 py-3">
                  <div
                    className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                    aria-hidden="true"
                  >
                    <div className="h-full rounded-full" style={{ width: `${width}%`, backgroundColor: color }} />
                  </div>
                </td>
                <td className="px-3 py-3">
                  <ScoreBadge score={row.score} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
