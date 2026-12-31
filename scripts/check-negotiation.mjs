/**
 * Accept negotiation used by nginx (nginx/negotiate.js).
 * Run: node scripts/check-negotiation.mjs
 */
import assert from 'node:assert/strict'
import negotiate from '../nginx/negotiate.js'

const CHROME =
  'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8'

const cases = [
  // [Accept, page format, error format]
  [undefined, 'html', 'html'],
  ['', 'html', 'html'],
  ['*/*', 'html', 'html'],
  ['text/*', 'html', 'html'],
  [CHROME, 'html', 'html'],
  ['text/html', 'html', 'html'],
  ['text/markdown', 'md', 'md'],
  ['Text/Markdown; charset=utf-8', 'md', 'md'],
  ['text/markdown, text/html, */*', 'md', 'md'],
  ['text/html, text/markdown', 'md', 'md'],
  ['text/markdown, */*', 'md', 'md'],
  ['text/markdown;q=0.5, text/html', 'html', 'html'],
  ['text/markdown, text/html;q=0.9', 'md', 'md'],
  ['text/markdown;q=0.5, */*', 'html', 'html'],
  ['text/markdown;q=0, */*', 'html', 'html'],
  ['text/html;q=0, */*', 'md', 'md'],
  ['text/markdown;q=0', 'none', 'html'],
  ['application/json', 'none', 'json'],
  ['application/problem+json', 'none', 'json'],
  ['application/json, text/plain, */*', 'html', 'json'],
  ['text/html, application/json;q=0.9', 'html', 'html'],
  ['image/png', 'none', 'html'],
]

for (const [accept, page, error] of cases) {
  const request = { headersIn: { Accept: accept } }
  assert.equal(negotiate.pageFormat(request), page, `page format for "${accept}"`)
  assert.equal(negotiate.errorFormat(request), error, `error format for "${accept}"`)
}

console.log(`ok ${cases.length} Accept headers`)
