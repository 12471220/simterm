export function formatUtc8(unixSeconds: number) {
  const date = new Date((unixSeconds + 8 * 3600) * 1000)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 19).replace('T', ' ')
}
