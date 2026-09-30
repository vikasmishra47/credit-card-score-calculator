import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDate, formatScore } from '../utils/formatters'
import { SCORE_MAX, SCORE_MIN } from '../utils/scoreCategory'
import { useTheme } from '../hooks/useTheme'
import EmptyState from './EmptyState'

export default function HistoryChart({ rows }) {
  const { theme } = useTheme()
  const dark = theme === 'dark'
  const axis = dark ? '#cbd5e1' : '#475569'
  const grid = dark ? '#334155' : '#e2e8f0'

  if (!rows.length) {
    return <EmptyState title="No score history yet" message="Calculate a score for this user and it will show up here." />
  }

  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={grid} strokeDasharray="3 3" />
          <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fill: axis, fontSize: 12 }} tickMargin={8} />
          <YAxis
            domain={[SCORE_MIN, SCORE_MAX]}
            tick={{ fill: axis, fontSize: 12 }}
            width={44}
          />
          <Tooltip
            labelFormatter={(label) => formatDate(label)}
            formatter={(value) => [formatScore(value), 'Score']}
            contentStyle={{
              background: dark ? '#0f172a' : '#ffffff',
              border: `1px solid ${dark ? '#334155' : '#e2e8f0'}`,
              borderRadius: 12,
              color: dark ? '#e2e8f0' : '#0f172a',
            }}
          />
          <Line type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
