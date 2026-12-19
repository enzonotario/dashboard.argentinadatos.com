export type EmbedThemeParam = 'light' | 'dark' | 'auto'

/** Path used by `/embed?path=`: pathname plus current filters, never `panel`. */
export function embedPathFromLocation(pathname: string, searchStr: string): string {
  const raw = searchStr.startsWith('?') ? searchStr.slice(1) : searchStr
  const params = new URLSearchParams(raw)
  params.delete('panel')
  const query = params.toString()
  return query ? `${pathname}?${query}` : pathname
}

/** Build a shareable embed URL: `/embed?path=<page>&panel=<key>&theme=…` */
export function buildEmbedUrl(options: {
  path: string
  panel: string
  theme?: EmbedThemeParam
  origin?: string
}): string {
  const origin = options.origin ?? window.location.origin
  const url = new URL('/embed', origin)
  url.searchParams.set('path', options.path || '/')
  url.searchParams.set('panel', options.panel)
  if (options.theme && options.theme !== 'auto') {
    url.searchParams.set('theme', options.theme)
  }
  return url.toString()
}
