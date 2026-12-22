import type { DataSourceMeta } from '@/types/economia'
import { formatFrequencyDate } from '@/lib/date-granularity'

interface SourceMetaBlockProps {
  meta: DataSourceMeta
  dates?: readonly string[]
}

export function SourceMetaBlock({ meta, dates }: SourceMetaBlockProps) {
  return (
    <dl className="text-muted-foreground grid gap-1 font-mono text-[10px] sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <dt className="uppercase tracking-wider">Agencia</dt>
        <dd className="text-foreground text-xs">{meta.agency}</dd>
      </div>
      <div>
        <dt className="uppercase tracking-wider">Frecuencia</dt>
        <dd className="text-foreground text-xs">{meta.frequency}</dd>
      </div>
      <div>
        <dt className="uppercase tracking-wider">Último dato</dt>
        <dd className="text-foreground text-xs">
          {meta.lastDataDate
            ? formatFrequencyDate(meta.lastDataDate, meta.frequency, dates)
            : '—'}
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="uppercase tracking-wider">API</dt>
        <dd className="text-foreground truncate text-xs">
          <a
            href={meta.url}
            target="_blank"
            rel="noreferrer"
            className="block truncate underline-offset-2 hover:underline"
          >
            {meta.url}
          </a>
        </dd>
      </div>
    </dl>
  )
}
