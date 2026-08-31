# Camino crítico del MVP — AI Search Growth Agent

## Criterio de prioridad

El MVP no es un auditor de una URL ni un conjunto de pantallas. Está terminado cuando un usuario puede conectar un dominio, ver datos reales de SEO, Google y motores de IA, compararse con competidores y recibir acciones priorizadas con evidencia.

Por eso se prioriza en este orden:

```text
Confiabilidad técnica
  → datos persistidos y ejecutables
  → SEO técnico de sitio
  → rankings y Search Console
  → visibilidad GEO
  → comparación y oportunidades
  → UX de decisión
  → beta operable
```

Exportaciones, links públicos, generación de contenido, cambios automáticos en sitios y funcionalidades “nice to have” quedan fuera de la ruta crítica.

## Estado actual

Ya existe una base útil: JWT, proyectos, onboarding, Mercado Pago, una auditoría de página y reglas SEO deterministas. Todavía no existe el producto central porque faltan datos de sitio completo, Google, GEO, competidores y oportunidades.

## Bloque 3 — Deuda técnica que bloquea datos reales

### Por qué va primero

El código actual conserva piezas de tutorial y contratos inconsistentes: trabajo asíncrono lanzado desde una request, Rank Tracker que scrapea Google directamente, textos que prometen IA donde ya no se usa y errores de infraestructura poco visibles. Construir más fuentes de datos encima de eso multiplica fallas y resultados no confiables.

### Implementar

- Definir módulos de backend definitivos: `projects`, `audits`, `rankings`, `ai-visibility`, `opportunities`, `billing`.
- Eliminar o aislar servicios que no formarán parte del MVP real; en particular, no mantener scraping directo de Google como fuente de ranking.
- Unificar respuestas de API y errores visibles: validación, autenticación, proyecto activo, proveedor caído y datos aún no disponibles.
- Agregar health/readiness endpoints sin exponer secretos: API activa y estado de conexión a MongoDB.
- Corregir copys y pantallas que describen Gemini/IA, rankings diarios o funcionalidades aún inexistentes.
- Asegurar ownership de usuario y proyecto en cada lectura/escritura actual y futura.
- Documentar las variables de entorno por proveedor, sin poner secretos en frontend ni logs.

### No implementar

- Nuevas métricas, dashboards o más reglas SEO.
- Microservicios, colas externas o reescritura del stack.

### Resultado verificable

Una API modular, errores accionables y ningún módulo visible que prometa datos falsos o dependa de scraping frágil de Google.

### Implementación aplicada — 28 de agosto de 2026

- El Rank Tracker dejó de ser visible y sus rutas autenticadas responden `410 FEATURE_UNAVAILABLE`; los documentos `KeywordTracking` existentes no se eliminan ni modifican. El cron y el scraping directo de Google ya no se inician.
- La conexión a MongoDB comparte una única promesa, falla en un máximo de cinco segundos y devuelve `503 DATABASE_UNAVAILABLE` en vez de dejar operaciones de Mongoose en buffering.
- `GET /health` expone únicamente el estado de API y MongoDB, sin secretos. Los errores transversales usan `{ success, message, error: { code }, requestId }`.
- CORS se controla exclusivamente mediante `CORS_ORIGINS`, una lista separada por comas. Vercel ya no añade cabeceras wildcard que contradigan esa política.
- La UI ya no promete automatizaciones, rankings diarios, cupos diarios, API, emails ni exportaciones que todavía no existen. También explica que una auditoría debe pertenecer al dominio del proyecto.
- El cliente toma la URL del backend únicamente desde `VITE_BACKEND_URL` en producción. En local, por defecto usa `http://localhost:5000`.

### Variables operativas del Bloque 3

Backend (`server` en Vercel):

```text
MONGODB_URI=<uri de MongoDB>
JWT_SECRET=<secreto aleatorio>
FRONTEND_URL=https://seo-track-client.vercel.app
CORS_ORIGINS=https://seo-track-client.vercel.app
```

Frontend (`cliente` en Vercel):

```text
VITE_BACKEND_URL=https://seo-track-server-git-main-acme-ae27.vercel.app
```

Para previsualizaciones se agrega cada origen real al valor de `CORS_ORIGINS`, separado por comas. Nunca se incluyen credenciales, tokens de Mercado Pago ni `MONGODB_URI` en el frontend.

## Bloque 4 — Datos y ejecución persistente

### Por qué es el núcleo técnico

