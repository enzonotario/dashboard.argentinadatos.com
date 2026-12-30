/**
 * Map raw data/API URLs to human documentation pages for source badges.
 * Fetch endpoints stay raw in services; only badge/docs hrefs use this.
 */

const ARGENTINA_DATOS_DOCS = 'https://argentinadatos.com/docs/'
const ARGENTINA_DATOS_OPS = 'https://argentinadatos.com/docs/operations/'
const DOLARAPI_DOCS = 'https://dolarapi.com/docs/'
const DOLARAPI_DOLARES_DOCS =
  'https://dolarapi.com/docs/argentina/operations/get-dolares'
const SERIES_API_DOCS = 'https://datosgobar.github.io/series-tiempo-ar-api/'
const SERIES_EXPLORER = 'https://datos.gob.ar/series'
const GEOREF_DOCS = 'https://datosgobar.github.io/georef-ar-api/'
const BCRA_API_CATALOG =
  'https://www.bcra.gob.ar/BCRAyVos/catalogo-de-APIs-Banco-Central.asp'

/**
 * OpenAPI get operationIds for ArgentinaDatos paths the dashboard uses
 * (plus close siblings). Templated segments use `:param` placeholders.
 * Source: esjs-argentina-datos-api docs/public/openapi.json
 */
const ARGENTINA_DATOS_ROUTES: Array<{ match: RegExp; operationId: string }> = [
  { match: /^\/v1\/cotizaciones\/dolares\/[^/]+\/[^/]+\/?$/, operationId: 'get-cotizaciones-dolares-casa-fecha' },
  { match: /^\/v1\/cotizaciones\/dolares\/[^/]+\/?$/, operationId: 'get-cotizaciones-dolares-casa' },
  { match: /^\/v1\/cotizaciones\/dolares\/?$/, operationId: 'get-cotizaciones-dolares' },
  { match: /^\/v1\/cotizaciones\/[^/]+\/?$/, operationId: 'get-cotizaciones-moneda' },
  { match: /^\/v1\/cotizaciones\/?$/, operationId: 'get-cotizaciones' },
  { match: /^\/v1\/finanzas\/indices\/inflacionInteranual\/?$/, operationId: 'get-finanzas-indices-inflacion-interanual' },
  { match: /^\/v1\/finanzas\/indices\/inflacion\/?$/, operationId: 'get-finanzas-indices-inflacion' },
  { match: /^\/v1\/finanzas\/indices\/sipm\/aperturas\/recientes\/?$/, operationId: 'get-finanzas-indices-sipm-aperturas-recientes' },
  { match: /^\/v1\/finanzas\/indices\/sipm\/aperturas\/[^/]+\/?$/, operationId: 'get-finanzas-indices-sipm-aperturas-aperturaid' },
  { match: /^\/v1\/finanzas\/indices\/sipm\/meta\/?$/, operationId: 'get-finanzas-indices-sipm-meta' },
  { match: /^\/v1\/finanzas\/indices\/sipm\/?$/, operationId: 'get-finanzas-indices-sipm' },
  { match: /^\/v1\/finanzas\/indices\/icc\/meta\/?$/, operationId: 'get-finanzas-indices-icc-meta' },
  { match: /^\/v1\/finanzas\/indices\/icc\/?$/, operationId: 'get-finanzas-indices-icc' },
  { match: /^\/v1\/finanzas\/indices\/ipc\/precios-promedio\/series\/?$/, operationId: 'get-finanzas-indices-ipc-precios-promedio-series' },
  { match: /^\/v1\/finanzas\/indices\/ipc\/precios-promedio\/?$/, operationId: 'get-finanzas-indices-ipc-precios-promedio' },
  { match: /^\/v1\/finanzas\/indices\/ipc\/series\/?$/, operationId: 'get-finanzas-indices-ipc-series' },
  { match: /^\/v1\/finanzas\/indices\/ipc\/?$/, operationId: 'get-finanzas-indices-ipc' },
  { match: /^\/v1\/finanzas\/indices\/salarios\/?$/, operationId: 'get-finanzas-indices-salarios' },
  { match: /^\/v1\/finanzas\/indices\/canastas\/meta\/?$/, operationId: 'get-finanzas-indices-canastas-meta' },
  { match: /^\/v1\/finanzas\/indices\/canastas\/hogares\/?$/, operationId: 'get-finanzas-indices-canastas-hogares' },
  { match: /^\/v1\/finanzas\/indices\/canastas\/?$/, operationId: 'get-finanzas-indices-canastas' },
  { match: /^\/v1\/finanzas\/indices\/canasta-crianza\/?$/, operationId: 'get-finanzas-indices-canasta-crianza' },
  { match: /^\/v1\/finanzas\/bcra\/series\/[^/]+\/?$/, operationId: 'get-finanzas-bcra-series-slug' },
  { match: /^\/v1\/finanzas\/bcra\/series\/?$/, operationId: 'get-finanzas-bcra-series' },
  { match: /^\/v1\/finanzas\/indices\/riesgo-pais\/actual\/?$/, operationId: 'get-finanzas-indices-riesgo-pais-actual' },
  { match: /^\/v1\/finanzas\/indices\/riesgo-pais\/ultimo\/?$/, operationId: 'get-finanzas-indices-riesgo-pais-ultimo' },
  { match: /^\/v1\/finanzas\/indices\/riesgo-pais\/?$/, operationId: 'get-finanzas-indices-riesgo-pais' },
  { match: /^\/v1\/finanzas\/indices\/uva\/?$/, operationId: 'get-finanzas-indices-uva' },
  { match: /^\/v1\/finanzas\/indices\/cer\/?$/, operationId: 'get-finanzas-indices-cer' },
  { match: /^\/v1\/finanzas\/provincias\/ejecucion\/series\/[^/]+\/?$/, operationId: 'get-finanzas-provincias-ejecucion-series-id' },
  { match: /^\/v1\/finanzas\/provincias\/ejecucion\/\d{4}\/?$/, operationId: 'get-finanzas-provincias-ejecucion-anio' },
  { match: /^\/v1\/finanzas\/provincias\/ejecucion\/?$/, operationId: 'get-finanzas-provincias-ejecucion' },
  { match: /^\/v1\/finanzas\/presupuesto\/provincias\/series\/[^/]+\/?$/, operationId: 'get-finanzas-presupuesto-provincias-series-id' },
  { match: /^\/v1\/finanzas\/presupuesto\/provincias\/\d{4}\/?$/, operationId: 'get-finanzas-presupuesto-provincias-anio' },
  { match: /^\/v1\/finanzas\/presupuesto\/provincias\/?$/, operationId: 'get-finanzas-presupuesto-provincias' },
  { match: /^\/v1\/finanzas\/presupuesto\/finalidad\/?$/, operationId: 'get-finanzas-presupuesto-finalidad' },
  { match: /^\/v1\/finanzas\/presupuesto\/ejecucion\/?$/, operationId: 'get-finanzas-presupuesto-ejecucion' },
  { match: /^\/v1\/finanzas\/presupuesto\/proyecto\/ninez\/?$/, operationId: 'get-finanzas-presupuesto-proyecto-ninez' },
  { match: /^\/v1\/finanzas\/presupuesto\/proyecto\/recursos\/?$/, operationId: 'get-finanzas-presupuesto-proyecto-recursos' },
  { match: /^\/v1\/finanzas\/presupuesto\/proyecto\/incisos\/?$/, operationId: 'get-finanzas-presupuesto-proyecto-incisos' },
  { match: /^\/v1\/finanzas\/presupuesto\/proyecto\/jurisdicciones\/?$/, operationId: 'get-finanzas-presupuesto-proyecto-jurisdicciones' },
  { match: /^\/v1\/finanzas\/presupuesto\/proyecto\/finalidad\/?$/, operationId: 'get-finanzas-presupuesto-proyecto-finalidad' },
  { match: /^\/v1\/finanzas\/presupuesto\/proyecto\/?$/, operationId: 'get-finanzas-presupuesto-proyecto' },
  { match: /^\/v1\/finanzas\/bonos-cer\/?$/, operationId: 'get-finanzas-bonos-cer' },
  { match: /^\/v1\/finanzas\/creditos\/hipotecariosUva\/?$/, operationId: 'get-finanzas-creditos-hipotecarios-uva' },
  { match: /^\/v1\/finanzas\/tasas\/plazoFijo\/?$/, operationId: 'get-finanzas-tasas-plazo-fijo' },
  { match: /^\/v1\/finanzas\/tasas\/plazoFijoUsd\/?$/, operationId: 'get-finanzas-tasas-plazo-fijo-usd' },
  { match: /^\/v1\/finanzas\/rendimientos\/[^/]+\/?$/, operationId: 'get-finanzas-rendimientos-entidad' },
  { match: /^\/v1\/finanzas\/rendimientos\/?$/, operationId: 'get-finanzas-rendimientos' },
  { match: /^\/v1\/finanzas\/cuentas-remuneradas-usd\/?$/, operationId: 'get-finanzas-cuentas-remuneradas-usd' },
  { match: /^\/v1\/finanzas\/fci\/comparatasas\/?$/, operationId: 'get-finanzas-fci-comparatasas' },
  { match: /^\/v1\/finanzas\/fci\/mercadoDinero\/[^/]+\/?$/, operationId: 'get-finanzas-fci-mercado-dinero-fecha' },
  { match: /^\/v1\/finanzas\/fci\/otros\/[^/]+\/?$/, operationId: 'get-finanzas-fci-otros-fecha' },
  { match: /^\/v1\/finanzas\/fci\/fondos\/[^/]+\/historico\/?$/, operationId: 'get-finanzas-fci-fondos-nombre-historico' },
  { match: /^\/v1\/finanzas\/fci\/fondos\/[^/]+\/?$/, operationId: 'get-finanzas-fci-fondos-nombre' },
  { match: /^\/v1\/finanzas\/fci\/fondos\/?$/, operationId: 'get-finanzas-fci-fondos' },
  { match: /^\/v1\/diputados\/diputados\/?$/, operationId: 'get-diputados-diputados' },
  { match: /^\/v1\/diputados\/actas\/\d{4}\/?$/, operationId: 'get-diputados-actas-año' },
  { match: /^\/v1\/diputados\/actas\/?$/, operationId: 'get-diputados-actas' },
  { match: /^\/v1\/senado\/senadores\/?$/, operationId: 'get-senado-senadores' },
  { match: /^\/v1\/senado\/bloques\/[^/]+\/?$/, operationId: 'get-senado-bloques-id' },
  { match: /^\/v1\/senado\/bloques\/?$/, operationId: 'get-senado-bloques' },
  { match: /^\/v1\/senado\/actas\/\d{4}\/?$/, operationId: 'get-senado-actas-año' },
  { match: /^\/v1\/senado\/actas\/?$/, operationId: 'get-senado-actas' },
  { match: /^\/v1\/elecciones\/calendario\/[^/]+\/?$/, operationId: 'get-elecciones-calendario-anio' },
  { match: /^\/v1\/elecciones\/[^/]+\/encuestas\/?$/, operationId: 'get-elecciones-id-encuestas' },
  { match: /^\/v1\/elecciones\/[^/]+\/resultados\/[^/]+\/definitivo\/departamentos\/?$/, operationId: 'get-elecciones-id-resultados-cargo-definitivo-departamentos' },
  { match: /^\/v1\/elecciones\/[^/]+\/resultados\/[^/]+\/definitivo\/?$/, operationId: 'get-elecciones-id-resultados-cargo-definitivo' },
  { match: /^\/v1\/elecciones\/[^/]+\/resultados\/[^/]+\/departamentos\/?$/, operationId: 'get-elecciones-id-resultados-cargo-departamentos' },
  { match: /^\/v1\/elecciones\/[^/]+\/resultados\/[^/]+\/?$/, operationId: 'get-elecciones-id-resultados-cargo' },
  { match: /^\/v1\/elecciones\/[^/]+\/?$/, operationId: 'get-elecciones-id' },
  { match: /^\/v1\/elecciones\/?$/, operationId: 'get-elecciones' },
  { match: /^\/v1\/presidentes\/?$/, operationId: 'get-presidentes' },
  { match: /^\/v1\/eventos\/presidenciales\/?$/, operationId: 'get-eventos-presidenciales' },
  { match: /^\/v1\/feriados-bancarios\/\d{4}\/?$/, operationId: 'get-feriados-bancarios' },
  { match: /^\/v1\/feriados\/\d{4}\/?$/, operationId: 'get-feriados' },
  { match: /^\/v1\/finanzas\/rem\/ultimo\/?$/, operationId: 'get-finanzas-rem-ultimo' },
  { match: /^\/v1\/finanzas\/rem\/\d{4}\/\d{2}\/?$/, operationId: 'get-finanzas-rem-anio-mes' },
  { match: /^\/v1\/finanzas\/rem\/?$/, operationId: 'get-finanzas-rem' },
  { match: /^\/v1\/finanzas\/tasas\/plazoFijoUvaPagoPeriodico\/?$/, operationId: 'get-finanzas-tasas-plazo-fijo-uva-pago-periodico' },
  { match: /^\/v1\/finanzas\/tasas\/plazoFijoPrecancelable\/?$/, operationId: 'get-finanzas-tasas-plazo-fijo-precancelable' },
  { match: /^\/v1\/finanzas\/cauciones\/ars\/?$/, operationId: 'get-finanzas-cauciones-ars' },
  { match: /^\/v1\/finanzas\/cauciones\/usd\/?$/, operationId: 'get-finanzas-cauciones-usd' },
  { match: /^\/v1\/finanzas\/creditos\/prestamosPersonales\/?$/, operationId: 'get-finanzas-creditos-prestamos-personales' },
  { match: /^\/v1\/finanzas\/creditos\/prestamosPersonalesBcra\/?$/, operationId: 'get-finanzas-creditos-prestamos-personales-bcra' },
  { match: /^\/v1\/finanzas\/criptopesos\/?$/, operationId: 'get-finanzas-criptopesos' },
  { match: /^\/v1\/finanzas\/remesas\/?$/, operationId: 'get-finanzas-remesas' },
  { match: /^\/v1\/finanzas\/fci\/rentaVariable\/[^/]+\/?$/, operationId: 'get-finanzas-fci-renta-variable-fecha' },
  { match: /^\/v1\/finanzas\/fci\/rentaFija\/[^/]+\/?$/, operationId: 'get-finanzas-fci-renta-fija-fecha' },
  { match: /^\/v1\/finanzas\/fci\/rentaMixta\/[^/]+\/?$/, operationId: 'get-finanzas-fci-renta-mixta-fecha' },
  { match: /^\/v1\/finanzas\/fci\/retornoTotal\/[^/]+\/?$/, operationId: 'get-finanzas-fci-retorno-total-fecha' },
  { match: /^\/v1\/finanzas\/fci\/mercado\/historico\/?$/, operationId: 'get-finanzas-fci-mercado-historico' },
  { match: /^\/v1\/finanzas\/brokers\/comisiones\/?$/, operationId: 'get-finanzas-brokers-comisiones' },
  { match: /^\/v1\/finanzas\/cobros\/comisiones\/?$/, operationId: 'get-finanzas-cobros-comisiones' },
  { match: /^\/v1\/finanzas\/fal\/?$/, operationId: 'get-finanzas-fal' },
  { match: /^\/v1\/finanzas\/mcp\/?$/, operationId: 'get-finanzas-mcp' },
  { match: /^\/v1\/politica\/indices\/confianza-gobierno\/ultimo\/?$/, operationId: 'get-politica-indices-confianza-gobierno-ultimo' },
  { match: /^\/v1\/politica\/indices\/confianza-gobierno\/?$/, operationId: 'get-politica-indices-confianza-gobierno' },
  { match: /^\/v1\/geo\/provincias\/?$/, operationId: 'get-geo-provincias' },
  { match: /^\/v1\/geo\/departamentos\/indice\/?$/, operationId: 'get-geo-departamentos-indice' },
  { match: /^\/v1\/geo\/departamentos\/?$/, operationId: 'get-geo-departamentos' },
  { match: /^\/v1\/geo\/poblacion\/departamentos\/\d{4}\/?$/, operationId: 'get-geo-poblacion-departamentos-anio' },
  { match: /^\/v1\/geo\/poblacion\/departamentos\/?$/, operationId: 'get-geo-poblacion-departamentos' },
  { match: /^\/v1\/geo\/barrios-populares\/puntos\/?$/, operationId: 'get-geo-barrios-populares-puntos' },
  { match: /^\/v1\/geo\/barrios-populares\/?$/, operationId: 'get-geo-barrios-populares' },
  { match: /^\/v1\/censo\/2022\/poblacion\/departamentos\/?$/, operationId: 'get-censo-2022-poblacion-departamentos' },
  { match: /^\/v1\/censo\/2022\/poblacion\/?$/, operationId: 'get-censo-2022-poblacion' },
  { match: /^\/v1\/censo\/2022\/educacion\/25-y-mas\/departamentos\/?$/, operationId: 'get-censo-2022-educacion-25-y-mas-departamentos' },
  { match: /^\/v1\/censo\/2022\/educacion\/25-y-mas\/?$/, operationId: 'get-censo-2022-educacion-25-y-mas' },
  { match: /^\/v1\/censo\/2022\/educacion\/departamentos\/?$/, operationId: 'get-censo-2022-educacion-departamentos' },
  { match: /^\/v1\/censo\/2022\/educacion\/?$/, operationId: 'get-censo-2022-educacion' },
  { match: /^\/v1\/censo\/2022\/hogares\/servicios\/departamentos\/?$/, operationId: 'get-censo-2022-hogares-servicios-departamentos' },
  { match: /^\/v1\/censo\/2022\/hogares\/servicios\/?$/, operationId: 'get-censo-2022-hogares-servicios' },
  { match: /^\/v1\/censo\/2022\/trabajo\/departamentos\/?$/, operationId: 'get-censo-2022-trabajo-departamentos' },
  { match: /^\/v1\/censo\/2022\/trabajo\/?$/, operationId: 'get-censo-2022-trabajo' },
  { match: /^\/v1\/eph\/pobreza\/series\/?$/, operationId: 'get-eph-pobreza-series' },
  { match: /^\/v1\/eph\/pobreza\/?$/, operationId: 'get-eph-pobreza' },
  { match: /^\/v1\/eph\/mercado-trabajo\/series\/?$/, operationId: 'get-eph-mercado-trabajo-series' },
  { match: /^\/v1\/eph\/mercado-trabajo\/perfil\/?$/, operationId: 'get-eph-mercado-trabajo-perfil' },
  { match: /^\/v1\/eph\/mercado-trabajo\/poblacion\/?$/, operationId: 'get-eph-mercado-trabajo-poblacion' },
  { match: /^\/v1\/eph\/mercado-trabajo\/grupos\/?$/, operationId: 'get-eph-mercado-trabajo-grupos' },
  { match: /^\/v1\/eph\/mercado-trabajo\/ocupados\/?$/, operationId: 'get-eph-mercado-trabajo-ocupados' },
  { match: /^\/v1\/eph\/mercado-trabajo\/desocupados\/?$/, operationId: 'get-eph-mercado-trabajo-desocupados' },
  { match: /^\/v1\/eph\/mercado-trabajo\/informalidad\/?$/, operationId: 'get-eph-mercado-trabajo-informalidad' },
  { match: /^\/v1\/eph\/mercado-trabajo\/?$/, operationId: 'get-eph-mercado-trabajo' },
  { match: /^\/v1\/eph\/ingresos\/deciles\/?$/, operationId: 'get-eph-ingresos-deciles' },
  { match: /^\/v1\/eph\/ingresos\/desigualdad\/?$/, operationId: 'get-eph-ingresos-desigualdad' },
  { match: /^\/v1\/eph\/ingresos\/regiones\/?$/, operationId: 'get-eph-ingresos-regiones' },
  { match: /^\/v1\/eph\/ingresos\/meta\/?$/, operationId: 'get-eph-ingresos-meta' },
  { match: /^\/v1\/eph\/ingresos\/?$/, operationId: 'get-eph-ingresos' },
  { match: /^\/v1\/consumo\/supermercados\/ventas\/?$/, operationId: 'get-consumo-supermercados-ventas' },
  { match: /^\/v1\/consumo\/supermercados\/provincias\/?$/, operationId: 'get-consumo-supermercados-provincias' },
  { match: /^\/v1\/consumo\/supermercados\/?$/, operationId: 'get-consumo-supermercados' },
  { match: /^\/v1\/consumo\/autoservicios-mayoristas\/ventas\/?$/, operationId: 'get-consumo-autoservicios-mayoristas-ventas' },
  { match: /^\/v1\/comercio-exterior\/paises\/[^/]+\/rubros\/?$/, operationId: 'get-comercio-exterior-pais-rubros' },
  { match: /^\/v1\/comercio-exterior\/paises\/anual\/?$/, operationId: 'get-comercio-exterior-paises-anual' },
  { match: /^\/v1\/comercio-exterior\/paises\/mensual\/?$/, operationId: 'get-comercio-exterior-paises-mensual' },
  { match: /^\/v1\/comercio-exterior\/rubros\/anual\/?$/, operationId: 'get-comercio-exterior-rubros-anual' },
  { match: /^\/v1\/comercio-exterior\/provincias\/[^/]+\/productos\/?$/, operationId: 'get-comercio-exterior-provincias-productos' },
  { match: /^\/v1\/comercio-exterior\/provincias\/anual\/?$/, operationId: 'get-comercio-exterior-provincias-anual' },
  { match: /^\/v1\/comercio-exterior\/provincias\/semestral\/?$/, operationId: 'get-comercio-exterior-provincias-semestral' },
  { match: /^\/v1\/comercio-exterior\/provincias\/destinos\/?$/, operationId: 'get-comercio-exterior-provincias-destinos' },
  { match: /^\/v1\/comercio-exterior\/provincias\/?$/, operationId: 'get-comercio-exterior-provincias' },
  { match: /^\/v1\/comercio-exterior\/?$/, operationId: 'get-comercio-exterior' },
  { match: /^\/v1\/actividad\/generacion-ingreso\/puestos\/?$/, operationId: 'get-actividad-generacion-ingreso-puestos' },
  { match: /^\/v1\/actividad\/generacion-ingreso\/ingresos\/?$/, operationId: 'get-actividad-generacion-ingreso-ingresos' },
  { match: /^\/v1\/actividad\/generacion-ingreso\/?$/, operationId: 'get-actividad-generacion-ingreso' },
  { match: /^\/v1\/actividad\/ipi\/manufacturero\/divisiones\/?$/, operationId: 'get-actividad-ipi-manufacturero-divisiones' },
  { match: /^\/v1\/actividad\/ipi\/manufacturero\/?$/, operationId: 'get-actividad-ipi-manufacturero' },
  { match: /^\/v1\/actividad\/ipi\/minero\/desglose\/?$/, operationId: 'get-actividad-ipi-minero-desglose' },
  { match: /^\/v1\/actividad\/ipi\/minero\/?$/, operationId: 'get-actividad-ipi-minero' },
  { match: /^\/v1\/actividad\/ipi\/meta\/?$/, operationId: 'get-actividad-ipi-meta' },
  { match: /^\/v1\/actividad\/isac\/insumos\/?$/, operationId: 'get-actividad-isac-insumos' },
  { match: /^\/v1\/actividad\/isac\/meta\/?$/, operationId: 'get-actividad-isac-meta' },
  { match: /^\/v1\/actividad\/isac\/?$/, operationId: 'get-actividad-isac' },
  { match: /^\/v1\/actividad\/emae\/sectores\/?$/, operationId: 'get-actividad-emae-sectores' },
  { match: /^\/v1\/actividad\/emae\/meta\/?$/, operationId: 'get-actividad-emae-meta' },
  { match: /^\/v1\/actividad\/emae\/?$/, operationId: 'get-actividad-emae' },
  { match: /^\/v1\/actividad\/provincias\/[^/]+\/ramas\/?$/, operationId: 'get-actividad-provincias-ramas' },
  { match: /^\/v1\/actividad\/provincias\/sectores\/?$/, operationId: 'get-actividad-provincias-sectores' },
  { match: /^\/v1\/actividad\/provincias\/vab\/?$/, operationId: 'get-actividad-provincias-vab' },
  { match: /^\/v1\/actividad\/provincias\/?$/, operationId: 'get-actividad-provincias' },
  { match: /^\/v1\/turismo\/hoteleria\/regiones\/?$/, operationId: 'get-turismo-hoteleria-regiones' },
  { match: /^\/v1\/turismo\/hoteleria\/destinos\/?$/, operationId: 'get-turismo-hoteleria-destinos' },
  { match: /^\/v1\/turismo\/internacional\/?$/, operationId: 'get-turismo-internacional' },
  { match: /^\/v1\/turismo\/meta\/?$/, operationId: 'get-turismo-meta' },
  { match: /^\/v1\/turismo\/?$/, operationId: 'get-turismo' },
  { match: /^\/v1\/finanzas\/balances\/ultimos\/?$/, operationId: 'get-finanzas-balances-ultimos' },
  { match: /^\/v1\/finanzas\/balances\/entidades\/?$/, operationId: 'get-finanzas-balances-entidades' },
  { match: /^\/v1\/finanzas\/balances\/\d{11}\/\d+\/?$/, operationId: 'get-finanzas-balances-cuit-presentacionId' },
  { match: /^\/v1\/finanzas\/balances\/\d{11}\/?$/, operationId: 'get-finanzas-balances-cuit' },
  { match: /^\/v1\/rigi\/proyectos\/?$/, operationId: 'get-rigi-proyectos' },
  { match: /^\/v1\/rigi\/evaluacion\/?$/, operationId: 'get-rigi-evaluacion' },
  { match: /^\/v1\/sector-externo\/balanza-pagos\/servicios\/?$/, operationId: 'get-sector-externo-balanza-pagos-servicios' },
  { match: /^\/v1\/sector-externo\/balanza-pagos\/?$/, operationId: 'get-sector-externo-balanza-pagos' },
  { match: /^\/v1\/sector-externo\/balance-cambiario\/conceptos\/?$/, operationId: 'get-sector-externo-balance-cambiario-conceptos' },
  { match: /^\/v1\/sector-externo\/balance-cambiario\/meta\/?$/, operationId: 'get-sector-externo-balance-cambiario-meta' },
  { match: /^\/v1\/sector-externo\/balance-cambiario\/?$/, operationId: 'get-sector-externo-balance-cambiario' },
  { match: /^\/v1\/sector-externo\/mercado-cambios\/conceptos\/?$/, operationId: 'get-sector-externo-mercado-cambios-conceptos' },
  { match: /^\/v1\/sector-externo\/mercado-cambios\/meta\/?$/, operationId: 'get-sector-externo-mercado-cambios-meta' },
  { match: /^\/v1\/sector-externo\/mercado-cambios\/sectores\/?$/, operationId: 'get-sector-externo-mercado-cambios-sectores' },
  { match: /^\/v1\/sector-externo\/mercado-cambios\/?$/, operationId: 'get-sector-externo-mercado-cambios' },
  { match: /^\/v1\/energia\/demanda\/?$/, operationId: 'get-energia-demanda' },
  { match: /^\/v1\/energia\/generacion\/?$/, operationId: 'get-energia-generacion' },
  { match: /^\/v1\/energia\/regiones\/?$/, operationId: 'get-energia-regiones' },
  { match: /^\/v1\/energia\/meta\/?$/, operationId: 'get-energia-meta' },
  { match: /^\/v1\/energia\/embalses\/caudales-programados\/?$/, operationId: 'get-energia-embalses-caudales-programados' },
  { match: /^\/v1\/energia\/embalses\/serie\/?$/, operationId: 'get-energia-embalses-serie' },
  { match: /^\/v1\/energia\/embalses\/meta\/?$/, operationId: 'get-energia-embalses-meta' },
  { match: /^\/v1\/energia\/embalses\/?$/, operationId: 'get-energia-embalses' },
  { match: /^\/v1\/clima\/estado-tiempo\/?$/, operationId: 'get-clima-estado-tiempo' },
  { match: /^\/v1\/clima\/pronostico\/?$/, operationId: 'get-clima-pronostico' },
  { match: /^\/v1\/clima\/estaciones\/?$/, operationId: 'get-clima-estaciones' },
  { match: /^\/v1\/clima\/temperaturas\/?$/, operationId: 'get-clima-temperaturas' },
  { match: /^\/v1\/clima\/meta\/?$/, operationId: 'get-clima-meta' },
  { match: /^\/v1\/clima\/?$/, operationId: 'get-clima' },
  { match: /^\/v1\/sector-externo\/deuda-externa\/?$/, operationId: 'get-sector-externo-deuda-externa' },
  { match: /^\/v1\/sector-externo\/posicion-inversion\/?$/, operationId: 'get-sector-externo-posicion-inversion' },
  { match: /^\/v1\/sector-externo\/meta\/?$/, operationId: 'get-sector-externo-meta' },
  { match: /^\/v1\/sector-externo\/?$/, operationId: 'get-sector-externo' },
  { match: /^\/v1\/seguridad\/delitos\/tipos\/?$/, operationId: 'get-seguridad-delitos-tipos' },
  { match: /^\/v1\/seguridad\/delitos\/departamentos\/\d{4}\/?$/, operationId: 'get-seguridad-delitos-departamentos-anio' },
  { match: /^\/v1\/seguridad\/delitos\/departamentos\/?$/, operationId: 'get-seguridad-delitos-departamentos' },
  { match: /^\/v1\/seguridad\/delitos\/provincias\/\d{4}\/?$/, operationId: 'get-seguridad-delitos-provincias-anio' },
  { match: /^\/v1\/seguridad\/delitos\/provincias\/?$/, operationId: 'get-seguridad-delitos-provincias' },
]

