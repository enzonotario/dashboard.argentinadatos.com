/**
 * Checks that no two different leading parties share a color in any election map.
 * Reads the local API data when available, otherwise the live API.
 * Run: node --experimental-strip-types --no-warnings scripts/check-elecciones-colores.mjs
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  colorDistance,
  MIN_COLOR_DISTANCE,
  partyColorKey,
  resultsPartyColors,
} from '../src/features/gobierno/lib/elecciones-colores.ts'

const localRoot = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../esjs-argentina-datos-api/datos/v1',
)
const useLocal = existsSync(join(localRoot, 'elecciones/index.json'))

async function load(path) {
  if (useLocal) {
    const file = join(localRoot, path, 'index.json')
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
  }
  const response = await fetch(`https://api.argentinadatos.com/v1/${path}`)
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`)
  return response.json()
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

assert(
  partyColorKey('ALIANZA LA LIBERTAD AVANZA') === partyColorKey('La Libertad Avanza'),
  'leading ALIANZA and case are ignored',
)
assert(
  partyColorKey('FRENTE CÍVICO POR SANTIAGO') ===
    partyColorKey('Frente Civico por Santiago.'),
  'accents and punctuation are ignored',
)

function leaderOf(unit) {
  return [...unit.agrupaciones].sort((a, b) => b.votos - a.votos)[0]
}

const failures = []
let maps = 0
let closest = Infinity

function checkMap(label, units, colorOf) {
  const colors = new Map()
  for (const unit of units) {
    const leader = leaderOf(unit)
    if (!leader) continue
    const key = partyColorKey(leader.nombre)
    const color = colorOf(leader)
    const previous = colors.get(key)
    if (previous && previous !== color) failures.push(`${label}: ${key} has two colors`)
    colors.set(key, color)
  }
  const entries = [...colors]
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [a, colorA] = entries[i]
      const [b, colorB] = entries[j]
      const distance = colorDistance(colorA, colorB)
      closest = Math.min(closest, distance)
      if (colorA === colorB || distance < MIN_COLOR_DISTANCE) {
        failures.push(
          `${label}: ${a} ${colorA} and ${b} ${colorB} (${distance.toFixed(3)})`,
        )
      }
    }
  }
  maps += 1
}

const elecciones = await load('elecciones')
let results = 0
for (const eleccion of elecciones) {
  for (const { cargo } of eleccion.resultados) {
    const path = `elecciones/${eleccion.id}/resultados/${cargo}`
    const data = await load(path)
    if (!data?.resultados.length) continue
    results += 1
    const colorOf = resultsPartyColors(data)
    checkMap(path, data.resultados, colorOf)

    const departamentos = await load(`${path}/departamentos`)
    const byProvince = Map.groupBy(
      departamentos?.resultados ?? [],
      (row) => row.provinciaId,
    )
    for (const [provinciaId, rows] of byProvince) {
      checkMap(`${path}/departamentos/${provinciaId}`, rows, colorOf)
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'))
  throw new Error(`${failures.length} color clashes`)
}
console.log(
  `OK: ${results} results, ${maps} maps, closest distance ${closest.toFixed(3)} (${useLocal ? 'local data' : 'live API'})`,
)