SEO de sitio, rankings, Search Console y GEO son procesos largos y fallables. No pueden depender de que una request de Vercel siga viva ni de que el usuario mantenga la pestaña abierta.

### Implementar

- Modelo `Job` persistido: tipo, proyecto, estado, progreso, intento, error seguro, error técnico y fecha de próxima ejecución.
- Modelo `PageAudit` ligado a una ejecución de auditoría, sin duplicar datos de proyecto.
- Idempotencia por proyecto, tipo de trabajo y ventana de tiempo: un refresh no duplica páginas, rankings ni cobros.
- Worker invocable por Vercel Cron que procesa unidades pequeñas y recuperables.
- Límite backend de páginas, keywords y ejecuciones por plan; el frontend solo informa ese límite.
- Registro de fuente y fecha de captura en todos los datos externos: `source`, `capturedAt`, `runId`.
- Progreso real en UI: páginas descubiertas/auditadas, keywords verificadas, prompts completados y errores parciales.

### No implementar

- Una cola externa, workers permanentes o automatización autónoma.
- Ejecutar todas las fuentes de datos en un único job monolítico.

### Resultado verificable

Una ejecución puede continuar tras cerrar la pestaña, reintentarse sin duplicar resultados y mostrar progreso/fallo por etapa.

### Implementación aplicada — 28 de agosto de 2026

- Las nuevas auditorías crean un `Job` persistente y un `PageAudit` con el resultado. `Analysis` permanece como historial compatible; no se eliminó ni migró información existente.
- La creación valida usuario, proyecto y dominio, genera una clave de idempotencia por URL y ventana de 15 minutos, y evita dos trabajos activos para el mismo proyecto.
- El runner reclama una sola unidad con lease de 55 segundos, conserva el bloqueo durante reintentos y libera el proyecto solamente al completar o fallar definitivamente. Tiene tres intentos con espera progresiva.
- `POST /api/jobs/page-audits`, `GET /api/jobs/:id`, `POST /api/jobs/:id/retry` y `GET /api/audits/:jobId` validan ownership de usuario. Los endpoints históricos `/api/analysis` continúan mostrando tanto análisis antiguos como nuevos jobs.
- La pantalla de análisis usa `useJobPolling` y `JobProgress`; muestra etapas reales, un error seguro y permite reintentar si quedan intentos.
- `GET /api/internal/jobs/run` procesa una unidad y exige `CRON_SECRET` mediante un token Bearer con comparación de tiempo constante.

### Variables y despliegue

Backend en Vercel:

```text
CRON_SECRET=<cadena aleatoria de al menos 16 caracteres>
```

