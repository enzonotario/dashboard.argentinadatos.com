export { useInflacionMensual, useInflacionInteranual } from '@/hooks/economia/use-inflacion'
export {
  useDolares,
  useDolarCasa,
  useDolaresActual,
  useDolarActual,
} from '@/hooks/economia/use-dolares'
export {
  useRiesgoPais,
  useRiesgoPaisActual,
  useRiesgoPaisUltimo,
} from '@/hooks/economia/use-riesgo-pais'
export { useReservas } from '@/hooks/economia/use-reservas'
export { useBonosCer } from '@/hooks/economia/use-bonos-cer'
export {
  useArgBonds,
  useArgStocks,
  useBondHistory,
} from '@/hooks/economia/use-bonos-usd'
export { useBcraMonetaria, useBcraMonetarioBundle } from '@/hooks/economia/use-monetario'
export {
  usePlazoFijo,
  usePlazoFijoUsd,
  useRendimientos,
  useCuentasRemuneradasUsd,
  useCuentasRemuneradasArs,
  useFciComparatasas,
  useFciMercadoDinero,
  useFciHistorico,
  useHipotecariosUva,
  usePlazoFijoUvaPagoPeriodico,
} from '@/hooks/economia/use-ahorro'
export {
  useRemCatalog,
  useRemInflacionExpectativas,
  useRemMes,
  useRemUltimo,
} from '@/hooks/economia/use-rem'
export { useLetras } from '@/hooks/economia/use-letras'
export { useArgCorp } from '@/hooks/economia/use-ons'
export { useArgCedears } from '@/hooks/economia/use-cedears'
export {
  useComparaDolarProviders,
  useComparaDolarHistory,
} from '@/hooks/economia/use-comparadolar'
export {
  useCotizaciones,
  useCotizacionMoneda,
  usePlazoFijoPrecancelable,
  useCauciones,
  usePrestamosPersonales,
  usePrestamosPersonalesBcra,
  useCriptopesos,
  useRemesas,
  useFciCategoria,
  useFciMercadoHistorico,
  useFciFondos,
  useBrokerComisiones,
  useCobrosComisiones,
  useFal,
  useMcp,
} from '@/hooks/economia/use-finanzas'
export { useIpcMeta, useIpcSeries } from '@/hooks/economia/use-ipc'
export {
  useSipm,
  useSipmMeta,
  useSipmAperturasRecientes,
  useSipmAperturas,
  useIcc,
  useIccMeta,
} from '@/hooks/economia/use-precios-mayoristas'
export { useSalarios } from '@/hooks/economia/use-salarios'
export {
  useComercioExteriorCatalogo,
  useComercioExteriorPaisesAnual,
  useComercioExteriorPaisesMensual,
  useComercioExteriorRubrosAnual,
  useComercioExteriorPaisRubros,
} from '@/hooks/economia/use-comercio-exterior'
export {
  useComercioExteriorProvinciasCatalogo,
  useComercioExteriorProvinciasAnual,
  useComercioExteriorProvinciasSemestral,
  useComercioExteriorProvinciasDestinos,
  useComercioExteriorProvinciaProductos,
} from '@/hooks/economia/use-comercio-exterior-provincias'
export {
  useActividadProvinciasCatalogo,
  useActividadProvinciasVab,
  useActividadProvinciasSectores,
  useActividadProvinciaRamas,
} from '@/hooks/economia/use-actividad-provincias'
export {
  useActividadEmae,
  useActividadEmaeSectores,
  useActividadEmaeMeta,
} from '@/hooks/economia/use-actividad-emae'
export {
  useActividadIpiManufacturero,
  useActividadIpiManufactureroDivisiones,
  useActividadIpiMinero,
  useActividadIpiMineroDesglose,
  useActividadIpiMeta,
} from '@/hooks/economia/use-actividad-ipi'
export {
  useActividadIsac,
  useActividadIsacInsumos,
  useActividadIsacMeta,
} from '@/hooks/economia/use-actividad-isac'
export {
  useTurismoMeta,
  useTurismoHoteleriaRegiones,
  useTurismoHoteleriaDestinos,
  useTurismoInternacional,
} from '@/hooks/economia/use-turismo'
export {
  useSectorExternoMeta,
  useBalanzaPagos,
  useBalanzaServicios,
  useDeudaExterna,
  usePosicionInversion,
} from '@/hooks/economia/use-sector-externo'
export {
  useBalanceCambiario,
  useBalanceCambiarioMeta,
  useBalanceCambiarioConceptos,
} from '@/hooks/economia/use-balance-cambiario'
export {
  useMercadoCambios,
  useMercadoCambiosMeta,
  useMercadoCambiosConceptos,
  useMercadoCambiosSectores,
} from '@/hooks/economia/use-mercado-cambios'
export {
  useBalancesUltimos,
  useBalancesEntidades,
  useBalancesEmpresa,
  useBalanceDetalle,
} from '@/hooks/economia/use-balances-empresas'
export { useRigiProyectos, useRigiEvaluacion } from '@/hooks/economia/use-rigi'
export {
  useGeneracionIngresoMeta,
  useGeneracionIngresoPuestos,
  useGeneracionIngresoIngresos,
} from '@/hooks/economia/use-generacion-ingreso'
export {
  useEnergiaDemanda,
  useEnergiaGeneracion,
  useEnergiaRegiones,
  useEnergiaMeta,
  useEnergiaEmbalses,
  useEnergiaEmbalsesSerie,
  useEnergiaEmbalsesCaudalesProgramados,
  useEnergiaEmbalsesMeta,
  useCammesaDemanda,
  useCammesaGeneracion,
  useCammesaParticipacion,
} from '@/hooks/economia/use-energia'
export {
  useBcraSerie,
  useBcraSeriesCatalog,
} from '@/hooks/economia/use-bcra-series'
export {
  useCanastas,
  useCanastasMeta,
  useCanastasHogares,
  useCanastaCrianza,
} from '@/hooks/economia/use-canastas'
export {
  useConsumoMeta,
  useConsumoVentas,
  useConsumoProvincias,
  useConsumoMayoristas,
} from '@/hooks/economia/use-consumo'
export { STALE } from '@/hooks/economia/stale-time'
