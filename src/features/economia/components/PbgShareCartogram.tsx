import { useEffect, useMemo, useRef, useState } from 'react'
import { provinceMapShortName, relativeLuminance } from '@/lib/map-labels'
import { cn } from '@/lib/utils'
import { useGeoMap } from '@/hooks/territorio/useGeo'
import { formatSharePct } from '@/features/economia/lib/pbg-provincias'
import {
  memoizedVabShareCartogram,
  provinceCentroidsFromGeo,
  type VabCartogramMacroRegion,
  type VabCartogramProvinceInput,
  type VabCartogramRegion,
} from '@/features/economia/lib/pbg-vab-cartogram'

const CELL = 8
const GAP = 1.15
const PITCH = CELL + GAP
const COMPACT_MAX_WIDTH = 480
const BIG_INSIDE_IDS = new Set(['02', '06', '14', '82'])

const REGION_BASE: Record<
  VabCartogramMacroRegion,
  { light: string; dark: string }
> = {
  noa: { light: '#9a704c', dark: '#d4a574' },
  nea: { light: '#b08958', dark: '#e0c090' },
  cuyo: { light: '#c4ae86', dark: '#e2d0a8' },
  pampeana: { light: '#cbb58a', dark: '#d4c09a' },
  patagonia: { light: '#2f7d76', dark: '#5eb8ae' },
  caba: { light: '#1a515a', dark: '#3d8f99' },
}

const REGION_PROVINCE_ORDER: Record<VabCartogramMacroRegion, readonly string[]> = {
  noa: ['38', '66', '90', '10', '46', '86'],
  nea: ['34', '22', '18', '54'],
  cuyo: ['70', '50', '74'],
  pampeana: ['14', '82', '30', '42', '06'],
  patagonia: ['58', '62', '26', '78', '94'],
  caba: ['02'],
}

interface PbgShareCartogramProps {
  provinces: readonly VabCartogramProvinceInput[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  formatValor: (value: number) => string
  className?: string
}

interface LabelLayout {
  id: string
  name: string
  share: string
  x: number
  y: number
  anchorX: number
  anchorY: number
  inline: boolean
  leader: boolean
  fill: string
}

function cellKey(col: number, row: number): string {
  return `${col},${row}`
}

function cellOrigin(col: number, row: number): { x: number; y: number } {
  return { x: col * PITCH, y: row * PITCH }
}

function cellCenter(col: number, row: number): { x: number; y: number } {
  return { x: col * PITCH + CELL / 2, y: row * PITCH + CELL / 2 }
}

function nearestCellToCentroid(region: VabCartogramRegion): { col: number; row: number } {
  let best = region.cells[0]!
  let bestD = Infinity
  for (const cell of region.cells) {
    const d =
      (cell.col - region.centroidCol) ** 2 + (cell.row - region.centroidRow) ** 2
    if (d < bestD) {
      bestD = d
      best = cell
    }
  }
  return best
}

function parseHex(color: string): [number, number, number] {
  const hex = color.replace('#', '')
  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ]
}

