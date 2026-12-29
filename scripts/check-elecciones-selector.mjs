/**
 * Checks that the results selector only offers elections that took place.
 * Run: node --experimental-strip-types --no-warnings scripts/check-elecciones-selector.mjs
 */
import { existsSync, readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('@/')) {
      const base = join(root, 'src', specifier.slice(2))
      const file = ['.ts', '.tsx', '/index.ts'].map((ext) => base + ext).find(existsSync)
      if (file) return next(pathToFileURL(file).href, context)
    }
    return next(specifier, context)
  },
})

const { selectableElections, defaultElection, partyName } =
  await import('../src/features/gobierno/lib/elecciones.ts')

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

const local = join(root, '../esjs-argentina-datos-api/datos/v1/elecciones/index.json')
const elecciones = existsSync(local)
  ? JSON.parse(readFileSync(local, 'utf8'))
  : await (await fetch('https://api.argentinadatos.com/v1/elecciones')).json()

const options = selectableElections(elecciones)
for (const e of options) {
  assert(
    e.estado === 'realizada' || e.resultados.length > 0,
    `${e.id} should not be listed`,
  )
}
const ids = new Set(options.map((e) => e.id))
for (const id of ['2015-nacional-paso', '2023-nacional-paso']) {
  assert(ids.has(id), `${id} should stay listed`)
}

const future = elecciones.find((e) => e.ambito === 'nacional' && e.estado !== 'realizada')
if (future) {
  assert(!ids.has(future.id), `${future.id} is listed before taking place`)
  const later = elecciones.map((e) =>
    e.id === future.id ? { ...e, estado: 'realizada' } : e,
  )
  assert(
    selectableElections(later).some((e) => e.id === future.id),
    `${future.id} should appear once realizada`,
  )
}
assert(defaultElection(elecciones)?.resultados.length > 0, 'default election has results')

for (const [raw, expected] of [
  ['ALIANZA LA LIBERTAD AVANZA', 'Alianza La Libertad Avanza'],
  ['FEDERALES DEFENDAMOS LA RIOJA', 'Federales Defendamos La Rioja'],
  ['FRENTE DEFENDEMOS LA PAMPA', 'Frente Defendemos La Pampa'],
]) {
  assert(partyName(raw) === expected, `${raw} -> ${partyName(raw)}`)
}

console.log(`OK: ${options.length} of ${elecciones.length} elections selectable`)