El cron está registrado en `server/vercel.json` como respaldo diario a las 03:00 UTC, compatible con Vercel Hobby. Vercel envía `Authorization: Bearer <CRON_SECRET>` automáticamente en invocaciones de cron de producción. En Vercel Pro se puede cambiar solamente el schedule a `*/5 * * * *` para recuperación más frecuente. Los cron no corren en previews. [Documentación oficial de Vercel](https://vercel.com/docs/cron-jobs/manage-cron-jobs), [límites por plan](https://vercel.com/docs/cron-jobs/usage-and-pricing).

## Bloque 5 — SEO técnico de sitio con datos reales

### Problema que resuelve

La auditoría actual sirve para una URL. El MVP promete auditar aproximadamente 50–100 páginas y detectar problemas técnicos distribuidos en el sitio.

### Implementar

- Descubrimiento desde `robots.txt`, sitemap XML y enlaces internos, con URL canónica y deduplicación.
- Tope de páginas por plan y priorización: homepage, páginas indexables, páginas de sitemap y luego enlaces internos.
- Auditoría por página: HTTP, redirección final, indexabilidad, title, description, canonical, robots, headings, imágenes ALT, enlaces, longitud de contenido y schema básico.
- Integración de PageSpeed Insights para datos reales de Lighthouse/CrUX cuando existan; no confundirlos con la carga observada actual.
- Resultado agregado por sitio: páginas auditadas, incidencia, severidad, páginas afectadas y evidencia.
- Pantallas SEO: resumen, lista de páginas, detalle de página y tab de auditoría.

### No implementar

- Crawler enterprise, análisis de millones de URLs, link checker exhaustivo o auditoría internacional avanzada.

### Resultado verificable

El usuario puede analizar su dominio y ver qué páginas concretas tienen cada problema técnico, con datos y fecha de captura.

### Implementación aplicada — 28 de agosto de 2026

- `SiteAuditRun` representa una auditoría de sitio y mantiene un bloqueo único por proyecto hasta que todas sus páginas terminen. `CrawlPage` conserva el origen, estado, indexabilidad, HTTP y resultado de cada URL; los trabajos hijos son `Job` normales de tipo `page_audit`.
- El descubrimiento solo toma URLs del mismo origen y combina homepage, directivas de `robots.txt`, sitemap XML y enlaces internos. Respeta la regla más específica de `robots.txt`, deduplica las URLs y registra las excluidas con su motivo. No intenta ser un crawler enterprise ni recorre otros dominios.
- Los límites se aplican en backend: Free audita hasta 25 URLs y Pro hasta 100. Al crear otra auditoría activa para el mismo proyecto devuelve un conflicto en vez de duplicar consumo.
- Cada página se analiza con las reglas deterministas existentes y además guarda respuesta HTTP, URL final, canonical, `meta robots`/`X-Robots-Tag`, indexabilidad y métricas de rendimiento. La auditoría lee el HTML público que responde el servidor; las métricas de PageSpeed se guardan por separado con su fuente y fecha.
- El endpoint de PageSpeed es opcional y falla de forma degradada: si no hay credencial o el proveedor falla, la auditoría SEO continúa y el resultado informa que esas métricas no están disponibles. Nunca se expone la clave al cliente.
- El cliente incorpora `/seo`, `/seo/:runId` y `/seo/:runId/pages/:pageId`: inicio y progreso de auditoría, lista de URLs, incidencias agrupadas con páginas afectadas y detalle con evidencia y métricas disponibles.

### Contrato de API

```text
POST /api/site-audits                 crea o reutiliza una auditoría por proyecto
GET  /api/site-audits/latest          obtiene la última auditoría del proyecto
GET  /api/site-audits/:runId          estado y contadores de una ejecución
GET  /api/site-audits/:runId/pages    URLs descubiertas y su resultado
GET  /api/site-audits/:runId/issues   incidencias agrupadas con ejemplos
GET  /api/site-audits/:runId/pages/:pageId  evidencia de una URL
```

Todos los endpoints requieren sesión y verifican que el proyecto y la auditoría pertenecen al usuario autenticado.

### Variables operativas del Bloque 5

Backend (`server` en Vercel):

```text
# Requerida para obtener snapshots de páginas.

# Opcional; habilita Lighthouse/CrUX de PageSpeed Insights.
PAGESPEED_API_KEY=<clave privada de Google>
```

`PAGESPEED_API_KEY` se carga solamente en el backend. La auditoría de HTML no ejecuta JavaScript, por lo que las aplicaciones que renderizan todo el contenido en el cliente pueden mostrar métricas parciales. El endpoint de PageSpeed usa la API oficial con estrategia móvil; CrUX puede no existir para URLs con poco tráfico. [API oficial de PageSpeed Insights](https://developers.google.com/speed/docs/insights/rest), [referencia de `runPagespeed`](https://developers.google.com/speed/docs/insights/rest/v5/pagespeedapi/runpagespeed). El descubrimiento sigue las convenciones publicadas para `robots.txt` y sitemaps. [Guía oficial de robots](https://developers.google.com/search/docs/crawling-indexing/robots/intro), [guía oficial de sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap?hl=en).

## Bloque 6 — Datos de Google: Rank Tracker y Search Console

### Problema que resuelve

Sin posiciones, impresiones, clics y landing pages reales no se puede decidir qué mejorar. El Rank Tracker actual no es apto para el MVP porque scrapea Google, fija `en/us` y no respeta país, idioma o dispositivo del proyecto.

### Implementar

- Sustituir el scraping directo por DataForSEO para SERP orgánica.
- Modelo de keywords y rankings históricos: keyword, ubicación, idioma, dispositivo, posición, URL posicionada, fecha y SERP features relevantes.
- Límite inicial de 10–30 keywords por proyecto, con actualizaciones programadas.
- Conexión OAuth de Google Search Console, con tokens cifrados/aislados en backend y permisos por proyecto.
- Importar Search Analytics: clicks, impressions, CTR, posición media, query, landing page, país y dispositivo.
- UX SEO: tabla de rankings, historial temporal, ganadores/perdedores y oportunidad “muchas impresiones + posición cercana + CTR bajo”.

### No implementar

- Un clon de Semrush, tracking por hora, todas las keywords del dominio ni datos estimados sin fuente.

### Resultado verificable

Un usuario ve sus rankings por país/idioma y los contrasta con métricas reales de Search Console, cada dato con fuente y fecha.

### Implementación aplicada — 28 de agosto de 2026

- El scraper anterior de Google continúa deshabilitado. Los módulos nuevos `rankings` y `google-search-console` no dependen de scraping de resultados de Google ni tareas en memoria.
- `Keyword` conserva la configuración del usuario y `RankingSnapshot` conserva mediciones inmutables. Cada consulta `rank_check` usa DataForSEO Google Organic Live Advanced, la ubicación, idioma y dispositivo del proyecto, y busca el dominio exacto entre los primeros 20 resultados. Una ausencia significa solamente “no encontrado en el top 20 consultado”.
- Los límites se aplican en backend: 10 keywords activas Free y 30 Pro. Las consultas manuales usan idempotencia de 30 minutos y guardan proveedor, costo reportado, fecha y configuración de búsqueda.
- Search Console usa OAuth 2.0 de solo lectura. El flujo genera un estado de un uso con vencimiento, intercambia el código en backend y cifra el refresh token con AES-256-GCM. El frontend nunca recibe el token, secreto OAuth ni credenciales DataForSEO.
- Antes de sincronizar, el usuario elige una propiedad de Search Console que el backend verifica tanto contra el dominio del proyecto como contra las propiedades devueltas por Google.
- `gsc_sync` importa la ventana final de 28 días: serie diaria, top queries, top landing pages, query + página y contexto query + país + dispositivo. Cada fila conserva el run de origen y la interfaz expone fechas de datos y captura. Las filas son las principales que entrega la API, no un supuesto export exhaustivo.
- La sección SEO ahora tiene tabs Técnico, Rankings y Google. La actualización es manual y visible: en Vercel Hobby no se promete una frecuencia automática que el cron diario no puede garantizar.

### Contrato de API

```text
GET    /api/rankings?projectId=
POST   /api/rankings/keywords
POST   /api/rankings/keywords/:keywordId/refresh
DELETE /api/rankings/keywords/:keywordId

GET    /api/google-search-console/connect?projectId=
GET    /api/google-search-console/callback
GET    /api/google-search-console/properties?projectId=
POST   /api/google-search-console/property
POST   /api/google-search-console/sync
GET    /api/google-search-console/overview?projectId=
DELETE /api/google-search-console/connection
```

### Variables operativas del Bloque 6

Backend (`server` en Vercel):

```text
DATAFORSEO_LOGIN=<login privado>
DATAFORSEO_PASSWORD=<password privado>
GOOGLE_OAUTH_CLIENT_ID=<cliente OAuth web>
GOOGLE_OAUTH_CLIENT_SECRET=<secreto OAuth>
GOOGLE_OAUTH_REDIRECT_URI=https://<tu-backend>/api/google-search-console/callback
GOOGLE_TOKEN_ENCRYPTION_KEY=<secreto privado y estable>
```

En Google Cloud hay que registrar exactamente el callback y habilitar Google Search Console API. La cuenta que conecta debe tener permiso de lectura sobre la propiedad. Search Analytics utiliza OAuth y acepta dimensiones como query, page, country, device y date; Google puede devolver las filas principales antes que un listado exhaustivo. [Autorización oficial](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing?authuser=2), [Search Analytics](https://developers.google.com/webmaster-tools/v1/searchanalytics/query). DataForSEO requiere Basic Auth en backend. [Documentación oficial](https://docs.dataforseo.com/v3/auth/).

## Bloque 7 — GEO / AEO con evidencia, no “AI rank” ficticio

### Problema que resuelve

El MVP debe responder si la marca aparece en respuestas generadas por IA, con qué competidores y en qué fuentes se apoya la respuesta.

### Implementar

- Catálogo inicial de 10–20 prompts por proyecto, basado en categoría, país, idioma y competidores; el usuario puede revisar y activar prompts.
- Ejecuciones separadas por proveedor: OpenAI, Gemini y Perplexity, con modelo/versionado, fecha y respuesta original almacenada de forma segura.
- Extracción determinista posterior: marca mencionada/no mencionada, posición cuando el formato lo permita, competidores mencionados, URLs/fuentes citadas y fragmentos de evidencia.
- Métricas honestas: share of voice, porcentaje de prompts con mención, citas y cobertura por proveedor. Nunca “posición en ChatGPT” si la respuesta no tiene un ranking real.
- Scheduling limitado: 1–2 corridas semanales, reintentos individuales por proveedor y presupuesto por proyecto.
- UI AI Visibility: overview, prompts, fuentes y detalle de ejecución.

### No implementar

- Probar prompts ilimitados, interpretar opiniones subjetivas como ranking o generar contenido automáticamente.

### Resultado verificable

El usuario puede abrir un prompt y comprobar exactamente qué proveedor respondió, si mencionó su marca, a quién citó y contra qué competidores quedó invisible.

### Implementación aplicada — 28 de agosto de 2026

- `AiVisibilityProfile` guarda marca, aliases, categoría, idioma, país y competidores por proyecto. Al crearse hereda el nombre, dominio, país e idioma del proyecto, pero la categoría requiere validación explícita del usuario antes de crear prompts o gastar proveedores.
- Las diez plantillas iniciales se generan de forma determinista a partir de categoría, país y competidores. `AiPrompt` permite revisar, activar/desactivar y crear prompts manuales; no se usa un LLM para inventar el catálogo.
- Una ejecución crea `AiVisibilityRun` y jobs persistentes separados por `prompt × proveedor`. Un problema con un proveedor termina solo ese resultado y la ejecución queda `partial` si otros proveedores responden. El bloqueo por proyecto evita carreras y consumo duplicado.
- Los adaptadores OpenAI, Gemini y Perplexity comparten un contrato: texto, modelo, request id, uso/costo si el proveedor lo entrega, respuesta original cifrada y citas exactas devueltas por ese proveedor. Un proveedor sin clave aparece como no disponible y no se ejecuta.
- El extractor posterior no usa IA: detecta aliases de marca/competidores, conserva oraciones de evidencia y registra orden solo cuando la respuesta contiene una lista numerada verificable. La UI lo llama “orden en lista”, nunca ranking.
- `AiCitation` conserva URLs realmente devueltas; `AiMention` conserva marca/competidor y evidencia. Las métricas futuras se calcularán sobre estas entidades, no sobre texto reconstruido o inferido.
- La UI añade Visibilidad IA, formulario de perfil, revisión de prompts, selección de proveedores, historial de ejecuciones y detalle de respuesta/citas. Explica que los prompts se envían a los proveedores seleccionados y que Vercel Hobby no habilita monitoreo semanal automático.

### Límites iniciales

Una unidad de consumo es `1 prompt × 1 proveedor`. Se aplica en backend una ventana móvil de 30 días: Free puede tener 5 prompts activos y 6 ejecuciones de proveedor; Pro, 15 prompts activos y 60 ejecuciones. Los límites son intencionalmente conservadores hasta observar el costo real por proveedor; ninguna pantalla promete una cuota diferente.

### Contrato de API

```text
GET    /api/ai-visibility/profile?projectId=
PUT    /api/ai-visibility/profile
GET    /api/ai-visibility/prompts?projectId=
POST   /api/ai-visibility/prompts/generate
POST   /api/ai-visibility/prompts
PATCH  /api/ai-visibility/prompts/:promptId
DELETE /api/ai-visibility/prompts/:promptId
POST   /api/ai-visibility/runs
GET    /api/ai-visibility/runs?projectId=
GET    /api/ai-visibility/runs/:runId
GET    /api/ai-visibility/results/:resultId
```

### Variables operativas del Bloque 7

Backend (`server` en Vercel):

```text
OPENAI_API_KEY=<clave privada>
OPENAI_GEO_MODEL=gpt-5-mini
GEMINI_API_KEY=<clave privada>
GEMINI_GEO_MODEL=gemini-2.5-flash
PERPLEXITY_API_KEY=<clave privada>
PERPLEXITY_GEO_MODEL=sonar
AI_RESULT_ENCRYPTION_KEY=<secreto estable y privado>
```

Al menos una clave de proveedor y `AI_RESULT_ENCRYPTION_KEY` son necesarias para ejecutar. No se exponen al cliente ni a logs. No cambiar `AI_RESULT_ENCRYPTION_KEY` después de guardar resultados porque impediría descifrarlos. OpenAI soporta web search desde Responses, Gemini devuelve grounding/citas con Google Search y Perplexity Sonar devuelve texto, citas y resultados de búsqueda. [OpenAI](https://developers.openai.com/api/reference/cli/resources/responses/methods/create), [Gemini](https://ai.google.dev/gemini-api/docs/google-search), [Perplexity](https://docs.perplexity.ai/api-reference/sonar-post).

## Bloque 8 — Competitors + Opportunity Engine

### Problema que resuelve

Datos dispersos no son una decisión. Este bloque transforma las diferencias SEO/GEO/competencia en una lista corta de acciones priorizadas.

### Implementar

- Comparación por competidor a partir de datos ya obtenidos: presencia en SERP, keywords, prompts GEO y fuentes/citas.
- Modelo `Opportunity` y `OpportunityEvidence`, con enlaces a auditorías, ranking, métricas GSC, resultados GEO y competidor.
- Reglas de oportunidades iniciales y explicables:
  - páginas indexables con problemas técnicos de alto impacto;
  - queries con muchas impresiones, posición aproximada 8–20 y CTR bajo;
  - keywords donde un competidor aparece y el proyecto no;
  - prompts AI donde un competidor es mencionado y el proyecto no;
  - fuentes repetidas que citan competidores y no al proyecto.
- Score de oportunidad basado en impacto, confianza, esfuerzo y frescura de la evidencia; no una caja negra de IA.
- Recomendación generada por IA solo después de reunir evidencia, siempre mostrando sus fuentes y sin modificar el sitio del cliente.

### No implementar

- Autopilot, edición de WordPress/Webflow/Shopify ni recomendaciones sin evidencia fuente.

### Resultado verificable

El usuario obtiene una lista de 5–10 acciones priorizadas y puede abrir cada una para entender problema, evidencia, competidor y siguiente paso.

## Bloque 9 — UX de decisión y beta operable

### Por qué no es “polish”

La UX se construye mínimamente en cada bloque, pero aquí se unifica el recorrido completo. Sin ella, los datos no se convierten en una acción clara y el producto se percibe como un dashboard confuso.

### Implementar

- Navegación definitiva: Overview, SEO, AI Visibility, Competitors, Opportunities y Settings.
- Overview que muestra solamente datos existentes: último análisis, estado de jobs, cambios de ranking, visibilidad AI y oportunidad principal.
- Estados de carga, vacíos, error parcial, proveedor no conectado y límite de plan para cada módulo.
- Tablas y filtros coherentes por proyecto; comparación temporal y enlaces desde una oportunidad a su evidencia.
- Onboarding que impulsa el primer valor: dominio → competidores → Search Console opcional → primera auditoría.
- Responsive y accesibilidad de flujos principales, no un rediseño completo por estética.

### No implementar

- Rediseños repetidos, animaciones sin propósito, reportes públicos, PDF o exportaciones antes de validar uso.

### Resultado verificable

Un usuario nuevo entiende qué conectar, qué se está procesando, qué dato tiene y cuál es la siguiente acción recomendada sin leer documentación.

## Bloque 10 — Producción, límites y observabilidad

### Implementar

- Pruebas de contratos, ownership, jobs, idempotencia y transformadores de proveedores.
- Rate limits, presupuestos de proveedor y límites Free/Pro aplicados en backend.
- Variables de entorno validadas al iniciar, sin secretos en cliente ni logs.
- Logs estructurados por `projectId`, `jobId`, proveedor y request id; alertas básicas de fallos repetidos.
- Verificación de Mercado Pago, acceso Pro y degradación segura si billing/proveedores fallan.
- Prueba de producción del flujo completo con un proyecto real y datos trazables.

### Resultado verificable

Una beta que puede cobrar, limitar consumo, recuperarse de errores de proveedor y permitir investigar un problema sin adivinar.

### Implementación aplicada — preparación de lanzamiento

- `GET /api/integrations/status` requiere sesión y expone únicamente booleanos de disponibilidad de las integraciones; no serializa secretos ni URIs.
- El dashboard muestra el estado de DataForSEO, OAuth de Search Console, proveedores de IA/cifrado y PageSpeed, con enlaces a cada flujo.
- El motor de oportunidades ya no crea recomendaciones genéricas al abrir una pantalla. La evaluación es explícita y solo persiste oportunidades que tengan evidencia de auditoría, rankings, Search Console o visibilidad IA.
- La lista operativa de configuración y prueba de producción está en `docs/operations/mvp-launch-checklist.md`.

## Lo que queda explícitamente fuera del MVP

- Links públicos, PDF/CSV y reportes semanales.
- Generación masiva de artículos/briefs/landing pages.
- Aplicar cambios automáticamente a WordPress, Webflow, Shopify o GitHub.
- Equipos, roles, permisos complejos y microservicios.
- Local SEO, backlinks, social media y link building automatizado.
