export function ActivityChart({ overview }) {
  const activity = overview?.activityByDay || []
  const from = overview?.range?.from ? new Date(overview.range.from) : null
  const to = overview?.range?.to
    ? new Date(overview.range.to)
    : activity.length
      ? new Date(`${activity[activity.length - 1].date}T00:00:00Z`)
      : null
  let days = []
  if (from && to && !Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime())) {
    const total = Math.max(1, Math.floor((Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate()) - Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate())) / 86400000) + 1)
    const startOffset = Math.max(0, total - 60)
    days = Array.from({ length: Math.min(total, 60) }, (_, index) => {
      const date = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() + startOffset + index))
      return date.toISOString().slice(0, 10)
    })
  } else {
    days = activity.map((item) => item.date)
  }

  const activityByDate = new Map(activity.map((item) => [item.date, item.submissions]))
  const values = days.map((date) => activityByDate.get(date) || 0)
  const max = Math.max(1, ...values)
  const width = 760
  const height = 228
  const left = 38
  const right = 14
  const top = 18
  const bottom = 30
  const plotWidth = width - left - right
  const plotHeight = height - top - bottom
  const points = values.map((value, index) => ({
    x: left + (values.length > 1 ? index / (values.length - 1) : 0.5) * plotWidth,
    y: top + plotHeight - (value / max) * plotHeight,
    value,
    date: days[index],
  }))
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ')
  const area = points.length
    ? `${line} L ${points[points.length - 1].x} ${top + plotHeight} L ${points[0].x} ${top + plotHeight} Z`
    : ''
  const labels = points.length > 1 ? [points[0], points[Math.floor((points.length - 1) / 2)], points[points.length - 1]] : points

  return (
    <div className="activity-chart">
      {points.length ? (
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Daily submission activity">
          <defs>
            <linearGradient id="activity-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#8b9cff" stopOpacity=".34" />
              <stop offset="100%" stopColor="#8b9cff" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map((fraction) => {
            const y = top + plotHeight * fraction
            const value = Math.round(max * (1 - fraction))
            return <g key={fraction}><line x1={left} x2={width - right} y1={y} y2={y} className="chart-gridline" /><text x={left - 10} y={y + 4} textAnchor="end" className="chart-axis-label">{value}</text></g>
          })}
          <path d={area} className="activity-area" />
          <path d={line} className="activity-line" />
          {points.map((point) => (
            <circle key={point.date} cx={point.x} cy={point.y} r="3" className="activity-point">
              <title>{point.date}: {point.value} submissions</title>
            </circle>
          ))}
          {labels.map((point) => (
            <text key={`label-${point.date}`} x={point.x} y={height - 7} textAnchor="middle" className="chart-axis-label">
              {new Date(`${point.date}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })}
            </text>
          ))}
        </svg>
      ) : <div className="chart-empty">Activity will appear here once rankings are submitted.</div>}
    </div>
  )
}

