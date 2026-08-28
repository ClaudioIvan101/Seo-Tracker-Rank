# Bloque 0 — Contrato de auditoría

## Objetivo

Definir el contrato estable de una auditoría SEO antes de ampliar el crawler, incorporar PageSpeed o crear jobs. Una auditoría siempre pertenece a un proyecto y sus resultados deben poder explicarse, mostrarse y reutilizarse en los bloques posteriores.

## Resultado esperado

Al finalizar este bloque quedará acordado y documentado:

- Qué representa una ejecución de auditoría.
- Sus estados y transiciones válidas.
- Qué datos son agregados de proyecto y qué datos pertenecen a una página.
- Límites que el backend deberá aplicar por plan.
- El contrato de API que consumirán la pantalla de análisis y el reporte.

No se añadirá sitemap, PageSpeed, IA generativa ni cola de trabajo en este bloque.

## Responsabilidades

| Capa | Responsabilidad | No debe hacer |
| --- | --- | --- |
| API / controller | Crear la ejecución, comprobar ownership del proyecto y devolver su estado. | Calcular scores o analizar HTML. |
| Servicios de auditoría | Extraer y evaluar datos técnicos. | Conocer HTTP, JWT o componentes React. |
| Modelo `Analysis` | Guardar la ejecución y el resumen agregado. | Contener páginas completas de un sitio. |
| Modelo futuro `PageAudit` | Guardar los resultados de cada URL descubierta. | Duplicar datos de proyecto o de facturación. |
| Frontend | Solicitar la auditoría, mostrar progreso y resultados del contrato. | Calcular scores, severidades o límites. |

## Reutilización prevista

| Recurso actual | Uso en este bloque | Cambio previsto |
| --- | --- | --- |
| `server/models/Analysis.js` | Se mantiene como ejecución/resumen de auditoría. | Añadir campos de contrato sólo cuando estén aprobados. |
| `server/controllers/analysisController.js` | Mantiene la orquestación HTTP. | Reducirlo a creación, consulta y autorización. |
| `server/services/scraperService.js` | Fuente de datos de una página. | No mezclarle reglas de score. |
| `cliente/src/pages/Analyze.tsx` | Inicia y consulta el estado. | Consumirá el contrato sin lógica de negocio. |
| `cliente/src/pages/Report.tsx` | Renderiza el resultado. | Recibirá datos agregados y, después, páginas. |
| `server/models/Project.js` | Define ownership, URL base, país, idioma y competidores. | Será obligatorio en nuevas auditorías. |

## Contrato propuesto

### Entidad `Analysis`

Una auditoría es una ejecución sobre un proyecto en una fecha concreta. Para registros nuevos, `projectId` será obligatorio. Los registros históricos sin proyecto se conservarán como legado y no se mezclarán con los resultados del nuevo flujo.

Estados propuestos:

```text
queued -> running -> completed
                 -> failed
```

`queued` significa que la ejecución fue aceptada y espera una etapa de trabajo. `running` indica que al menos una etapa está procesando. `completed` sólo se usa cuando todas las etapas requeridas para ese nivel de auditoría finalizaron. `failed` debe incluir un error seguro para mostrar al usuario y uno técnico registrado en servidor.

### Datos agregados mínimos

```text
Analysis
  projectId
  url
  status
  scope: page | site
  pagesDiscovered
  pagesAudited
  scores: seo, performance, accessibility, bestPractices, overall
  issueSummary: critical, warning, info
  startedAt
  completedAt
  error
```

Los valores de score e issues se calculan exclusivamente en backend. El frontend nunca deriva el score a partir de texto o componentes visibles.

### API propuesta

```text
POST /api/analysis
body: { projectId, scope }
response: { analysisId, status }

GET /api/analysis/:analysisId
response: { analysis }

GET /api/analysis?projectId=...
response: { analyses, pagination }
```

La migración desde las rutas actuales se hará de forma compatible o en un único cambio documentado; no coexistirán dos contratos que hagan lo mismo.

## Límites pendientes de decisión

Los límites se validarán en backend y se expondrán al frontend como configuración. No se confiará en botones deshabilitados como control de plan.

| Recurso | Free | Pro | Estado |
| --- | --- | --- | --- |
| Proyectos | Por definir | Por definir | Decisión de producto pendiente |
| Ejecuciones por día | Por definir | Por definir | Decisión de producto pendiente |
| Páginas por auditoría de sitio | Por definir | Por definir | Decisión de producto pendiente |
| Keywords | Por definir | Por definir | Decisión de producto pendiente |

## Criterios de aceptación del bloque

- El contrato está aprobado antes de modificar modelos o rutas.
- Cada análisis nuevo puede vincularse de forma verificable a un proyecto del usuario autenticado.
- No se crea todavía un modelo de job ni un modelo de páginas sin que el bloque siguiente lo requiera.
- No se introducen cálculos duplicados entre backend y frontend.
- Las pruebas futuras cubren ownership, transición de estados y validación de límites.

## Implementación

Estado: completado.

- `Analysis` ahora guarda `scope`, contadores de páginas, resumen de issues y marcas de tiempo del ciclo de vida.
- Las ejecuciones nuevas requieren un proyecto propiedad del usuario y sólo aceptan URLs de su dominio.
- Las rutas quedaron unificadas en `POST /api/analysis` y `GET /api/analysis?projectId=...`.
- `analysisController` conserva la responsabilidad HTTP; `analysisRunService` ejecuta el flujo existente y `analysisLifecycleService` valida transiciones.
- El frontend consulta los estados `queued`, `running`, `completed` y `failed` sin calcular el resumen de severidad.

Limitación conocida: el procesamiento aún se inicia dentro de la función web actual. El Bloque 5 sustituirá ese mecanismo por jobs persistidos y reintentos confiables.

## Decisión necesaria antes de implementar el Bloque 1

Elegir el comportamiento de la primera experiencia:

1. **Rápida recomendada:** mostrar primero la auditoría de la página principal y ejecutar la auditoría de sitio como ampliación posterior.
2. **Completa:** esperar la auditoría de hasta 50–100 páginas antes de mostrar un resultado.

La opción rápida reduce abandono, funciona mejor con límites serverless y permite mostrar valor antes. La opción completa entrega un resultado más profundo, pero tarda más y exige jobs persistidos desde el inicio.
