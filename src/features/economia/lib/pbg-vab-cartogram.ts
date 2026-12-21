import { withoutPolarFeatures } from '@/lib/choropleth'
import { featureCentroid } from '@/lib/map-labels'
import type { GeoFeatureCollection } from '@/types/geo'

export const VAB_CARTOGRAM_CELL_SHARE = 0.1
export const VAB_CARTOGRAM_COLS = 40
export const VAB_CARTOGRAM_ROWS = 52
export const VAB_CARTOGRAM_FOOTNOTE =
  'Cada cuadrado equivale a 0,1 % del valor agregado bruto total.'

const CABA_ID = '02'
const BUENOS_AIRES_ID = '06'
const LA_PAMPA_ID = '42'
const INLINE_LABEL_IDS = new Set(['02', '06', '14', '82'])

export type VabCartogramMacroRegion =
  | 'noa'
  | 'nea'
  | 'cuyo'
  | 'pampeana'
  | 'patagonia'
  | 'caba'

const PROVINCE_MACRO_REGION: Record<string, VabCartogramMacroRegion> = {
  '38': 'noa',
  '66': 'noa',
  '90': 'noa',
  '10': 'noa',
  '46': 'noa',
  '86': 'noa',
  '34': 'nea',
  '22': 'nea',
  '18': 'nea',
  '54': 'nea',
  '70': 'cuyo',
  '50': 'cuyo',
  '74': 'cuyo',
  '14': 'pampeana',
  '82': 'pampeana',
  '30': 'pampeana',
  '42': 'pampeana',
  '06': 'pampeana',
  '58': 'patagonia',
  '62': 'patagonia',
  '26': 'patagonia',
  '78': 'patagonia',
  '94': 'patagonia',
  '02': 'caba',
}

const ORTHO: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

const ARGENTINA_BOUNDS = {
  minLon: -73.6,
  maxLon: -53.5,
  minLat: -55.2,
  maxLat: -21.7,
  splitLat: -39.2,
}

export interface VabCartogramProvinceInput {
  id: string
  nombre: string
  share: number
  valor: number
}

export interface VabCartogramCell {
  col: number
  row: number
  provinceId: string
}

export interface VabCartogramRegion {
  id: string
  nombre: string
  share: number
  valor: number
  macroRegion: VabCartogramMacroRegion
  cells: Array<{ col: number; row: number }>
  centroidCol: number
  centroidRow: number
  inlineLabel: boolean
}

export interface VabCartogramLayout {
  cols: number
  rows: number
  cells: VabCartogramCell[]
  regions: VabCartogramRegion[]
}

interface Seed {
  id: string
  col: number
  row: number
  target: number
}

export function provinceMacroRegion(id: string): VabCartogramMacroRegion {
  return PROVINCE_MACRO_REGION[id] ?? 'pampeana'
}

function cellKey(col: number, row: number): string {
  return `${col},${row}`
}

function inBounds(col: number, row: number, cols: number, rows: number): boolean {
  return col >= 0 && row >= 0 && col < cols && row < rows
}

function dist2(col: number, row: number, seedCol: number, seedRow: number): number {
  const dx = col - seedCol
  const dy = row - seedRow
  return dx * dx + dy * dy
}

/** Mainland province centroids in WGS84, after dropping polar claim polygons. */
export function provinceCentroidsFromGeo(
  geo: GeoFeatureCollection,
): Map<string, [number, number]> {
  const out = new Map<string, [number, number]>()
  for (const feature of withoutPolarFeatures(geo.features)) {
    const centroid = featureCentroid(feature.geometry)
    if (!centroid) continue
    out.set(feature.properties.id, centroid)
  }
  return out
}

function latitudeUnit(lat: number): number {
  const { maxLat, splitLat, minLat } = ARGENTINA_BOUNDS
  if (lat >= splitLat) {
    return ((maxLat - lat) / (maxLat - splitLat)) * 0.7
  }
  return 0.7 + ((splitLat - lat) / (splitLat - minLat)) * 0.3
}