function argentinaDatosDocsUrl(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || pathname
  for (const route of ARGENTINA_DATOS_ROUTES) {
    if (route.match.test(path) || route.match.test(`${path}/`)) {
      return `${ARGENTINA_DATOS_OPS}${encodeURIComponent(route.operationId)}`
    }
  }
  return ARGENTINA_DATOS_DOCS
}

function firstSeriesId(searchParams: URLSearchParams): string | null {
  const raw = searchParams.get('ids')
  if (!raw) return null
  const first = raw.split(',')[0]?.trim()
  return first || null
}

function seriesDocsUrl(url: URL): string {
  const id = firstSeriesId(url.searchParams)
  if (id) {
    return `${SERIES_EXPLORER}?ids=${encodeURIComponent(id)}`
  }
  return SERIES_API_DOCS
}

function dolarApiDocsUrl(pathname: string): string {
  const path = pathname.replace(/\/+$/, '')
  if (
    path === '/v1/dolares' ||
    /^\/v1\/dolares\/[^/]+$/.test(path)
  ) {
    return DOLARAPI_DOLARES_DOCS
  }
  return DOLARAPI_DOCS
}

/**
 * Convert a source/API URL to the best human documentation page.
 * Unknown or non-API URLs are returned unchanged (INDEC, homepages, etc.).
 */
export function toDocsUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return trimmed

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return trimmed
  }

  const host = parsed.hostname.toLowerCase()
  const path = parsed.pathname

  if (host === 'api.argentinadatos.com') {
    return argentinaDatosDocsUrl(path)
  }

  if (host === 'dolarapi.com' || host === 'www.dolarapi.com') {
    return dolarApiDocsUrl(path)
  }

  if (
    (host === 'apis.datos.gob.ar' || host === 'infra.datos.gob.ar') &&
    path.includes('/georef')
  ) {
    return GEOREF_DOCS
  }

  if (
    host === 'apis.datos.gob.ar' &&
    (path.includes('/series/') || path.endsWith('/series') || path.includes('/series/api'))
  ) {
    return seriesDocsUrl(parsed)
  }

  if (host === 'api.bcra.gob.ar') {
    return BCRA_API_CATALOG
  }

  if (host === 'api.comparadolar.ar' || host === 'comparadolar.ar') {
    return 'https://comparadolar.ar/docs/'
  }

  if (host === 'data912.com' || host === 'www.data912.com') {
    return 'https://data912.com/docs'
  }

  return trimmed
}
