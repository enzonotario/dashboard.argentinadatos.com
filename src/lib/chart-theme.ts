import { useEffect, useMemo, useState } from 'react'

/**
 * Resolve a CSS color (including `oklch(...)`, `color-mix`, vars) to an
 * ECharts-safe rgb()/rgba() string. ECharts cannot parse oklch.
 * Uses a 1×1 canvas paint — modern Chrome may keep oklch in getComputedStyle.
 */
export function resolveCssColor(input: string, fallback = '#888888'): string {
  const raw = input.trim()
  if (!raw) return fallback
  if (typeof document === 'undefined') {
    return raw.startsWith('oklch') || raw.startsWith('color') ? fallback : raw
  }
  // Already a classic absolute color — pass through.
  if (raw.startsWith('#') || raw.startsWith('rgb(') || raw.startsWith('rgba(')) {
    return raw
  }

  try {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return fallback
    ctx.fillStyle = '#000000'
    ctx.fillStyle = raw
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    if (a === 0) return fallback
    return a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a / 255})`
  } catch {
    return fallback
  }
}

/** Read a CSS custom property and convert it to an ECharts-parseable color. */
export function readThemeColor(varName: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim()
  if (!value) return fallback
  return resolveCssColor(value, fallback)
}

export interface ChartThemeTokens {
  foreground: string
  muted: string
  border: string
  popover: string
  chart1: string
  chart2: string
  chart3: string
  chart4: string
  chart5: string
  positive: string
  negative: string
  /** Bumps when `html` class (theme) changes. */
  tick: number
}

export function getChartThemeTokens(tick = 0): ChartThemeTokens {
  return {
    foreground: readThemeColor('--foreground', '#222222'),
    muted: readThemeColor('--muted-foreground', '#888888'),
    border: readThemeColor('--border', '#dddddd'),
    popover: readThemeColor('--popover', '#ffffff'),
    chart1: readThemeColor('--chart-1', '#3b6ef5'),
    chart2: readThemeColor('--chart-2', '#2f9e44'),
    chart3: readThemeColor('--chart-3', '#e67700'),
    chart4: readThemeColor('--chart-4', '#e03131'),
    chart5: readThemeColor('--chart-5', '#9c36b5'),
    positive: readThemeColor('--positive', '#2f9e44'),
    negative: readThemeColor('--negative', '#e03131'),
    tick,
  }
}

/** Subscribe to light/dark class toggles and return resolved chart colors. */
export function useChartThemeTokens(): ChartThemeTokens {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const observer = new MutationObserver(() => setTick((t) => t + 1))
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
    return () => observer.disconnect()
  }, [])

  return useMemo(() => getChartThemeTokens(tick), [tick])
}

/** Font stack used by every chart label, legend and tooltip. */
export const CHART_FONT_MONO = 'IBM Plex Mono, monospace'

/** Shared label text style (axis labels, legend, axis names). */
function labelText(tokens: ChartThemeTokens) {
  return { color: tokens.muted, fontSize: 10, fontFamily: CHART_FONT_MONO }
}

function axisTheme(tokens: ChartThemeTokens, isValueAxis: boolean) {
  return {
    axisLine: { show: !isValueAxis, lineStyle: { color: tokens.border } },
    axisTick: { show: false },
    axisLabel: labelText(tokens),
    nameTextStyle: labelText(tokens),
    splitLine: {
      show: isValueAxis,
      lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 },
    },
    splitArea: { show: false },
  }
}

/**
 * Central ECharts theme built from the dashboard's shadcn tokens.
 *
 * A theme only fills defaults: anything a chart sets in its own `option`
 * wins. Pass the result as `theme` to `ReactEChartsCore` so charts can drop
 * repeated colors and fonts from their options.
 */
export function buildEChartsTheme(tokens: ChartThemeTokens) {
  const label = labelText(tokens)

  return {
    color: [tokens.chart1, tokens.chart2, tokens.chart3, tokens.chart4, tokens.chart5],
    backgroundColor: 'transparent',
    textStyle: { color: tokens.foreground, fontFamily: CHART_FONT_MONO },

    title: {
      textStyle: { color: tokens.foreground, fontSize: 12, fontFamily: CHART_FONT_MONO },
      subtextStyle: label,
    },

    legend: {
      itemWidth: 10,
      itemHeight: 6,
      textStyle: label,
      pageTextStyle: label,
      pageIconColor: tokens.muted,
      pageIconInactiveColor: tokens.border,
      inactiveColor: tokens.border,
    },

    tooltip: {
      backgroundColor: tokens.popover,
      borderColor: tokens.border,
      borderWidth: 1,
      padding: [6, 8],
      textStyle: { color: tokens.foreground, fontSize: 11, fontFamily: CHART_FONT_MONO },
      extraCssText: 'border-radius: 6px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);',
      axisPointer: {
        lineStyle: { color: tokens.muted, type: 'dashed', width: 1 },
        crossStyle: { color: tokens.muted, type: 'dashed', width: 1 },
        shadowStyle: { color: 'rgba(127, 127, 127, 0.08)' },
        label: {
          backgroundColor: tokens.popover,
          borderColor: tokens.border,
          borderWidth: 1,
          color: tokens.foreground,
          fontSize: 10,
          fontFamily: CHART_FONT_MONO,
        },
      },
    },

    axisPointer: {
      lineStyle: { color: tokens.muted, type: 'dashed', width: 1 },
    },

    categoryAxis: axisTheme(tokens, false),
    valueAxis: axisTheme(tokens, true),
    logAxis: axisTheme(tokens, true),
    timeAxis: axisTheme(tokens, false),

    dataZoom: {
      borderColor: tokens.border,
      fillerColor: 'rgba(127, 127, 127, 0.12)',
      handleStyle: { color: tokens.popover, borderColor: tokens.muted },
      moveHandleStyle: { color: tokens.muted },
      textStyle: label,
      dataBackground: {
        lineStyle: { color: tokens.muted, opacity: 0.5 },
        areaStyle: { color: tokens.muted, opacity: 0.1 },
      },
    },

    visualMap: {
      textStyle: label,
    },

    markLine: {
      label: label,
      lineStyle: { color: tokens.muted, type: 'dashed' },
    },

    geo: {
      itemStyle: { borderColor: tokens.border },
      label: label,
      emphasis: { label: { color: tokens.foreground } },
    },

    map: {
      itemStyle: { borderColor: tokens.border },
      label: label,
      emphasis: { label: { color: tokens.foreground } },
    },
  }
}

export type EChartsThemeObject = ReturnType<typeof buildEChartsTheme>

/**
 * Theme object for `ReactEChartsCore`'s `theme` prop. Rebuilds on light/dark
 * toggles; echarts-for-react deep-compares it and re-inits only on change.
 */
export function useEChartsTheme(tokens?: ChartThemeTokens): EChartsThemeObject {
  const ownTokens = useChartThemeTokens()
  const resolved = tokens ?? ownTokens
  return useMemo(() => buildEChartsTheme(resolved), [resolved])
}
