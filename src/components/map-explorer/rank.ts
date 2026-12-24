export function rankAmong(
  ranked: readonly { id: string }[],
  id: string | null | undefined,
): { rank: number; total: number } | null {
  if (!id) return null
  const index = ranked.findIndex((row) => row.id === id)
  if (index < 0) return null
  return { rank: index + 1, total: ranked.length }
}

export function formatRank(rank: { rank: number; total: number } | null): string {
  if (!rank) return '—'
  return `${rank.rank} de ${rank.total}`
}
