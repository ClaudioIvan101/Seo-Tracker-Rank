# Bloque 2 — Reglas SEO deterministas, incidencias y score

## Objetivo

Convertir el snapshot técnico del Bloque 1 en un resultado SEO reproducible: puntajes por categoría, un puntaje general y una lista de incidencias accionables.

Cada resultado debe depender únicamente de los datos persistidos de la auditoría. A misma entrada, mismo resultado. Gemini, prompts, llamadas externas y el navegador del cliente no participarán del cálculo.

## Principios

- Cada regla tiene un identificador estable, una categoría, una condición verificable, severidad y recomendación concreta.
- El backend es la única fuente de score, incidencias y resumen de severidades.
- Un score mide solamente las señales que este bloque puede observar. No se presenta como ranking de Google ni como Core Web Vitals.
- No se penalizan señales que requieren contexto no disponible: intención de la página, calidad semántica, keywords, enlaces rotos, datos de Search Console o PageSpeed.
- Las reglas se ejecutan sobre el snapshot ya obtenido; no se vuelve a descargar la página ni se añade coste de navegador.

## Reglas incluidas en la versión 1

### SEO — 70 puntos

| Código | Señal | Puntos | Resultado no conforme |
| --- | --- | ---: | --- |
| `title_present` | Hay `<title>` no vacío. | 15 | Warning: falta título. |
| `title_length` | Título entre 20 y 70 caracteres. | 0 adicionales | Info: revisar longitud. No cambia el score para no duplicar la señal. |
| `description_present` | Hay meta description no vacía. | 15 | Warning: falta descripción. |
| `description_length` | Descripción entre 70 y 160 caracteres. | 0 adicionales | Info: revisar longitud. |
| `canonical_present` | Hay canonical. | 10 | Warning: falta canonical. |
| `canonical_matches_final_url` | Canonical y URL final coinciden tras normalizar host, path y slash final. | 5 | Warning: canonical apunta a otra URL. |
| `robots_indexable` | No existe `noindex` en robots. | 10 | Warning: confirmar que la exclusión de índice sea intencional. |
| `single_h1` | Hay exactamente un H1. | 15 | Warning: falta H1 o hay varios. |

Los límites de longitud son guías de presentación en resultados de búsqueda, no factores de ranking. Por eso generan información accionable pero no restan puntos adicionales.

### Accesibilidad — 15 puntos

| Código | Señal | Puntos | Resultado no conforme |
| --- | --- | ---: | --- |
| `images_have_alt` | Todas las imágenes tienen `alt` no vacío. | 10 | Warning: hay imágenes sin texto alternativo. |
| `viewport_present` | Hay meta viewport. | 5 | Warning: falta viewport para dispositivos móviles. |

### Rendimiento observado — 10 puntos

| Código | Señal | Puntos | Resultado no conforme |
| --- | --- | ---: | --- |
| `observed_load_time` | Carga observada ≤ 3 s. | 6 | Info si supera 3 s; warning si supera 6 s. |
| `rendered_document_size` | DOM renderizado ≤ 500 KB. | 4 | Info si supera 500 KB; warning si supera 1 MB. |

Estos valores son observaciones de la respuesta HTTP. No son LCP, INP, CLS ni datos de campo; PageSpeed/CrUX se incorporarán en otro bloque.

### Buenas prácticas técnicas — 5 puntos

| Código | Señal | Puntos | Resultado no conforme |
| --- | --- | ---: | --- |
| `http_success` | Respuesta HTTP 2xx. | 3 | Critical para 4xx/5xx; warning si no hay estado disponible. |
| `https_final_url` | URL final usa HTTPS. | 1 | Warning: la URL final no usa HTTPS. |
| `html_content_type` | Content-Type indica HTML. | 1 | Info: el contenido no parece HTML. |

## Fórmula de score

Cada categoría se normaliza a 0–100 según sus puntos posibles:

```text
seo             = puntos SEO / 70 × 100
accessibility   = puntos accesibilidad / 15 × 100
performance     = puntos rendimiento / 10 × 100
bestPractices   = puntos prácticas / 5 × 100

overall = redondear(
  seo × 0.70 +
  accessibility × 0.15 +
  performance × 0.10 +
  bestPractices × 0.05
)
```

El peso de SEO es mayor porque este bloque observa principalmente señales on-page e indexabilidad. Los valores se mantienen en los campos de categoría existentes para evitar migrar la UI sin necesidad.

## Incidencias y severidad

El servicio genera un objeto de incidencia existente por cada regla no conforme:

```text
{
  code,             // identificador estable de la regla
  severity,         // critical | warning | info
  category,         // seo | performance | accessibility | bestPractices
  message,          // qué se observó
  evidence,         // valor capturado que disparó la regla
  recommendation    // siguiente acción concreta
}
```

