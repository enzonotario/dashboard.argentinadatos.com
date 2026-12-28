import { INDEC_FOOTNOTE } from '@/features/shared/quarterly-labor'
import type { SeriesBundle } from '@/types/sociedad'

/** Footnote for a series spliced from datos.gob.ar and ArgentinaDatos EPH. */
export function spliceFootnote(
  bundles: readonly SeriesBundle[],
  splice: { url: string; date: string; historyEnd: string },
): string | null {
  if (bundles.length === 0) return null
  const eph = bundles.filter((bundle) => bundle.meta.apiUrl === splice.url)
  if (eph.length === 0) return 'Fuente: datos.gob.ar, con datos de INDEC.'
  const spliced = eph.some((bundle) =>
    bundle.points.some((point) => point.date < splice.date),
  )
  return spliced
    ? `${INDEC_FOOTNOTE} Hasta ${splice.historyEnd}, serie histórica de datos.gob.ar.`
    : INDEC_FOOTNOTE
}
