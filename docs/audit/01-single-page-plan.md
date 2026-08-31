# Bloque 1 — Auditoría técnica de una página

## Objetivo

Convertir la captura actual de una URL en un *snapshot* técnico consistente y verificable de una sola página. Este bloque entrega datos; no calcula todavía el puntaje SEO ni decide severidades.

La auditoría debe capturar, como mínimo:

- URL solicitada y URL final luego de redirecciones.
- Código HTTP y tipo de contenido, cuando estén disponibles.
- Metadatos principales.
- Encabezados H1–H6.
- Cantidad y clasificación de enlaces.
- Imágenes y textos alternativos.
- Conteo de palabras, tamaño de página y tiempo de carga observado.

## Alcance y límites

Incluye únicamente una URL, ejecutada con el navegador remoto que el proyecto ya utiliza. La fuente de verdad de este bloque será el DOM renderizado y la respuesta de navegación obtenida por el navegador.

No incluye:

- Cálculo de score, severidad o recomendaciones.
- Gemini como fuente de datos o de puntuación.
- Verificación individual de enlaces rotos.
- Rastreo de sitemap, descubrimiento de páginas o auditoría de sitio completo.
- PageSpeed, Search Console, DataForSEO, keywords o visibilidad en IA.
- Cambios de rutas, contratos HTTP o componentes nuevos de interfaz.

Los puntos excluidos pertenecen a los bloques posteriores. No se crearán modelos ni abstracciones para ellos antes de necesitarlos.

## Responsabilidades por archivo

| Archivo o módulo | Responsabilidad en este bloque | No debe hacer |
| --- | --- | --- |
| `server/services/scraperService.js` | Abrir la sesión del navegador, navegar y devolver la respuesta y DOM necesarios para el análisis. | Persistir datos, calcular reglas SEO o responder HTTP. |
| `server/services/pageSnapshotService.js` | Transformar la respuesta HTTP y su HTML público en el snapshot normalizado de una página. | Abrir sesiones de navegador, usar Mongoose o asignar puntajes. |
| `server/services/analysisRunService.js` | Orquestar la ejecución ya creada: pedir el snapshot y guardarlo en el análisis. | Definir selectores DOM, reglas o severidades. |
| `server/models/Analysis.js` | Persistir el snapshot con nombres estables y sin campos duplicados. | Contener lógica de auditoría. |
| `server/controllers/analysisController.js` | Mantener la validación de usuario/proyecto y la creación de la ejecución. | Extraer datos de la página. |
| `cliente/src/pages/Report.tsx` | Mostrar los datos existentes del snapshot mediante la UI ya disponible. | Recalcular valores técnicos desde el navegador del cliente. |
| `server/test/pageSnapshotService.test.js` | Probar la normalización con fixtures, sin navegador ni llamadas externas. | Convertirse en una prueba end-to-end frágil. |

## Reutilización

Se conservan sin duplicar:

- El ciclo de ejecución `queued → running → completed | failed` de `analysisLifecycleService.js`.
- La creación, autorización y consulta por proyecto en `analysisController.js`.
- El modelo `Analysis` como registro agregado de una auditoría de una sola página. No se crea `PageAudit` todavía: recién será necesario al auditar varias URLs.
- La pantalla `Report.tsx` y sus componentes actuales. Solo se adapta a los nombres normalizados de datos si hace falta.
- Una solicitud HTTP del backend para leer el HTML público de la página.

## Contrato de datos

El snapshot se guardará dentro de `Analysis` con este criterio:

```text
url                 URL solicitada por el usuario
finalUrl            URL luego de redirecciones
httpStatus          Código de respuesta de navegación
contentType         Tipo de contenido, si la respuesta lo informa
metaData            title, description, canonical, robots, Open Graph, Twitter, viewport y charset
headings            counts de H1–H6 y textos H1
links               total, internal, external
images              total y missingAlt
wordCount           Palabras visibles del DOM renderizado
pageSize            Tamaño observado de la página
loadTime            Tiempo de carga observado por la sesión
```

`links.total` será el único nombre para el total de enlaces. Se elimina el uso ambiguo de `linksCount`: el modelo, el servicio y la interfaz deben coincidir. Para análisis históricos que no tengan `total`, la interfaz mostrará un valor no disponible en lugar de inventar un dato.

Los campos de score, contenido generado y problemas existentes se mantendrán temporalmente por compatibilidad de lectura, pero dejarán de ser escritos por la ejecución de este bloque. Las ejecuciones nuevas guardarán `scoringStatus: "pending"`, para que la UI no presente un `0` como puntaje real. El Bloque 2 los reemplazará por reglas deterministas y un resumen de incidencias.

## Flujo

```text
Analysis ya creada (queued)
  → analysisRunService
  → scraperService: navegación y DOM renderizado
  → pageSnapshotService: normalización
  → Analysis: persistencia del snapshot
  → lifecycle: completed o failed
  → Report: lectura del snapshot
```

## Implementación propuesta

1. Separar de `scraperService.js` la extracción y normalización de datos de SEO en `pageSnapshotService.js`; el scraper solo obtiene la respuesta HTTP.
2. Incorporar al modelo los campos `finalUrl`, `httpStatus` y `contentType`, y normalizar el esquema de enlaces a `total`, `internal` y `external`.
3. Actualizar `analysisRunService.js` para persistir exclusivamente el snapshot técnico obtenido, sin invocar Gemini ni fabricar un score.
4. Ajustar el reporte solo donde sea necesario para mostrar estados de dato ausente y el total de enlaces normalizado.
5. Cubrir el normalizador con fixtures: página completa, redirección, metadatos ausentes y conteos cero.
6. Ejecutar pruebas de backend y build de frontend antes de cerrar el bloque.

## Criterios de aceptación

- Una auditoría de página completada guarda URL final, estado HTTP, metadatos, headings, enlaces e imágenes con el mismo contrato en base de datos y UI.
- No hay llamada a Gemini en el camino de ejecución de la auditoría técnica.
- No se crea un modelo de páginas ni un crawler de sitio para una única URL.
- `links.total` se persiste correctamente y no hay dos nombres para el mismo valor.
- Los tests del normalizador no requieren credenciales ni red.
- El frontend compila y las pruebas existentes de backend siguen pasando.

## Riesgo conocido

El dato obtenido representa el DOM renderizado por el navegador. Comparar HTML inicial, respuesta de servidor y HTML renderizado sería una capacidad adicional; no se suma en este bloque para no mezclarla con la auditoría base.

## Estado

Implementado el 27 de agosto de 2026.

- `pageSnapshotService.js` contiene la normalización pura y la extracción desde HTML público sin ejecutar JavaScript.
- `scraperService.js` conserva únicamente la sesión, navegación y cierre del navegador.
- La ejecución persiste el snapshot sin llamar a Gemini.
- Las ejecuciones nuevas quedan con `scoringStatus: "pending"`; la interfaz muestra datos técnicos y no presenta un score ficticio.
- Se agregaron pruebas unitarias del contrato de snapshot; el backend y el build del frontend fueron verificados correctamente.
