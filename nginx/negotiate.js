/**
 * Accept negotiation (RFC 9110, section 12.5.1) for nginx njs.
 * Keep the syntax plain: njs supports a subset of modern JavaScript.
 * Tests: scripts/check-negotiation.mjs
 */

const PAGE_OFFERS = [
  { format: 'md', types: ['text/markdown'] },
  { format: 'html', types: ['text/html'] },
]

const ERROR_OFFERS = [
  { format: 'md', types: ['text/markdown'] },
  { format: 'json', types: ['application/problem+json', 'application/json'] },
  { format: 'html', types: ['text/html'] },
]

function parseQuality(params) {
  for (let i = 0; i < params.length; i++) {
    const match = /^\s*q\s*=\s*([0-9.]+)\s*$/i.exec(params[i])
    if (!match) continue
    const q = Number(match[1])
    return isNaN(q) ? 1 : Math.min(q, 1)
  }
  return 1
}

function parseAccept(header) {
  return header
    .split(',')
    .map(function (part) {
      const pieces = part.split(';')
      return { range: pieces[0].trim().toLowerCase(), q: parseQuality(pieces.slice(1)) }
    })
    .filter(function (entry) {
      return entry.range !== ''
    })
}

function specificity(range, type) {
  if (range === type) return 3
  if (range === type.split('/')[0] + '/*') return 2
  if (range === '*/*') return 1
  return 0
}

/** The most specific matching range sets the quality of a type. */
function rateType(accepted, type) {
  let best = { q: 0, level: 0 }
  for (let i = 0; i < accepted.length; i++) {
    const level = specificity(accepted[i].range, type)
    if (level === 0 || level < best.level) continue
    if (level === best.level && accepted[i].q <= best.q) continue
    best = { q: accepted[i].q, level: level }
  }
  return best
}

function isBetter(a, b) {
  return a.q > b.q || (a.q === b.q && a.level > b.level)
}

/**
 * Highest quality wins. On a tie an explicitly named type beats a wildcard, and
 * between explicitly named types the offer order decides. Wildcard-only ties
 * stay with HTML, so browsers and plain `curl` never get another format.
 */
function negotiate(header, offers) {
  const accepted = parseAccept(header || '')
  if (accepted.length === 0) return 'html'

  let winner = { format: 'none', q: 0, level: 0 }
  for (let i = 0; i < offers.length; i++) {
    let rating = { q: 0, level: 0 }
    for (let j = 0; j < offers[i].types.length; j++) {
      const candidate = rateType(accepted, offers[i].types[j])
      if (isBetter(candidate, rating)) rating = candidate
    }
    if (rating.q === 0) continue
    const wildcardTie =
      offers[i].format === 'html' &&
      rating.level < 3 &&
      rating.q === winner.q &&
      rating.level === winner.level
    if (isBetter(rating, winner) || wildcardTie) {
      winner = { format: offers[i].format, q: rating.q, level: rating.level }
    }
  }
  return winner.format
}

/** `html`, `md`, or `none` when the client accepts neither. */
function pageFormat(r) {
  return negotiate(r.headersIn.Accept, PAGE_OFFERS)
}

/** `html`, `md` or `json`. Errors are always sent, so the fallback is `html`. */
function errorFormat(r) {
  const format = negotiate(r.headersIn.Accept, ERROR_OFFERS)
  return format === 'none' ? 'html' : format
}

export default { pageFormat, errorFormat }
