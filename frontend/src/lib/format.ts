export function formatScore(value: number | null | undefined, decimals = 2): string {
  if (value == null || !Number.isFinite(value)) return "—"
  return Number(value.toFixed(decimals)).toString()
}

export function formatPercent(value: number | null | undefined, decimals = 2): string {
  return `${formatScore(value, decimals)}%`
}