function projectToGrid(
  lon: number,
  lat: number,
  cols: number,
  rows: number,
): { col: number; row: number } {
  const lonSpan = Math.max(1e-6, ARGENTINA_BOUNDS.maxLon - ARGENTINA_BOUNDS.minLon)
  const col = Math.round(((lon - ARGENTINA_BOUNDS.minLon) / lonSpan) * (cols - 1))
  const row = Math.round(latitudeUnit(lat) * (rows - 1))
  return {
    col: Math.max(0, Math.min(cols - 1, col)),
    row: Math.max(0, Math.min(rows - 1, row)),
  }
}

function nearestFreeCell(
  occupied: Set<string>,
  cols: number,
  rows: number,
  fromCol: number,
  fromRow: number,
): { col: number; row: number } | null {
  let best: { col: number; row: number } | null = null
  let bestD = Infinity
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (occupied.has(cellKey(col, row))) continue
      const d = dist2(col, row, fromCol, fromRow)
      if (d < bestD) {
        bestD = d
        best = { col, row }
      }
    }
  }
  return best
}

function cellCountForShare(share: number): number {
  if (!Number.isFinite(share) || share <= 0) return 0
  return Math.max(1, Math.round(share / VAB_CARTOGRAM_CELL_SHARE))
}

function cellsAreConnected(cells: Array<{ col: number; row: number }>): boolean {
  if (cells.length <= 1) return true
  const keys = new Set(cells.map((cell) => cellKey(cell.col, cell.row)))
  const start = cells[0]!
  const seen = new Set<string>([cellKey(start.col, start.row)])
  const queue = [start]
  while (queue.length > 0) {
    const cell = queue.pop()!
    for (const [dc, dr] of ORTHO) {
      const key = cellKey(cell.col + dc, cell.row + dr)
      if (!keys.has(key) || seen.has(key)) continue
      seen.add(key)
      queue.push({ col: cell.col + dc, row: cell.row + dr })
    }
  }
  return seen.size === keys.size
}

function claimFrontierCell(
  owned: Array<{ col: number; row: number }>,
  occupied: Set<string>,
  cols: number,
  rows: number,
  seedCol: number,
  seedRow: number,
  circleRadius?: number,
): { col: number; row: number } | null {
  let best: { col: number; row: number } | null = null
  let bestScore = Infinity
  for (const cell of owned) {
    for (const [dc, dr] of ORTHO) {
      const col = cell.col + dc
      const row = cell.row + dr
      if (!inBounds(col, row, cols, rows)) continue
      if (occupied.has(cellKey(col, row))) continue
      let shared = 0
      for (const [nc, nr] of ORTHO) {
        if (owned.some((item) => item.col === col + nc && item.row === row + nr)) {
          shared += 1
        }
      }
      const radial = Math.sqrt(dist2(col, row, seedCol, seedRow))
      const circlePenalty =
        circleRadius != null && radial > circleRadius
          ? (radial - circleRadius) * 18
          : 0
      const compactWeight = circleRadius != null ? 0.35 : 1.8
      const score =
        dist2(col, row, seedCol, seedRow) - shared * compactWeight + circlePenalty
      if (score < bestScore) {
        bestScore = score
        best = { col, row }
      }
    }
  }
  return best
}

/**
 * Grow a geographic grid cartogram: one cell ≈ 0.1 % of total VAB.
 * Seeds sit on projected province centroids; CABA is nudged east of Buenos Aires.
 */
