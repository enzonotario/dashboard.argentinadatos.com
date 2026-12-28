import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CustomSeriesOption } from 'echarts/charts'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import { escapeHtml, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

const MONO = 'IBM Plex Mono, ui-monospace, monospace'

export type GapBarTone =
  'positive' | 'negative' | 'benchmark' | 'neutral' | 'series-1' | 'series-2' | 'series-3'

export interface GapBarItem {
  label: string
  /** Null is only supported by the `stacked` layout, which draws no bar for it. */
  value: number | null
  /** `stacked` layout: comparison value drawn as a tick on the track. */
  previous?: number | null
  /** `stacked` layout: text shown when `value` is null. */
  missingLabel?: string
  /** Preformatted note drawn in the right column, e.g. "+1,2 pp". */
  note?: string | null
  noteTone?: 'positive' | 'negative' | 'muted'
  barTone?: GapBarTone
  /** Extra tooltip lines under the label. */
  detail?: string
}

export interface GapBarReference {
  value: number
  label: string
}

interface GapBarChartProps {
  items: GapBarItem[]
  reference?: GapBarReference | null
  className?: string
  height?: number
  unit?: string
  ariaLabel?: string
  /**
   * `stacked` puts each label on its own line above a full-width bar, so long
   * category names wrap instead of being truncated.
   */
  layout?: 'inline' | 'stacked'
  /** `stacked` layout: value formatter (unit included). */
  valueFormatter?: (value: number) => string
  /** `stacked` layout: x-axis tick formatter. */
  axisFormatter?: (value: number) => string
  /** `stacked` layout: color bars by sign around zero. */
  diverging?: boolean
}

interface GridRect {
  x: number
  y: number
  width: number
  height: number
}

function withAlpha(color: string, alpha: number): string {
  const match = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/)
  if (!match) return color
  return `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${alpha})`
}

function textWidth(text: string, size = 10): number {
  return text.length * size * 0.62
}

const STACKED_LINE = 13
const STACKED_BAR_AREA = 20
const STACKED_AXIS = 22
const STACKED_PAD_X = 8

/** Greedy word wrap for the monospace chart font. */
function wrapLabel(text: string, maxChars: number): string[] {
  const limit = Math.max(8, maxChars)
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    if (!line) line = word
    else if (line.length + 1 + word.length <= limit) line = `${line} ${word}`
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines
}