function shade(color: string, amount: number): string {
  const [r, g, b] = parseHex(color)
  const mix = (channel: number) =>
    Math.max(0, Math.min(255, Math.round(channel + amount)))
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`
}

function provinceFill(
  region: VabCartogramMacroRegion,
  provinceId: string,
  isDark: boolean,
): string {
  const base = REGION_BASE[region][isDark ? 'dark' : 'light']
  const order = REGION_PROVINCE_ORDER[region]
  const index = Math.max(0, order.indexOf(provinceId))
  const mid = (order.length - 1) / 2
  let step = Math.round((index - mid) * (isDark ? 11 : 14))
  if (provinceId === '42') step -= isDark ? 16 : 22
  if (provinceId === '06') step += isDark ? 10 : 12
  return shade(base, step)
}

function spreadColumn(labels: LabelLayout[], minGap: number): void {
  labels.sort((a, b) => a.y - b.y)
  for (let i = 1; i < labels.length; i++) {
    const prev = labels[i - 1]!
    const current = labels[i]!
    if (current.y < prev.y + minGap) current.y = prev.y + minGap
  }
  for (let i = labels.length - 2; i >= 0; i--) {
    const next = labels[i + 1]!
    const current = labels[i]!
    if (current.y > next.y - minGap) current.y = next.y - minGap
  }
}

export function PbgShareCartogram({
  provinces,
  selectedId: _selectedId,
  onSelect,
  formatValor,
  className,
}: PbgShareCartogramProps) {
  const geoQuery = useGeoMap('provincias')
  const wrapRef = useRef<HTMLDivElement>(null)
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [widthPx, setWidthPx] = useState(0)
  const [isDark, setIsDark] = useState(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark'),
  )
  const compact = widthPx > 0 ? widthPx < COMPACT_MAX_WIDTH : false

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const observer = new ResizeObserver(() => setWidthPx(wrap.clientWidth))
    observer.observe(wrap)
    setWidthPx(wrap.clientWidth)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const sync = () => setIsDark(root.classList.contains('dark'))
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  const layout = useMemo(() => {
    if (!geoQuery.data) return null
    return memoizedVabShareCartogram({
      provinces,
      centroids: provinceCentroidsFromGeo(geoQuery.data),
    })
  }, [geoQuery.data, provinces])

  const fills = useMemo(() => {
    const map = new Map<string, string>()
    if (!layout) return map
    for (const region of layout.regions) {
      map.set(region.id, provinceFill(region.macroRegion, region.id, isDark))
    }
    return map
  }, [isDark, layout])

  const owner = useMemo(() => {
    const map = new Map<string, string>()
    if (!layout) return map
    for (const cell of layout.cells) map.set(cellKey(cell.col, cell.row), cell.provinceId)
    return map
  }, [layout])

  const labels = useMemo<LabelLayout[]>(() => {
    if (!layout) return []
    const usedMaxCol = Math.max(...layout.cells.map((cell) => cell.col), 0)
    const usedMinCol = Math.min(...layout.cells.map((cell) => cell.col), 0)
    const leftX = usedMinCol * PITCH - (compact ? 8 : 14)
    const rightX = (usedMaxCol + 1) * PITCH + (compact ? 8 : 14)
    const out: LabelLayout[] = []
    for (const region of layout.regions) {
      const name = provinceMapShortName(region.id, region.nombre)
      const share = formatSharePct(region.share)
      const anchorCell = nearestCellToCentroid(region)
      const anchor = cellCenter(anchorCell.col, anchorCell.row)
      const fill = fills.get(region.id) ?? '#888888'
      const inside =
        region.inlineLabel && (!compact || BIG_INSIDE_IDS.has(region.id))
      if (inside) {
        out.push({
          id: region.id,
          name,
          share,
          x: anchor.x,
          y: anchor.y,
          anchorX: anchor.x,
          anchorY: anchor.y,
          inline: true,
          leader: false,
          fill,
        })
        continue
      }
      const placeRight = region.centroidCol >= (usedMinCol + usedMaxCol) / 2
      out.push({
        id: region.id,
        name,
        share,
        x: placeRight ? rightX : leftX,
        y: anchor.y,
        anchorX: anchor.x,
        anchorY: anchor.y,
        inline: false,
        leader: true,
        fill,
      })
    }
    const gap = compact ? 12 : 13
    spreadColumn(
      out.filter((label) => label.leader && label.x < label.anchorX),
      gap,
    )
    spreadColumn(
      out.filter((label) => label.leader && label.x >= label.anchorX),
      gap,
    )
    return out
  }, [compact, fills, layout])

  const hover = layout?.regions.find((region) => region.id === hoverId) ?? null

  if (geoQuery.isError) {
    return (
      <div
        ref={wrapRef}
        className="text-destructive flex h-64 items-center justify-center font-mono text-xs"
      >
        No se pudo cargar la geometría del cartograma
      </div>
    )
  }

  if (!layout) {
    return (
      <div
        ref={wrapRef}
        className="text-muted-foreground flex h-64 items-center justify-center font-mono text-xs"
      >
        Cargando cartograma…
      </div>
    )
  }

  const usedMinCol = Math.min(...layout.cells.map((cell) => cell.col), 0)
  const usedMaxCol = Math.max(...layout.cells.map((cell) => cell.col), 0)
  const usedMinRow = Math.min(...layout.cells.map((cell) => cell.row), 0)
  const usedMaxRow = Math.max(...layout.cells.map((cell) => cell.row), 0)
  const labelYs = labels.filter((label) => label.leader).map((label) => label.y)
  const padX = compact ? 86 : 108
  const padTop = Math.max(18, ...(labelYs.length ? [usedMinRow * PITCH - Math.min(...labelYs) + 10] : [18]))
  const padBottom = Math.max(
    18,
    ...(labelYs.length ? [Math.max(...labelYs) - (usedMaxRow * PITCH + CELL) + 10] : [18]),
  )
  const originX = usedMinCol * PITCH - padX
  const originY = usedMinRow * PITCH - padTop
  const width = (usedMaxCol - usedMinCol + 1) * PITCH + padX * 2
  const height = (usedMaxRow - usedMinRow + 1) * PITCH + padTop + padBottom
  const gapFill = isDark ? '#0b1220' : '#eef2f6'
  const outline = isDark ? 'rgba(248,250,252,0.92)' : 'rgba(15,23,42,0.82)'

  const borders: Array<{ x1: number; y1: number; x2: number; y2: number }> = []
  for (const cell of layout.cells) {
    const { x, y } = cellOrigin(cell.col, cell.row)
    const edges: Array<[number, number, number, number, number, number]> = [
      [0, -1, x, y, x + CELL, y],
      [0, 1, x, y + CELL, x + CELL, y + CELL],
      [-1, 0, x, y, x, y + CELL],
      [1, 0, x + CELL, y, x + CELL, y + CELL],
    ]
    for (const [dc, dr, x1, y1, x2, y2] of edges) {
      const neighbor = owner.get(cellKey(cell.col + dc, cell.row + dr))
      if (neighbor === cell.provinceId) continue
      borders.push({ x1, y1, x2, y2 })
    }
  }

  return (
    <div
      ref={wrapRef}
      className={cn('relative min-w-0 w-full overflow-x-hidden', className)}
    >
      <svg
        viewBox={`${originX} ${originY} ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Cartograma del peso de cada provincia en el valor agregado"
      >
        <rect x={originX} y={originY} width={width} height={height} fill={gapFill} />
        {layout.cells.map((cell) => {
          const { x, y } = cellOrigin(cell.col, cell.row)
          return (
            <rect
              key={`${cell.provinceId}-${cell.col}-${cell.row}`}
              x={x}
              y={y}
              width={CELL}
              height={CELL}
              fill={fills.get(cell.provinceId) ?? '#888888'}
              className="cursor-pointer"
              onMouseEnter={() => setHoverId(cell.provinceId)}
              onMouseLeave={() => setHoverId(null)}
              onClick={() => onSelect?.(cell.provinceId)}
            />
          )
        })}
        {borders.map((edge, index) => (
          <line
            key={`edge-${index}`}
            x1={edge.x1}
            y1={edge.y1}
            x2={edge.x2}
            y2={edge.y2}
            stroke={outline}
            strokeWidth={1.15}
            strokeLinecap="square"
            pointerEvents="none"
          />
        ))}
        {labels.map((label) => {
          const darkFill = relativeLuminance(label.fill) < 0.42
          const textFill = label.inline
            ? darkFill
              ? '#f8fafc'
              : '#1c1917'
            : isDark
              ? '#e2e8f0'
              : '#1e293b'
          const halo = label.inline
            ? darkFill
              ? 'rgba(15,23,42,0.55)'
              : 'rgba(255,255,255,0.78)'
            : 'none'
          return (
            <g key={`label-${label.id}`} pointerEvents="none">
              {label.leader ? (
                <line
                  x1={label.anchorX}
                  y1={label.anchorY}
                  x2={label.x}
                  y2={label.y}
                  stroke={isDark ? '#94a3b8' : '#64748b'}
                  strokeWidth={0.6}
                />
              ) : null}
              <text
                x={label.x}
                y={label.inline ? label.y - (compact ? 4 : 5) : label.y}
                textAnchor={
                  label.inline ? 'middle' : label.x >= label.anchorX ? 'start' : 'end'
                }
                dominantBaseline="middle"
                fill={textFill}
                fontFamily="IBM Plex Sans, sans-serif"
                stroke={halo}
                strokeWidth={label.inline ? 2.6 : 0}
                paintOrder="stroke"
              >
                <tspan
                  x={label.x}
                  fontSize={label.inline ? (compact ? 8 : 9) : compact ? 7 : 8}
                  fontWeight={label.inline ? 600 : 500}
                >
                  {label.inline ? label.name : `${label.name} ${label.share}`}
                </tspan>
                {label.inline ? (
                  <tspan
                    x={label.x}
                    dy={compact ? 10 : 12}
                    fontSize={compact ? 10 : 12}
                    fontWeight={700}
                  >
                    {label.share}
                  </tspan>
                ) : null}
              </text>
            </g>
          )
        })}
      </svg>
      {hover ? (
        <div
          className="border-border bg-popover text-popover-foreground pointer-events-none absolute top-2 right-2 z-10 rounded-sm border px-2 py-1.5 font-sans text-[11px] shadow-sm"
          role="status"
        >
          <div className="font-semibold">{hover.nombre}</div>
          <div>Participación: {formatSharePct(hover.share)}</div>
          <div>VAB: {formatValor(hover.valor)}</div>
        </div>
      ) : null}
    </div>
  )
}