`issueSummary` se calcula desde esta misma lista. No habrá reglas paralelas en frontend ni un segundo cálculo de severidades.

## Responsabilidades por archivo

| Archivo o módulo | Responsabilidad en este bloque | No debe hacer |
| --- | --- | --- |
| `server/services/auditRulesService.js` | Función pura que recibe el snapshot y devuelve categorías, overall score, incidencias y resumen. | Abrir navegador, consultar MongoDB o llamar a IA. |
| `server/services/analysisRunService.js` | Llamar a las reglas una vez que el snapshot fue persistido en memoria y guardar el resultado. | Tener condiciones SEO o fórmulas inline. |
| `server/models/Analysis.js` | Permitir `issues[].code` y `issues[].evidence`, y registrar `scoringStatus: completed` al finalizar. | Decidir reglas o pesos. |
| `cliente/src/pages/Report.tsx` | Mostrar score e incidencias ya recibidos. Añadir una nota de que rendimiento es observado. | Recalcular puntajes o severidades. |
| `cliente/src/pages/Dashboard.tsx`, `History.tsx`, `AnalysesCard.tsx` | Reutilizar sus gauges cuando `scoringStatus` sea `completed`. | Agregar nuevos cálculos. |
| `server/test/auditRulesService.test.js` | Validar reglas, pesos, severidades y estabilidad con fixtures. | Usar red, navegador o base de datos. |

## Reutilización

- `pageSnapshotService.js` entrega exactamente los datos requeridos; no se agregan selectores ni nuevas llamadas de red.
- `Analysis.categories`, `overallScore`, `issues` e `issueSummary` ya existen y pasan a ser escritos por reglas deterministas.
- `Report.tsx`, el historial y las tarjetas ya saben mostrar score e incidencias; sólo se elimina el estado pendiente cuando el backend lo complete.
- `analysisLifecycleService.js` conserva el ciclo de ejecución actual; el scoring ocurre dentro de la etapa `running` y precede a `completed`.

## Implementación propuesta

1. Crear `auditRulesService.js` con funciones puras y pequeñas: normalizar URLs para canonical, evaluar cada categoría, generar incidencias y componer el score final.
2. Añadir `code` y `evidence` opcionales a `issues` para trazar cada hallazgo sin romper registros históricos.
3. En `analysisRunService.js`, ejecutar el servicio de reglas sobre el snapshot, persistir `overallScore`, `categories`, `issues`, `issueSummary` y cambiar `scoringStatus` a `completed` antes de cerrar el análisis.
4. Adaptar el reporte para identificar claramente el rendimiento como “observado” y reutilizar las vistas de score/incidencias ya existentes.
5. Crear fixtures de prueba para: página conforme, HTTP 404, `noindex`, canonical distinto, H1 múltiple, imágenes sin alt y métricas lentas.
6. Ejecutar tests del backend, build del frontend y `git diff --check`.

## Fuera de alcance

- Core Web Vitals, Lighthouse, PageSpeed Insights y CrUX.
- Robots.txt, sitemap, rastreo del sitio, enlaces rotos o cadenas de redirección.
- Schema, hreflang, JavaScript SEO comparando HTML inicial con DOM renderizado.
- Keywords, análisis de contenido, recomendaciones de IA o benchmarks de competidores.
- Nuevas rutas, modelos de página o una auditoría de dominio completo.

## Criterios de aceptación

- Un mismo snapshot siempre produce los mismos scores e incidencias, sin dependencias externas.
- Cada score se puede reconstruir a partir de la tabla de reglas y los datos almacenados.
- Las incidencias tienen código, severidad, categoría, evidencia y una recomendación utilizable.
- El reporte no vuelve a mostrar “puntaje pendiente” cuando `scoringStatus` sea `completed`.
- No se usan nombres de CWV para `loadTime` ni `pageSize`.
- Las pruebas cubren reglas satisfechas y no satisfechas, y backend/frontend verifican correctamente.

## Estado

Implementado el 28 de agosto de 2026.

- `auditRulesService.js` evalúa el snapshot de forma pura y devuelve scores, incidencias con evidencia y el resumen de severidades.
- `analysisRunService.js` aplica el resultado antes de completar la auditoría y marca `scoringStatus: "completed"`.
- Las incidencias ahora admiten `code` y `evidence`; el detalle del reporte muestra la evidencia al expandirlas.
- El reporte nombra la métrica como “carga observada” y aclara que no equivale a Core Web Vitals.
- Las pruebas del servicio cubren una página conforme, señales no conformes y canonical con slash final. Backend y build de frontend fueron verificados correctamente.
