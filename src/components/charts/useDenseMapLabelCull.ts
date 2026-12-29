import { useEffect, type RefObject } from 'react'
import type ReactEChartsCore from 'echarts-for-react/lib/core'
import type { EChartsType } from 'echarts/core'
import {
  applyDenseLabelVisibility,
  chartRoamZoom,
  denseLabelVisibilityMatches,
  denseMapLabelCap,
  mapLabelTextStyle,
  visibleDenseLabelIds,
  type DenseLabelCandidate,
} from '@/lib/map-labels'

/** Recull dense-map labels after paint, resize, and roam. */
export function useDenseMapLabelCull({
  chartRef,
  enabled,
  labelsVisible,
  candidates,
  seriesId,
  finder,
  isDark,
  compact,
  revision,
}: {
  chartRef: RefObject<ReactEChartsCore | null>
  enabled: boolean
  labelsVisible: boolean
  candidates: DenseLabelCandidate[]
  seriesId: string
  finder: { seriesIndex?: number; geoIndex?: number }
  isDark: boolean
  compact: boolean
  revision: unknown
}) {
  const finderSeriesIndex = finder.seriesIndex
  const finderGeoIndex = finder.geoIndex

  useEffect(() => {
    if (!enabled) return

    let watchFrame = 0
    let cullFrame = 0
    let applying = false
    let lastKey = ''
    let chart: EChartsType | undefined
    let stopped = false

    const liveChart = () => {
      const next = chartRef.current?.getEchartsInstance() as EChartsType | undefined
      if (!next || next.isDisposed()) return undefined
      return next
    }

    const run = () => {
      if (applying || stopped) return
      cancelAnimationFrame(cullFrame)
      cullFrame = requestAnimationFrame(() => {
        const live = liveChart()
        if (!live) return
        if (live !== chart) bindChart(live)
        // The instance has no option yet while it is being mounted.
        if (!live.getOption()) return
        const style = mapLabelTextStyle(isDark, compact)
        const finder = {
          seriesIndex: finderSeriesIndex,
          geoIndex: finderGeoIndex,
        }
        const visible = labelsVisible
          ? visibleDenseLabelIds(
              live,
              finder,
              candidates,
              style.fontSize,
              style.lineHeight,
              style.fontFamily,
              denseMapLabelCap(chartRoamZoom(live, finder)),
            )
          : new Set<string>()
        const key = `${labelsVisible ? 1 : 0}:${[...visible].sort().join(',')}`
        const matches = denseLabelVisibilityMatches(
          live,
          seriesId,
          visible,
          labelsVisible,
        )
        if (key === lastKey && matches) return
        lastKey = key
        if (matches) return
        applying = true
        applyDenseLabelVisibility(live, seriesId, visible, labelsVisible)
        applying = false
      })
    }

    const bindChart = (next: EChartsType) => {
      if (chart && chart !== next && !chart.isDisposed()) {
        chart.off('finished', run)
        chart.off('georoam', run)
      }
      chart = next
      lastKey = ''
      chart.on('finished', run)
      chart.on('georoam', run)
    }

    // echarts-for-react init creates a temporary instance, waits for `finished`,
    // then disposes it and mounts the real chart. Rebind when the instance swaps.
    const watch = () => {
      if (stopped) return
      const live = liveChart()
      if (live && live !== chart) {
        bindChart(live)
        run()
      } else if (!live) {
        chart = undefined
      }
      watchFrame = requestAnimationFrame(watch)
    }
    watch()

    return () => {
      stopped = true
      cancelAnimationFrame(watchFrame)
      cancelAnimationFrame(cullFrame)
      if (chart && !chart.isDisposed()) {
        chart.off('finished', run)
        chart.off('georoam', run)
      }
    }
  }, [
    candidates,
    chartRef,
    compact,
    enabled,
    finderGeoIndex,
    finderSeriesIndex,
    isDark,
    labelsVisible,
    revision,
    seriesId,
  ])
}