export function buildVabShareCartogram(args: {
  provinces: readonly VabCartogramProvinceInput[]
  centroids: Map<string, [number, number]>
  cols?: number
  rows?: number
}): VabCartogramLayout {
  const cols = args.cols ?? VAB_CARTOGRAM_COLS
  const rows = args.rows ?? VAB_CARTOGRAM_ROWS
  const usable = args.provinces.filter(
    (province) =>
      Number.isFinite(province.share) &&
      province.share > 0 &&
      args.centroids.has(province.id),
  )

  const seeds: Seed[] = usable.map((province) => {
    const centroid = args.centroids.get(province.id)!
    const projected = projectToGrid(centroid[0], centroid[1], cols, rows)
    return {
      id: province.id,
      col: projected.col,
      row: projected.row,
      target: cellCountForShare(province.share),
    }
  })

  const baSeed = seeds.find((seed) => seed.id === BUENOS_AIRES_ID)
  const cabaSeed = seeds.find((seed) => seed.id === CABA_ID)
  const pampaSeed = seeds.find((seed) => seed.id === LA_PAMPA_ID)
  const cabaRadius = cabaSeed
    ? Math.sqrt(cabaSeed.target / Math.PI) + 0.8
    : 0
  if (baSeed && cabaSeed) {
    cabaSeed.col = Math.max(
      Math.ceil(cabaRadius) + 1,
      cols - 1 - Math.round(cabaRadius * 0.85),
    )
    cabaSeed.row = Math.min(
      rows - Math.ceil(cabaRadius) - 1,
      Math.max(Math.ceil(cabaRadius) + 1, baSeed.row + 1),
    )
  }
  if (baSeed && pampaSeed) {
    pampaSeed.col = Math.max(2, baSeed.col - 11)
    pampaSeed.row = Math.max(1, baSeed.row - 2)
  }

  const occupied = new Set<string>()
  const owned = new Map<string, Array<{ col: number; row: number }>>()
  const ownerGrid = new Map<string, string>()

  const ownerAt = (col: number, row: number): string | null =>
    ownerGrid.get(cellKey(col, row)) ?? null

  const placeSeed = (seed: Seed): void => {
    let col = seed.col
    let row = seed.row
    if (occupied.has(cellKey(col, row))) {
      const free = nearestFreeCell(occupied, cols, rows, col, row)
      if (!free) return
      col = free.col
      row = free.row
    }
    seed.col = col
    seed.row = row
    occupied.add(cellKey(col, row))
    ownerGrid.set(cellKey(col, row), seed.id)
    owned.set(seed.id, [{ col, row }])
  }

  if (cabaSeed) placeSeed(cabaSeed)

  const pushOut = (blockedId: string, seedCol: number, seedRow: number): boolean => {
    const blockedCells = owned.get(blockedId)
    if (!blockedCells) return false
    let best:
      | {
          from: { col: number; row: number }
          neighborId: string
          escape: { col: number; row: number }
          d: number
        }
      | null = null
    for (const cell of blockedCells) {
      for (const [dc, dr] of ORTHO) {
        const nCol = cell.col + dc
        const nRow = cell.row + dr
        if (!inBounds(nCol, nRow, cols, rows)) continue
        const neighborId = ownerAt(nCol, nRow)
        if (!neighborId || neighborId === blockedId) continue
        if (neighborId === CABA_ID || neighborId === LA_PAMPA_ID) continue
        const neighborCells = owned.get(neighborId)
        if (!neighborCells) continue
        for (const other of neighborCells) {
          for (const [ec, er] of ORTHO) {
            const eCol = other.col + ec
            const eRow = other.row + er
            if (!inBounds(eCol, eRow, cols, rows)) continue
            if (occupied.has(cellKey(eCol, eRow))) continue
            const remaining = neighborCells.filter(
              (item) => item.col !== nCol || item.row !== nRow,
            )
            const moved = [...remaining, { col: eCol, row: eRow }]
            if (remaining.length > 0 && !cellsAreConnected(moved)) continue
            const d = dist2(nCol, nRow, seedCol, seedRow)
            if (!best || d < best.d) {
              best = {
                from: { col: nCol, row: nRow },
                neighborId,
                escape: { col: eCol, row: eRow },
                d,
              }
            }
          }
        }
      }
    }
    if (!best) return false
    const neighborCells = owned.get(best.neighborId)
    if (!neighborCells) return false
    const index = neighborCells.findIndex(
      (cell) => cell.col === best!.from.col && cell.row === best!.from.row,
    )
    if (index < 0) return false
    neighborCells[index] = best.escape
    occupied.delete(cellKey(best.from.col, best.from.row))
    occupied.add(cellKey(best.escape.col, best.escape.row))
    ownerGrid.delete(cellKey(best.from.col, best.from.row))
    ownerGrid.set(cellKey(best.escape.col, best.escape.row), best.neighborId)
    occupied.add(cellKey(best.from.col, best.from.row))
    blockedCells.push(best.from)
    ownerGrid.set(cellKey(best.from.col, best.from.row), blockedId)
    return true
  }

  const cabaOwned = owned.get(CABA_ID)
  const cabaTarget = seeds.find((seed) => seed.id === CABA_ID)
  if (cabaOwned && cabaTarget) {
    while (cabaOwned.length < cabaTarget.target) {
      const next = claimFrontierCell(
        cabaOwned,
        occupied,
        cols,
        rows,
        cabaTarget.col,
        cabaTarget.row,
        cabaRadius,
      )
      if (!next) break
      occupied.add(cellKey(next.col, next.row))
      cabaOwned.push(next)
      ownerGrid.set(cellKey(next.col, next.row), CABA_ID)
    }
  }

  if (pampaSeed) placeSeed(pampaSeed)
  const pampaOwned = owned.get(LA_PAMPA_ID)
  const pampaTarget = seeds.find((seed) => seed.id === LA_PAMPA_ID)
  if (pampaOwned && pampaTarget) {
    while (pampaOwned.length < pampaTarget.target) {
      const next = claimFrontierCell(
        pampaOwned,
        occupied,
        cols,
        rows,
        pampaTarget.col,
        pampaTarget.row,
      )
      if (!next) break
      occupied.add(cellKey(next.col, next.row))
      pampaOwned.push(next)
      ownerGrid.set(cellKey(next.col, next.row), LA_PAMPA_ID)
    }
  }

  const orderedSeeds = [...seeds]
    .filter((seed) => seed.id !== CABA_ID && seed.id !== LA_PAMPA_ID)
    .sort((a, b) => a.target - b.target)
  for (const seed of orderedSeeds) placeSeed(seed)

  const growOrder = [...seeds].sort((a, b) => a.target - b.target)
  let progressed = true
  let growGuard = 0
  while (progressed && growGuard < cols * rows * 6) {
    growGuard += 1
    progressed = false
    for (const seed of growOrder) {
      const cells = owned.get(seed.id)
      if (!cells || cells.length >= seed.target) continue
      const next = claimFrontierCell(cells, occupied, cols, rows, seed.col, seed.row)
      if (next) {
        occupied.add(cellKey(next.col, next.row))
        cells.push(next)
        ownerGrid.set(cellKey(next.col, next.row), seed.id)
        progressed = true
        continue
      }
      if (pushOut(seed.id, seed.col, seed.row)) progressed = true
    }
  }

  const hasSameOrthoNeighbor = (
    col: number,
    row: number,
    id: string,
  ): boolean => {
    for (const [dc, dr] of ORTHO) {
      if (ownerAt(col + dc, row + dr) === id) return true
    }
    return false
  }

  const frontierCells = (id: string): Array<{ col: number; row: number }> => {
    const cells = owned.get(id) ?? []
    return cells.filter((cell) => {
      for (const [dc, dr] of ORTHO) {
        if (ownerAt(cell.col + dc, cell.row + dr) !== id) return true
      }
      return false
    })
  }

  // Reattach isolated cells by swapping with the nearest frontier cell of the same province.
  for (const seed of seeds) {
    const cells = owned.get(seed.id)
    if (!cells || cells.length <= 1) continue
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i]!
      if (hasSameOrthoNeighbor(cell.col, cell.row, seed.id)) continue
      const frontiers = frontierCells(seed.id).filter(
        (item) => item.col !== cell.col || item.row !== cell.row,
      )
      let best: { col: number; row: number } | null = null
      let bestD = Infinity
      for (const frontier of frontiers) {
        for (const [dc, dr] of ORTHO) {
          const col = frontier.col + dc
          const row = frontier.row + dr
          if (!inBounds(col, row, cols, rows)) continue
          const occupant = ownerAt(col, row)
          if (!occupant || occupant === seed.id) continue
          const d = dist2(col, row, cell.col, cell.row)
          if (d < bestD) {
            bestD = d
            best = { col, row }
          }
        }
      }
      if (!best) continue
      const otherId = ownerAt(best.col, best.row)
      if (!otherId) continue
      const otherCells = owned.get(otherId)
      if (!otherCells) continue
      const otherIndex = otherCells.findIndex(
        (item) => item.col === best!.col && item.row === best!.row,
      )
      if (otherIndex < 0) continue
      const nextOwn = cells.map((item, index) =>
        index === i ? { col: best!.col, row: best!.row } : item,
      )
      const nextOther = otherCells.map((item, index) =>
        index === otherIndex ? { col: cell.col, row: cell.row } : item,
      )
      if (!cellsAreConnected(nextOwn) || !cellsAreConnected(nextOther)) continue
      cells[i] = { col: best.col, row: best.row }
      otherCells[otherIndex] = { col: cell.col, row: cell.row }
      ownerGrid.set(cellKey(cell.col, cell.row), otherId)
      ownerGrid.set(cellKey(best.col, best.row), seed.id)
    }
  }

  const tryTranslate = (id: string, dCol: number, dRow: number): boolean => {
    const cells = owned.get(id)
    if (!cells || cells.length === 0 || (dCol === 0 && dRow === 0)) return false
    const moving = new Set(cells.map((cell) => cellKey(cell.col, cell.row)))
    const dests: Array<{ col: number; row: number }> = []
    const hostIds = new Set<string>()
    for (const cell of cells) {
      const col = cell.col + dCol
      const row = cell.row + dRow
      if (!inBounds(col, row, cols, rows)) return false
      dests.push({ col, row })
      const occupant = ownerAt(col, row)
      if (!occupant || occupant === id || moving.has(cellKey(col, row))) continue
      hostIds.add(occupant)
    }
    if (hostIds.size > 1) return false
    const hostId = [...hostIds][0] ?? null
    const vacated = cells.filter(
      (cell) => !dests.some((dest) => dest.col === cell.col && dest.row === cell.row),
    )
    if (!hostId) {
      for (const dest of dests) {
        const occupant = ownerAt(dest.col, dest.row)
        if (occupant && occupant !== id) return false
      }
      for (const cell of cells) {
        occupied.delete(cellKey(cell.col, cell.row))
        ownerGrid.delete(cellKey(cell.col, cell.row))
      }
      owned.set(id, dests)
      for (const dest of dests) {
        occupied.add(cellKey(dest.col, dest.row))
        ownerGrid.set(cellKey(dest.col, dest.row), id)
      }
      return true
    }
    const hostCells = owned.get(hostId)
    if (!hostCells) return false
    const covered = dests.filter((dest) => ownerAt(dest.col, dest.row) === hostId)
    if (covered.length !== vacated.length) return false
    const nextHost = hostCells
      .filter(
        (cell) =>
          !covered.some((item) => item.col === cell.col && item.row === cell.row),
      )
      .concat(vacated)
    if (!cellsAreConnected(dests) || !cellsAreConnected(nextHost)) return false
    owned.set(id, dests)
    owned.set(hostId, nextHost)
    for (const cell of vacated) ownerGrid.set(cellKey(cell.col, cell.row), hostId)
    for (const cell of covered) ownerGrid.set(cellKey(cell.col, cell.row), id)
    for (const cell of cells) {
      if (!dests.some((dest) => dest.col === cell.col && dest.row === cell.row) &&
          !vacated.some((item) => item.col === cell.col && item.row === cell.row)) {
        ownerGrid.delete(cellKey(cell.col, cell.row))
      }
    }
    return true
  }

  const fillInteriorHoles = (): void => {
    let guard = 0
    let changed = true
    while (changed && guard < 120) {
      guard += 1
      changed = false
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          if (occupied.has(cellKey(col, row))) continue
          const neighborIds: string[] = []
          for (const [dc, dr] of ORTHO) {
            const id = ownerAt(col + dc, row + dr)
            if (id) neighborIds.push(id)
          }
          if (neighborIds.length < 3) continue
          const votes = new Map<string, number>()
          for (const id of neighborIds) votes.set(id, (votes.get(id) ?? 0) + 1)
          const ranked = [...votes.entries()].sort((a, b) => b[1] - a[1])
          let filled = false
          for (const [id] of ranked) {
            const cells = owned.get(id)
            if (!cells || cells.length <= 1) continue
            const candidates = cells
              .filter((cell) =>
                ORTHO.some(([dc, dr]) => {
                  const nCol = cell.col + dc
                  const nRow = cell.row + dr
                  if (nCol === col && nRow === row) return false
                  return !ownerAt(nCol, nRow)
                }),
              )
              .sort(
                (a, b) => dist2(b.col, b.row, col, row) - dist2(a.col, a.row, col, row),
              )
            for (const candidate of candidates) {
              const remaining = cells.filter(
                (item) => item.col !== candidate.col || item.row !== candidate.row,
              )
              const touchesHole = remaining.some(
                (item) => Math.abs(item.col - col) + Math.abs(item.row - row) === 1,
              )
              const next = [...remaining, { col, row }]
              if (!touchesHole || !cellsAreConnected(next)) continue
              const index = cells.findIndex(
                (item) => item.col === candidate.col && item.row === candidate.row,
              )
              if (index < 0) continue
              cells[index] = { col, row }
              occupied.delete(cellKey(candidate.col, candidate.row))
              ownerGrid.delete(cellKey(candidate.col, candidate.row))
              occupied.add(cellKey(col, row))
              ownerGrid.set(cellKey(col, row), id)
              filled = true
              changed = true
              break
            }
            if (filled) break
          }
        }
      }
    }
  }

  const occupiedComponents = (): string[][] => {
    const seen = new Set<string>()
    const groups: string[][] = []
    for (const start of occupied) {
      if (seen.has(start)) continue
      const group: string[] = []
      const queue = [start]
      seen.add(start)
      while (queue.length > 0) {
        const key = queue.pop()!
        group.push(key)
        const [col, row] = key.split(',').map(Number) as [number, number]
        for (const [dc, dr] of ORTHO) {
          const next = cellKey(col + dc, row + dr)
          if (!occupied.has(next) || seen.has(next)) continue
          seen.add(next)
          queue.push(next)
        }
      }
      groups.push(group)
    }
    return groups.sort((a, b) => b.length - a.length)
  }

  const translateIsland = (
    keys: string[],
    dCol: number,
    dRow: number,
  ): boolean => {
    if (dCol === 0 && dRow === 0) return false
    const moving = new Set(keys)
    const moves: Array<{
      id: string
      from: { col: number; row: number }
      to: { col: number; row: number }
    }> = []
    for (const key of keys) {
      const [col, row] = key.split(',').map(Number) as [number, number]
      const id = ownerGrid.get(key)
      if (!id) return false
      const to = { col: col + dCol, row: row + dRow }
      if (!inBounds(to.col, to.row, cols, rows)) return false
      const destKey = cellKey(to.col, to.row)
      if (occupied.has(destKey) && !moving.has(destKey)) return false
      moves.push({ id, from: { col, row }, to })
    }
    for (const move of moves) {
      occupied.delete(cellKey(move.from.col, move.from.row))
      ownerGrid.delete(cellKey(move.from.col, move.from.row))
    }
    for (const move of moves) {
      const cells = owned.get(move.id)
      const index = cells?.findIndex(
        (cell) => cell.col === move.from.col && cell.row === move.from.row,
      )
      if (!cells || index == null || index < 0) return false
      cells[index] = move.to
      occupied.add(cellKey(move.to.col, move.to.row))
      ownerGrid.set(cellKey(move.to.col, move.to.row), move.id)
    }
    return true
  }

  // Pull detached islands toward the main landmass until they touch.
  for (let step = 0; step < 20; step++) {
    const groups = occupiedComponents()
    if (groups.length <= 1) break
    const main = new Set(groups[0])
    let moved = false
    for (const group of groups.slice(1)) {
      let best: { col: number; row: number } | null = null
      let bestD = Infinity
      let from: { col: number; row: number } | null = null
      for (const key of group) {
        const [col, row] = key.split(',').map(Number) as [number, number]
        for (const mainKey of main) {
          const [mc, mr] = mainKey.split(',').map(Number) as [number, number]
          const d = dist2(col, row, mc, mr)
          if (d < bestD) {
            bestD = d
            best = { col: mc, row: mr }
            from = { col, row }
          }
        }
      }
      if (!best || !from) continue
      const dCol = Math.sign(best.col - from.col)
      const dRow = Math.sign(best.row - from.row)
      const attempts: Array<[number, number]> = []
      if (dCol !== 0 || dRow !== 0) attempts.push([dCol, dRow])
      if (dRow !== 0) attempts.push([0, dRow])
      if (dCol !== 0) attempts.push([dCol, 0])
      if (attempts.some(([dc, dr]) => translateIsland(group, dc, dr))) moved = true
    }
    if (!moved) break
  }

  // Keep La Pampa west of Buenos Aires instead of enclosed inside it.
  for (let step = 0; step < 16; step++) {
    const pampa = owned.get(LA_PAMPA_ID)
    const ba = owned.get(BUENOS_AIRES_ID)
    if (!pampa || !ba) break
    const pampaCx = pampa.reduce((sum, cell) => sum + cell.col, 0) / pampa.length
    const baMinC = Math.min(...ba.map((cell) => cell.col))
    const enclosed = pampa.every((cell) => {
      let baNeighbors = 0
      for (const [dc, dr] of ORTHO) {
        if (ownerAt(cell.col + dc, cell.row + dr) === BUENOS_AIRES_ID) baNeighbors += 1
      }
      return baNeighbors >= 2
    })
    if (!enclosed && pampaCx <= baMinC - 1) break
    if (!tryTranslate(LA_PAMPA_ID, -1, 0)) break
  }

  fillInteriorHoles()

  for (let step = 0; step < 10; step++) {
    const pampa = owned.get(LA_PAMPA_ID)
    if (!pampa) break
    const exposed = pampa.some((cell) =>
      ORTHO.some(([dc, dr]) => !ownerAt(cell.col + dc, cell.row + dr)),
    )
    if (exposed) break
    if (!tryTranslate(LA_PAMPA_ID, -1, 0)) break
  }

  for (let step = 0; step < 8; step++) {
    const caba = owned.get(CABA_ID)
    if (!caba) break
    const exposed = caba.some((cell) =>
      ORTHO.some(([dc, dr]) => !ownerAt(cell.col + dc, cell.row + dr)),
    )
    if (exposed) break
    if (!tryTranslate(CABA_ID, 1, 0)) break
  }

  const occupiedRows = new Set<number>()
  for (const cells of owned.values()) {
    for (const cell of cells) occupiedRows.add(cell.row)
  }
  const rowMap = new Map<number, number>()
  let nextRow = 0
  for (let row = 0; row < rows; row++) {
    if (!occupiedRows.has(row)) continue
    rowMap.set(row, nextRow)
    nextRow += 1
  }
  if (rowMap.size > 0 && rowMap.size < rows) {
    ownerGrid.clear()
    occupied.clear()
    for (const [id, cells] of owned) {
      for (const cell of cells) {
        cell.row = rowMap.get(cell.row) ?? cell.row
        occupied.add(cellKey(cell.col, cell.row))
        ownerGrid.set(cellKey(cell.col, cell.row), id)
      }
    }
    for (const seed of seeds) {
      seed.row = rowMap.get(seed.row) ?? seed.row
    }
  }

  fillInteriorHoles()

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (occupied.has(cellKey(col, row))) continue
      const adjacent: Array<{ id: string; col: number; row: number }> = []
      for (const [dc, dr] of ORTHO) {
        const id = ownerAt(col + dc, row + dr)
        if (id) adjacent.push({ id, col: col + dc, row: row + dr })
      }
      if (adjacent.length < 4) continue
      for (const item of adjacent) {
        const provinceCells = owned.get(item.id)
        if (!provinceCells || provinceCells.length <= 1) continue
        const remaining = provinceCells.filter(
          (cell) => cell.col !== item.col || cell.row !== item.row,
        )
        const stillTouches = remaining.some(
          (cell) => Math.abs(cell.col - col) + Math.abs(cell.row - row) === 1,
        )
        const opensOutside = ORTHO.some(([dc, dr]) => {
          const nCol = item.col + dc
          const nRow = item.row + dr
          if (nCol === col && nRow === row) return false
          return !ownerAt(nCol, nRow)
        })
        if (
          !stillTouches ||
          !opensOutside ||
          !cellsAreConnected([...remaining, { col, row }])
        ) {
          continue
        }
        const index = provinceCells.findIndex(
          (cell) => cell.col === item.col && cell.row === item.row,
        )
        if (index < 0) continue
        provinceCells[index] = { col, row }
        occupied.delete(cellKey(item.col, item.row))
        ownerGrid.delete(cellKey(item.col, item.row))
        occupied.add(cellKey(col, row))
        ownerGrid.set(cellKey(col, row), item.id)
        break
      }
    }
  }

  const byId = new Map(usable.map((province) => [province.id, province]))
  const regions: VabCartogramRegion[] = []
  const cells: VabCartogramCell[] = []
  for (const seed of seeds) {
    const province = byId.get(seed.id)
    const ownedCells = owned.get(seed.id) ?? []
    if (!province || ownedCells.length === 0) continue
    const centroidCol =
      ownedCells.reduce((sum, cell) => sum + cell.col, 0) / ownedCells.length
    const centroidRow =
      ownedCells.reduce((sum, cell) => sum + cell.row, 0) / ownedCells.length
    regions.push({
      id: province.id,
      nombre: province.nombre,
      share: province.share,
      valor: province.valor,
      macroRegion: provinceMacroRegion(province.id),
      cells: ownedCells,
      centroidCol,
      centroidRow,
      inlineLabel:
        INLINE_LABEL_IDS.has(province.id) || province.share >= 3,
    })
    for (const cell of ownedCells) {
      cells.push({ col: cell.col, row: cell.row, provinceId: province.id })
    }
  }

  const usedRows =
    cells.length === 0 ? rows : Math.max(...cells.map((cell) => cell.row)) + 1
  return { cols, rows: usedRows, cells, regions }
}

const layoutCache = new Map<string, VabCartogramLayout>()

function cacheKey(
  provinces: readonly VabCartogramProvinceInput[],
  centroids: Map<string, [number, number]>,
): string {
  const sharePart = provinces
    .map((province) => `${province.id}:${province.share.toFixed(4)}`)
    .sort()
    .join('|')
  const centroidPart = [...centroids.entries()]
    .map(([id, pair]) => `${id}:${pair[0].toFixed(3)},${pair[1].toFixed(3)}`)
    .sort()
    .join('|')
  return `v22:${sharePart}#${centroidPart}`
}

/** Memoized layout so year changes reuse a previous grid when inputs match. */
export function memoizedVabShareCartogram(args: {
  provinces: readonly VabCartogramProvinceInput[]
  centroids: Map<string, [number, number]>
}): VabCartogramLayout {
  const key = cacheKey(args.provinces, args.centroids)
  const cached = layoutCache.get(key)
  if (cached) return cached
  const layout = buildVabShareCartogram(args)
  layoutCache.set(key, layout)
  if (layoutCache.size > 24) {
    const first = layoutCache.keys().next().value
    if (first) layoutCache.delete(first)
  }
  return layout
}
