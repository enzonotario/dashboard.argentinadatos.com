/**
 * Pure-function check for national budget conversions.
 * Mirrors helpers in src/features/gobierno/lib/presupuesto.ts.
 * Run: node scripts/check-presupuesto.mjs
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function almostEqual(a, b, eps = 1e-6) {
  return Math.abs(a - b) <= eps
}

function toConstantPesos(value, cerYear, cerRef) {
  if (
    value == null ||
    cerYear == null ||
    cerRef == null ||
    !Number.isFinite(value) ||
    !Number.isFinite(cerYear) ||
    !Number.isFinite(cerRef) ||
    cerYear === 0
  ) {
    return null
  }
  return value * (cerRef / cerYear)
}

function ejecucionPct(devengado, vigente) {
  if (
    devengado == null ||
    vigente == null ||
    !Number.isFinite(devengado) ||
    !Number.isFinite(vigente) ||
    vigente === 0
  ) {
    return null
  }
  return (devengado / vigente) * 100
}

function toPerCapitaPesos(valueMillions, poblacion) {
  if (
    valueMillions == null ||
    poblacion == null ||
    !Number.isFinite(valueMillions) ||
    !Number.isFinite(poblacion) ||
    poblacion <= 0
  ) {
    return null
  }
  return (valueMillions * 1_000_000) / poblacion
}

function shareOfTotal(part, total) {
  if (total == null || total === 0 || !Number.isFinite(part)) return null
  return (part / total) * 100
}

function amountPctPib(amount, pib) {
  if (
    amount == null ||
    pib == null ||
    !Number.isFinite(amount) ||
    !Number.isFinite(pib) ||
    pib === 0
  ) {
    return null
  }
  return (amount / pib) * 100
}

function pibShareDelta(current, previous) {
  if (
    current == null ||
    previous == null ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous)
  ) {
    return null
  }
  return current - previous
}

function formatNumber(value, options = {}) {
  if (!Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 2,
    ...options,
  }).format(value)
}

function formatPresupuestoMillones(valueInMillions) {
  if (!Number.isFinite(valueInMillions)) return '—'
  const abs = Math.abs(valueInMillions)
  const sign = valueInMillions < 0 ? '-' : ''
  if (abs >= 1_000_000) {
    return `${sign}${formatNumber(abs / 1_000_000, { maximumFractionDigits: 1 })} B`
  }
  return `${sign}${formatNumber(abs, { maximumFractionDigits: 0 })} M`
}

function stackedPercentAxisMax(maxValue) {
  if (!Number.isFinite(maxValue) || maxValue <= 0) return 10
  return Math.max(10, Math.ceil(maxValue / 5) * 5)
}

const constant = toConstantPesos(90197486.8201, 389.1458, 596.9479)
assert(constant != null, 'constant conversion exists')
assert(
  almostEqual(constant, 90197486.8201 * (596.9479 / 389.1458), 1e-6),
  `2024→2025 constant got ${constant}`,
)
assert(
  almostEqual(toConstantPesos(123533955.0137, 596.9479, 596.9479), 123533955.0137),
  'same-year constant conversion is identity',
)
assert(toConstantPesos(null, 389.1458, 596.9479) === null, 'null nominal stays null')
assert(toConstantPesos(10, 0, 596.9479) === null, 'zero CER year is null')

const pct = ejecucionPct(123533955.0137, 128573459.6345)
assert(pct != null, 'execution percent exists')
assert(
  almostEqual(pct, (123533955.0137 / 128573459.6345) * 100, 1e-9),
  `execution percent got ${pct}`,
)
assert(ejecucionPct(10, 0) === null, 'zero vigente is null')
assert(ejecucionPct(null, 10) === null, 'null devengado is null')

const perCapita = toPerCapitaPesos(30783054.4467, 17443372)
assert(perCapita != null, 'per capita exists')
assert(
  almostEqual(perCapita, (30783054.4467 * 1_000_000) / 17443372, 1e-6),
  `BA 2025 per capita got ${perCapita}`,
)

assert(formatPresupuestoMillones(123533955.0137) === '123,5 B', 'billones abbreviation')
assert(formatPresupuestoMillones(1_000_000) === '1 B', '1.000.000 M is 1 B')
assert(formatPresupuestoMillones(391410.9713) === '391.411 M', 'millones stay in M')
assert(
  !formatPresupuestoMillones(391410.9713).includes('mil M'),
  'never mil M',
)
assert(formatPresupuestoMillones(64275.3489) === '64.275 M', 'pre-2020 millones')
assert(formatPresupuestoMillones(-1500000) === '-1,5 B', 'negative billones keep sign')
assert(stackedPercentAxisMax(25.9) === 30, 'PIB axis max rounds up to 30')
assert(stackedPercentAxisMax(100) === 100, 'share axis max stays 100')

const pctPib2025 = amountPctPib(123533955.0137, 850239798.2249)
assert(pctPib2025 != null, 'PIB percent exists')
assert(
  almostEqual(pctPib2025, (123533955.0137 / 850239798.2249) * 100, 1e-9),
  `2025 devengado % PIB got ${pctPib2025}`,
)
assert(amountPctPib(10, null) === null, 'missing PIB is null')
assert(amountPctPib(10, 0) === null, 'zero PIB is null')
assert(
  almostEqual(pibShareDelta(14.5293, 15.5715), 14.5293 - 15.5715, 1e-9),
  'PIB share delta is percentage points',
)
assert(pibShareDelta(14.5293, null) === null, 'PIB delta needs both years')

const sampleShares = [25, 75].map((part) => shareOfTotal(part, 100))
assert(
  almostEqual(
    sampleShares.reduce((sum, value) => sum + value, 0),
    100,
  ),
  'sample shares sum to 100',
)

const datosRoot = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../esjs-argentina-datos-api/datos/v1/finanzas/presupuesto',
)
const worktreeRoot =
  '/home/enzo/.t3/worktrees/esjs-argentina-datos-api/t3-6b5b0da2-b01aaa586df28eaf/datos/v1/finanzas/presupuesto'
const proyectoWorktreeRoot =
  '/home/enzo/.t3/worktrees/esjs-argentina-datos-api/t3-f6a059cd-20076933ebe5cbc7/datos/v1/finanzas/presupuesto'
const localRoot = existsSync(join(datosRoot, 'finalidad/index.json'))
  ? datosRoot
  : existsSync(join(worktreeRoot, 'finalidad/index.json'))
    ? worktreeRoot
    : existsSync(join(proyectoWorktreeRoot, 'finalidad/index.json'))
      ? proyectoWorktreeRoot
      : null
const proyectoRoot = existsSync(join(datosRoot, 'proyecto/index.json'))
  ? datosRoot
  : existsSync(join(proyectoWorktreeRoot, 'proyecto/index.json'))
    ? proyectoWorktreeRoot
    : localRoot && existsSync(join(localRoot, 'proyecto/index.json'))
      ? localRoot
      : null

if (localRoot) {
  const finalidad = JSON.parse(
    readFileSync(join(localRoot, 'finalidad/index.json'), 'utf8'),
  )
  for (const year of finalidad.serie) {
    const sum = year.finalidades.reduce((acc, item) => acc + item.devengado, 0)
    const shareSum = year.finalidades.reduce(
      (acc, item) => acc + (shareOfTotal(item.devengado, sum) ?? 0),
      0,
    )
    assert(
      Math.abs(shareSum - 100) < 0.05,
      `finalidad shares for ${year.anio} sum to ${shareSum}`,
    )
  }
  const year2025 = JSON.parse(
    readFileSync(join(localRoot, 'provincias/2025/index.json'), 'utf8'),
  )
  const caba = year2025.provincias.find((row) => row.id === '02')
  const cabaPct = ejecucionPct(caba.devengado, caba.vigente)
  assert(cabaPct != null && cabaPct > 0, 'CABA 2025 execution percent')
}

const ejecucionPath = localRoot ? join(localRoot, 'ejecucion/index.json') : null
if (ejecucionPath && existsSync(ejecucionPath)) {
  const ejecucion = JSON.parse(readFileSync(ejecucionPath, 'utf8'))
  const closed = [...ejecucion.serie].reverse().find((row) => !row.parcial)
  const previous = closed
    ? [...ejecucion.serie]
        .reverse()
        .find((row) => !row.parcial && row.anio < closed.anio)
    : null
  const closedPct = closed ? amountPctPib(closed.creditoDevengado, closed.pib) : null
  assert(closedPct != null, 'latest closed year has % PIB')
  if (closed?.devengadoPctPib != null && closedPct != null) {
    assert(
      Math.abs(closedPct - closed.devengadoPctPib) < 0.05,
      `computed % PIB ${closedPct} vs API ${closed.devengadoPctPib}`,
    )
  }
  const partial = ejecucion.serie.find((row) => row.parcial)
  if (partial) {
    assert(
      amountPctPib(partial.creditoDevengado, partial.pib) === null,
      'partial year without PIB is omitted from % PIB series',
    )
  }
  if (closed && previous) {
    const delta = pibShareDelta(closed.devengadoPctPib, previous.devengadoPctPib)
    assert(delta != null, 'closed years have PIB share delta')
  }
}

if (proyectoRoot) {
  const proyecto = JSON.parse(
    readFileSync(join(proyectoRoot, 'proyecto/index.json'), 'utf8'),
  )
  const finalidad = JSON.parse(
    readFileSync(join(proyectoRoot, 'proyecto/finalidad/index.json'), 'utf8'),
  )
  const jurisdicciones = JSON.parse(
    readFileSync(join(proyectoRoot, 'proyecto/jurisdicciones/index.json'), 'utf8'),
  )
  const incisos = JSON.parse(
    readFileSync(join(proyectoRoot, 'proyecto/incisos/index.json'), 'utf8'),
  )
  const recursos = JSON.parse(
    readFileSync(join(proyectoRoot, 'proyecto/recursos/index.json'), 'utf8'),
  )
  const ninez = JSON.parse(
    readFileSync(join(proyectoRoot, 'proyecto/ninez/index.json'), 'utf8'),
  )

  const ejecucionFile = join(proyectoRoot, 'ejecucion/index.json')
  const ejecucion = existsSync(ejecucionFile)
    ? JSON.parse(readFileSync(ejecucionFile, 'utf8'))
    : null

  for (const total of proyecto.totales) {
    const yearFin = finalidad.serie.find((row) => row.anio === total.anio)
    const yearJur = jurisdicciones.serie.find((row) => row.anio === total.anio)
    const yearInc = incisos.serie.find((row) => row.anio === total.anio)
    const yearRec = recursos.serie.find((row) => row.anio === total.anio)
    assert(yearFin && yearJur && yearInc && yearRec, `proyecto series missing ${total.anio}`)

    const finSum = yearFin.finalidades.reduce((acc, item) => acc + item.credito, 0)
    const jurSum = yearJur.jurisdicciones.reduce((acc, item) => acc + item.credito, 0)
    const incSum = yearInc.incisos.reduce((acc, item) => acc + item.credito, 0)
    const recSum = yearRec.tipos.reduce((acc, item) => acc + item.monto, 0)
    const finShare = yearFin.finalidades.reduce(
      (acc, item) => acc + (shareOfTotal(item.credito, finSum) ?? 0),
      0,
    )
    const jurShare = yearJur.jurisdicciones.reduce(
      (acc, item) => acc + (shareOfTotal(item.credito, jurSum) ?? 0),
      0,
    )
    const incShare = yearInc.incisos.reduce(
      (acc, item) => acc + (shareOfTotal(item.credito, incSum) ?? 0),
      0,
    )
    const recShare = yearRec.tipos.reduce(
      (acc, item) => acc + (shareOfTotal(item.monto, recSum) ?? 0),
      0,
    )
    assert(Math.abs(finShare - 100) < 0.05, `proyecto finalidad shares ${total.anio}`)
    assert(Math.abs(jurShare - 100) < 0.05, `proyecto jurisdiccion shares ${total.anio}`)
    assert(Math.abs(incShare - 100) < 0.05, `proyecto inciso shares ${total.anio}`)
    assert(Math.abs(recShare - 100) < 0.05, `proyecto recurso shares ${total.anio}`)
    assert(
      Math.abs(finSum - total.gastoTotal) / total.gastoTotal < 0.001,
      `proyecto finalidad sum ${total.anio}`,
    )
    assert(
      Math.abs(recSum - total.recursosTotal) / total.recursosTotal < 0.001,
      `proyecto recursos sum ${total.anio}`,
    )

    if (total.creditoInicialEjecucion) {
      const ratio = total.gastoTotal / total.creditoInicialEjecucion
      assert(
        ratio > 0.5 && ratio < 2.5,
        `proyecto/creditoInicial ${total.anio} ratio ${ratio}`,
      )
    }
    if (total.devengado) {
      const ratio = total.devengado / total.gastoTotal
      assert(ratio > 0.5 && ratio < 2.5, `devengado/proyecto ${total.anio} ratio ${ratio}`)
    }
    if (ejecucion && total.creditoInicialEjecucion) {
      const exec = ejecucion.serie.find((row) => row.anio === total.anio)
      if (exec) {
        assert(
          Math.abs(exec.creditoPresupuestado - total.creditoInicialEjecucion) < 1,
          `credito inicial ${total.anio} vs ejecucion`,
        )
      }
    }
  }

  const ponderado = ninez.programas.reduce((acc, item) => acc + item.creditoPonderado, 0)
  assert(
    Math.abs(ponderado - ninez.totalPonderado) / ninez.totalPonderado < 0.001,
    'ninez programas sum to totalPonderado',
  )
  const asignaciones = ninez.programas.find(
    (item) => item.programaNombre === 'Asignaciones Familiares',
  )
  const auh = asignaciones?.subprogramas?.find((item) =>
    String(item.nombre).includes('Asignacion Universal'),
  )
  assert(auh && auh.creditoPonderado > 9_000_000, 'AUH nested under Asignaciones Familiares')
  assert(Array.isArray(ninez.porJurisdiccion) && ninez.porJurisdiccion.length > 0, 'ninez porJurisdiccion')
  const latest = proyecto.totales.at(-1)
  if (latest) {
    const pct = (ninez.totalPonderado / latest.gastoTotal) * 100
    assert(Math.abs(pct - ninez.pctGasto) < 0.05, `ninez pctGasto ${pct} vs ${ninez.pctGasto}`)
  }
}

console.log('check-presupuesto: ok')