function StackedGapBarChart({
  items,
  className,
  height,
  unit = '%',
  ariaLabel,
  valueFormatter,
  axisFormatter,
  diverging = false,
}: GapBarChartProps) {
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)
  const containerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => setWidth(Math.round(el.getBoundingClientRect().width))
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const model = useMemo(() => {
    const fmt =
      valueFormatter ??
      ((n: number) =>
        `${formatNumber(n, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}${unit}`)
    const inner = Math.max(160, (width || 320) - STACKED_PAD_X * 2)
    const rows = items.map((item) => {
      const valueText =
        item.value == null ? (item.missingLabel ?? 'no dato') : fmt(item.value)
      const noteText = item.value == null ? '' : (item.note ?? '')
      const rightWidth =
        textWidth(valueText) + (noteText ? textWidth(noteText) + 8 : 0) + 12
      const maxChars = Math.floor((inner - rightWidth) / textWidth('x'))
      return { item, valueText, noteText, lines: wrapLabel(item.label, maxChars) }
    })
    const maxLines = Math.max(1, ...rows.map((row) => row.lines.length))
    const labelWidth = Math.max(0, ...items.map((item) => textWidth(item.label))) + 16
    const noteWidth = Math.max(0, ...rows.map((row) => textWidth(row.noteText)))
    const valueWidth = Math.max(0, ...rows.map((row) => textWidth(row.valueText)))
    const sideWidth = valueWidth + (noteWidth > 0 ? noteWidth + 10 : 0) + 16
    // On wide charts, keep label, bar and value on one line when nothing truncates.
    const wide = width >= 760 && labelWidth + sideWidth <= width * 0.5
    const rowHeight = wide ? 26 : maxLines * STACKED_LINE + STACKED_BAR_AREA
    return { fmt, rows, rowHeight, wide, labelWidth, sideWidth, noteWidth }
  }, [items, unit, valueFormatter, width])

  const resolvedHeight = height ?? model.rows.length * model.rowHeight + STACKED_AXIS + 4

  const option = useMemo<EChartsOption>(() => {
    if (items.length === 0) return {}
    const { fmt, rows } = model
    const axisFmt =
      axisFormatter ?? ((n: number) => formatNumber(n, { maximumFractionDigits: 1 }))
    const domain = items.flatMap((item) =>
      [item.value, item.previous].filter(
        (value): value is number => value != null && Number.isFinite(value),
      ),
    )
    const rawMin = Math.min(0, ...domain)
    const rawMax = Math.max(0, ...domain)
    const span = Math.max(rawMax - rawMin, 1)
    const xMin = rawMin < 0 ? rawMin - span * 0.04 : 0
    const xMax = rawMax + span * 0.04

    const toneColor = (item: GapBarItem): string => {
      if (diverging) return (item.value ?? 0) < 0 ? tokens.negative : tokens.positive
      if (item.barTone === 'positive') return tokens.positive
      if (item.barTone === 'negative') return tokens.negative
      if (item.barTone === 'benchmark' || item.barTone === 'series-2')
        return tokens.chart3
      if (item.barTone === 'series-3') return tokens.chart5
      return tokens.chart1
    }

    const renderItem: NonNullable<CustomSeriesOption['renderItem']> = (params, api) => {
      const row = rows[params.dataIndex]
      if (!row) return null
      const { item } = row
      const grid = params.coordSys as unknown as GridRect
      const size = api.size?.([0, 1])
      const band = Array.isArray(size) ? Number(size[1]) : model.rowHeight
      const zero = api.coord([0, params.dataIndex])
      const x0 = zero[0] ?? grid.x
      const center = zero[1] ?? 0
      const { wide, noteWidth } = model
      const top = wide ? center - STACKED_LINE / 2 : center - band / 2 + 3
      const barY = wide ? center : top + row.lines.length * STACKED_LINE + 6
      const right = wide ? api.getWidth() - STACKED_PAD_X : grid.x + grid.width
      const font = api.font({ fontSize: 10, fontFamily: MONO })
      const children: object[] = []

      children.push({
        type: 'rect',
        shape: {
          x: wide ? 0 : grid.x,
          y: center - band / 2,
          width: wide ? api.getWidth() : grid.width,
          height: band,
        },
        style: { fill: 'rgba(0, 0, 0, 0)' },
      })
      children.push({
        type: 'text',
        silent: true,
        style: {
          text: wide ? item.label : row.lines.join('\n'),
          x: wide ? STACKED_PAD_X : grid.x,
          y: top,
          fill: tokens.foreground,
          align: 'left',
          verticalAlign: 'top',
          font,
          lineHeight: STACKED_LINE,
        },
      })
      if (row.noteText) {
        children.push({
          type: 'text',
          silent: true,
          style: {
            text: row.noteText,
            x: right,
            y: top,
            fill:
              item.noteTone === 'positive'
                ? tokens.positive
                : item.noteTone === 'negative'
                  ? tokens.negative
                  : tokens.muted,
            align: 'right',
            verticalAlign: 'top',
            font: api.font({ fontSize: 10, fontWeight: 600, fontFamily: MONO }),
            lineHeight: STACKED_LINE,
          },
        })
      }
      children.push({
        type: 'text',
        silent: true,
        style: {
          text: row.valueText,
          x: wide
            ? right - (noteWidth > 0 ? noteWidth + 10 : 0)
            : row.noteText
              ? right - textWidth(row.noteText) - 8
              : right,
          y: top,
          fill: item.value == null ? tokens.muted : tokens.foreground,
          align: 'right',
          verticalAlign: 'top',
          font: api.font({ fontSize: 10, fontWeight: 600, fontFamily: MONO }),
          lineHeight: STACKED_LINE,
        },
      })
      children.push({
        type: 'rect',
        silent: true,
        shape: { x: grid.x, y: barY - 4, width: grid.width, height: 8, r: 2 },
        style: { fill: withAlpha(tokens.muted, 0.14) },
      })
      if (item.value != null && item.value !== 0) {
        const x1 = api.coord([item.value, params.dataIndex])[0] ?? x0
        children.push({
          type: 'rect',
          silent: true,
          shape: {
            x: Math.min(x0, x1),
            y: barY - 4,
            width: Math.max(Math.abs(x1 - x0), 1.5),
            height: 8,
            r: 2,
          },
          style: { fill: toneColor(item) },
        })
      }
      if (diverging && xMin < 0) {
        children.push({
          type: 'line',
          silent: true,
          shape: { x1: x0, y1: barY - 6, x2: x0, y2: barY + 6 },
          style: { stroke: tokens.muted, lineWidth: 1 },
        })
      }
      if (item.value != null && item.previous != null) {
        const xp = api.coord([item.previous, params.dataIndex])[0] ?? x0
        children.push({
          type: 'rect',
          silent: true,
          shape: { x: xp - 1, y: barY - 6, width: 2, height: 12 },
          style: { fill: tokens.foreground, stroke: tokens.popover, lineWidth: 1 },
        })
      }
      return {
        type: 'group',
        children,
      } as ReturnType<NonNullable<CustomSeriesOption['renderItem']>>
    }

    return {
      animation: false,
      grid: {
        left: model.wide ? STACKED_PAD_X + model.labelWidth : STACKED_PAD_X,
        right: model.wide ? STACKED_PAD_X + model.sideWidth : STACKED_PAD_X,
        top: 2,
        bottom: STACKED_AXIS,
      },
      tooltip: {
        trigger: 'item',
        confine: true,
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: { color: tokens.foreground, fontSize: 11, fontFamily: MONO },
        extraCssText: 'max-width: 280px; white-space: normal;',
        formatter: (raw) => {
          const param = Array.isArray(raw) ? raw[0] : raw
          const index =
            param && typeof param === 'object' && 'dataIndex' in param
              ? Number(param.dataIndex)
              : NaN
          const item = items[index]
          if (!item) return ''
          const lines = [item.label]
          lines.push(
            item.value == null ? (item.missingLabel ?? 'no dato') : fmt(item.value),
          )
          if (item.note && item.value != null) lines.push(item.note)
          if (item.detail) lines.push(...item.detail.split('\n'))
          return lines.map(escapeHtml).join('<br/>')
        },
      },
      xAxis: {
        type: 'value',
        min: xMin,
        max: xMax,
        splitNumber: width > 0 && width < 420 ? 3 : 5,
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: MONO,
          hideOverlap: true,
          showMaxLabel: false,
          showMinLabel: xMin === 0,
          formatter: (value: number) => axisFmt(value),
        },
        axisLine: { show: true, lineStyle: { color: tokens.border } },
        axisTick: { show: false },
        splitLine: { show: false },
      },
      yAxis: {
        type: 'category',
        data: items.map((_, index) => String(index)),
        inverse: true,
        show: false,
      },
      series: [
        {
          type: 'custom',
          coordinateSystem: 'cartesian2d',
          clip: false,
          renderItem,
          data: items.map((item, index) => [index, item.value ?? 0]),
          encode: { x: 1, y: 0 },
          tooltip: { show: true },
        },
      ],
    }
  }, [axisFormatter, diverging, items, model, tokens, width])

  const summary =
    ariaLabel ??
    model.rows
      .map((row) => `${row.item.label} ${row.valueText} ${row.noteText}`.trim())
      .join('; ')

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={summary || undefined}
      className={cn('w-full min-w-0', className)}
    >
      <ReactEChartsCore
        theme={chartTheme}
        echarts={echarts}
        option={option}
        notMerge
        lazyUpdate
        className="w-full"
        style={{ height: resolvedHeight }}
      />
    </div>
  )
}

