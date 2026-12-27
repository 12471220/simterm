function utc8Date(unixSeconds: number) {
  const date = new Date((unixSeconds + 8 * 3600) * 1000)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatUtc8(unixSeconds: number) {
  return utc8Date(unixSeconds)?.toISOString().slice(0, 19).replace('T', ' ') ?? ''
}

export function formatLoginTime(unixSeconds: number) {
  const date = utc8Date(unixSeconds)
  if (!date) return ''
  // Convert "Sun, 27 Dec 2026 01:09:38 GMT" to the Unix login format.
  const [weekday, day, month, year, time] = date.toUTCString().split(' ')
  return `${weekday.slice(0, 3)} ${month} ${day.replace(/^0/, ' ')} ${time} ${year}`
}