export function GapBarChart(props: GapBarChartProps) {
  if (props.layout === 'stacked') return <StackedGapBarChart {...props} />
  return <InlineGapBarChart {...props} />
}

function InlineGapBarChart({
  items: rawItems,
  reference = null,
  className,
  height,
  unit = '%',
  ariaLabel,
}: GapBarChartProps) {
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)
  const items = useMemo(
    () =>
      rawItems.filter(
        (item): item is GapBarItem & { value: number } => item.value != null,
      ),
    [rawItems],
  )
  const resolvedHeight = height ?? Math.max(168, items.length * 34 + 36)

  const option = useMemo<EChartsOption>(() => {
    if (items.length === 0) return {}

    const fmt = (n: number) =>
      formatNumber(n, { maximumFractionDigits: 1, minimumFractionDigits: 1 })
    const positive = tokens.positive
    const negative = tokens.negative
    const muted = tokens.muted
    const foreground = tokens.foreground
    const benchmark = tokens.chart3
    const seriesColors = [tokens.chart1, tokens.chart3, tokens.chart5]

    const toneColor = (tone: GapBarTone | undefined): string => {
      if (tone === 'positive') return positive
      if (tone === 'negative') return negative
      if (tone === 'benchmark') return benchmark
      if (tone === 'series-2') return seriesColors[1]!
      if (tone === 'series-3') return seriesColors[2]!
      if (tone === 'series-1') return seriesColors[0]!
      return seriesColors[0]!
    }

    const noteColor = (tone: GapBarItem['noteTone']): string => {
      if (tone === 'positive') return positive
      if (tone === 'negative') return negative
      return muted
    }

    const domain = items.map((item) => item.value)
    if (reference && Number.isFinite(reference.value)) domain.push(reference.value)
    const rawMin = Math.min(0, ...domain)
    const rawMax = Math.max(...domain)
    const span = Math.max(rawMax - rawMin, 1)
    const xMin = rawMin < 0 ? rawMin - span * 0.04 : 0
    const xMax = rawMax + span * 0.06

    const longestLabel = items.reduce((max, item) => Math.max(max, item.label.length), 0)
    const gridLeft = Math.min(148, Math.max(84, Math.ceil(longestLabel * 6.3 + 16)))
    let gridRight = 72
    for (const item of items) {
      const valueText = `${fmt(item.value)}${unit}`
      const note = item.note ?? ''
      const width = textWidth(valueText) + (note ? textWidth(note) + 8 : 0) + 16
      if (width > gridRight) gridRight = width
    }
    gridRight = Math.min(168, Math.ceil(gridRight))

    const renderItem: NonNullable<CustomSeriesOption['renderItem']> = (params, api) => {
      const item = items[params.dataIndex]
      if (!item) return null
      const start = api.coord([xMin < 0 ? 0 : xMin, params.dataIndex])
      const end = api.coord([item.value, params.dataIndex])
      if (start.length < 2 || end.length < 2) return null

      const grid = params.coordSys as unknown as GridRect
      const size = api.size?.([0, 1])
      const band = Array.isArray(size) ? Number(size[1]) : 28
      const y = start[1] ?? 0
      const trackH = Math.min(16, Math.max(8, band * 0.5))
      const barH = Math.min(10, trackH * 0.7)
      const x0 = start[0] ?? 0
      const x1 = end[0] ?? 0
      const barX = Math.min(x0, x1)
      const barW = Math.max(Math.abs(x1 - x0), item.value === 0 ? 0 : 1.5)
      const children: object[] = []

      if (Number.isFinite(grid.x) && Number.isFinite(grid.width)) {
        children.push({
          type: 'rect',
          silent: true,
          shape: {
            x: grid.x,
            y: y - trackH / 2,
            width: grid.width,
            height: trackH,
            r: 2,
          },
          style: { fill: withAlpha(muted, 0.14) },
        })
      }

      if (barW > 0) {
        children.push({
          type: 'rect',
          silent: true,
          shape: { x: barX, y: y - barH / 2, width: barW, height: barH, r: 2 },
          style: { fill: toneColor(item.barTone) },
        })
      }

      const valueText = `${fmt(item.value)}${unit}`
      const labelX = grid.x + grid.width + 8
      children.push({
        type: 'text',
        silent: true,
        style: {
          text: valueText,
          x: labelX,
          y,
          fill: foreground,
          align: 'left',
          verticalAlign: 'middle',
          font: api.font({ fontSize: 10, fontFamily: MONO }),
        },
      })

      if (item.note) {
        children.push({
          type: 'text',
          silent: true,
          style: {
            text: item.note,
            x: labelX + textWidth(valueText) + 6,
            y,
            fill: noteColor(item.noteTone),
            align: 'left',
            verticalAlign: 'middle',
            font: api.font({ fontSize: 10, fontWeight: 600, fontFamily: MONO }),
          },
        })
      }

      return {
        type: 'group',
        children,
      } as ReturnType<NonNullable<CustomSeriesOption['renderItem']>>
    }

    const renderReference: NonNullable<CustomSeriesOption['renderItem']> = (
      params,
      api,
    ) => {
      if (!reference || !Number.isFinite(reference.value)) return null
      const point = api.coord([reference.value, 0])
      if (point.length < 2) return null
      const grid = params.coordSys as unknown as GridRect
      const x = point[0] ?? 0
      if (
        !Number.isFinite(x) ||
        !Number.isFinite(grid.y) ||
        !Number.isFinite(grid.height)
      ) {
        return null
      }

      const label = reference.label
      const labelW = textWidth(label, 10)
      const canvasW = api.getWidth()
      let textX = x - labelW / 2
      textX = Math.max(4, Math.min(textX, canvasW - labelW - 4))

      return {
        type: 'group',
        children: [
          {
            type: 'line',
            silent: true,
            shape: { x1: x, y1: grid.y, x2: x, y2: grid.y + grid.height },
            style: { stroke: foreground, lineWidth: 1, lineDash: [3, 3] },
          },
          {
            type: 'text',
            silent: true,
            style: {
              text: label,
              x: textX,
              y: 2,
              fill: muted,
              align: 'left',
              verticalAlign: 'top',
              font: api.font({ fontSize: 10, fontFamily: MONO }),
            },
          },
        ],
      } as ReturnType<NonNullable<CustomSeriesOption['renderItem']>>
    }

    return {
      animation: false,
      grid: { left: gridLeft, right: gridRight, top: 18, bottom: 22 },
      tooltip: {
        trigger: 'item',
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 11,
          fontFamily: MONO,
        },
        formatter: (raw) => {
          const param = Array.isArray(raw) ? raw[0] : raw
          const index =
            param && typeof param === 'object' && 'dataIndex' in param
              ? Number(param.dataIndex)
              : NaN
          const item = items[index]
          if (!item) return ''
          const lines = [item.label]
          if (item.detail) lines.push(item.detail)
          lines.push(`${fmt(item.value)}${unit}`)
          if (item.note) lines.push(item.note)
          return lines.join('<br/>')
        },
      },
      xAxis: {
        type: 'value',
        min: xMin,
        max: xMax,
        axisLabel: {
          color: muted,
          fontSize: 10,
          fontFamily: MONO,
          hideOverlap: true,
          showMaxLabel: false,
          formatter: (value: number) => fmt(value),
        },
        splitNumber: 4,
        axisLine: { lineStyle: { color: tokens.border } },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.55 } },
      },
      yAxis: {
        type: 'category',
        data: items.map((item) => item.label),
        inverse: true,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: foreground,
          fontSize: 10,
          fontFamily: MONO,
          fontWeight: 500,
          width: gridLeft - 12,
          overflow: 'truncate',
        },
      },
      series: [
        {
          type: 'custom',
          coordinateSystem: 'cartesian2d',
          clip: false,
          renderItem,
          data: items.map((item, index) => [index, item.value]),
          encode: { x: 1, y: 0 },
          tooltip: { show: true },
        },
        {
          type: 'custom',
          coordinateSystem: 'cartesian2d',
          clip: false,
          silent: true,
          renderItem: renderReference,
          data: reference ? [[reference.value, 0]] : [],
          encode: { x: 0, y: 1 },
          tooltip: { show: false },
        },
      ],
    }
  }, [items, reference, tokens, unit])

  const summary =
    ariaLabel ??
    items
      .map((item) =>
        `${item.label} ${formatNumber(item.value)}${unit} ${item.note ?? ''}`.trim(),
      )
      .join('; ')

  return (
    <div role="img" aria-label={summary || undefined}>
      <ReactEChartsCore
        theme={chartTheme}
        echarts={echarts}
        option={option}
        notMerge
        lazyUpdate
        className={cn('w-full', className)}
        style={{ height: resolvedHeight }}
      />
    </div>
  )
}
