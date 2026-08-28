Informe del MVP — AI Search Growth Agent
Informe del MVP — AI Search Growth Agent
1. Visión del producto
Concepto

Construir un SaaS que permita a una empresa conectar su sitio web y responder cuatro preguntas:

¿Cómo estoy posicionado en Google?
¿Cómo aparece mi marca en buscadores y respuestas generadas por IA?
¿Dónde aparecen mis competidores y yo no?
¿Qué debería hacer primero para mejorar?

El producto combina:

SEO Analyzer + Rank Tracker + GEO/AEO Analyzer + Competitor Intelligence + AI Opportunity Engine

La propuesta del MVP sería:

Connect your website. See where you're invisible on Google and AI — and what to do next.

No intentaría todavía ser un Semrush, Ahrefs o SEObot completo.

2. Objetivo del MVP

El usuario debería poder:

registrarse → añadir dominio → añadir competidores → conectar Google → ejecutar análisis → recibir información SEO/GEO → recibir oportunidades priorizadas.

El MVP termina ahí.

El producto todavía NO modifica automáticamente la web del cliente.

Eso será una evolución posterior.

3. Features principales
3.1 Autenticación y Proyectos

Necesitamos:

Sign up
Login
Logout
Recuperación de contraseña
Perfil
Cuenta personal
Uno o varios proyectos

Cada proyecto representa principalmente un sitio web.

Ejemplo:

Cuenta

Acme Inc.

Proyectos

acme.com
acme.com.ar

Para esta beta no habrá equipos, invitaciones ni permisos complejos. Cada usuario administra sus propios proyectos. La autenticación será con JWT y los datos se guardarán en MongoDB Atlas.

4. Onboarding

El onboarding debería ser extremadamente corto.

Paso 1

What's your website?

https://acme.com

Paso 2

Where do you operate?

Country: Argentina
Language: Spanish

Esto es importante porque los resultados de Google pueden variar según idioma y ubicación.

Paso 3

Who are your competitors?

Usuario añade hasta:

3 competidores

Opcionalmente el sistema puede sugerirlos más adelante.

Paso 4

Connect Google Search Console

Opcional pero fuertemente recomendado.

Google Search Console proporciona mediante API métricas como búsquedas, páginas, clics, impresiones y rendimiento orgánico del sitio del propio usuario.

Paso 5

Run first analysis

5. SEO Analyzer

Este es el módulo que empezaría construyendo tomando como referencia la base técnica del video.

Website Audit

Analizamos inicialmente:

title
meta description
H1
H2/H3
canonical
robots
sitemap
imágenes sin ALT
enlaces internos
enlaces externos
status codes
indexabilidad
longitud de contenido
schema básico

No necesitamos crawler enterprise.

Para el MVP limitaría el análisis aproximadamente a:

50-100 páginas por proyecto.

6. Performance

Utilizar:

Google PageSpeed Insights API

Nos permite obtener métricas y recomendaciones derivadas de Lighthouse relacionadas con performance y otros aspectos de calidad de la página.

Mostraríamos algo sencillo:

Performance

82 / 100

SEO

91 / 100

Accessibility

88 / 100

Y debajo:

Issues

High

Images are not properly optimized.

Medium

Missing meta description.

Low

Missing image ALT.

No quiero 100 gráficas.

7. Keyword Rank Tracker

Acá empieza la parte realmente SaaS.

Cada proyecto tendrá una lista inicial de:

10-30 keywords.

Ejemplo:

crm inmobiliario
software inmobiliario
crm whatsapp
gestión de leads inmobiliarios

Para cada keyword almacenamos periódicamente:

posición
URL posicionada
competencia
fecha
localización
dispositivo

Para esto utilizaría un proveedor especializado como DataForSEO en lugar de intentar scrapear Google nosotros mismos.

Su Google SERP API permite consultar resultados orgánicos específicos por keyword, idioma y ubicación, incluyendo endpoints más completos para SERP features.

8. Ranking History

Ejemplo:

CRM inmobiliario

Today

#8

Previous

#13

↑ 5

Y gráfica:

30 días / 90 días / 6 meses

Además:

Biggest winners

CRM inmobiliario

#15 → #8

Biggest losers

software inmobiliario

#7 → #11

9. Google Search Console

Si el usuario conecta Search Console podemos incorporar datos reales del sitio:

clicks
impressions
CTR
average position
query
landing page
country
device

Google expone estos datos mediante Search Analytics.

Esto permite detectar oportunidades muy interesantes.

Ejemplo:

12.400 impressions

Position #11

CTR 0.8%

Entonces:

Opportunity

You're receiving significant impressions but you're just outside the first page.

10. GEO / AEO Analyzer

Este sería nuestro segundo gran módulo.

Lo llamaría dentro del producto:

AI Visibility

No “ChatGPT Rank Tracker”.

Porque las respuestas generativas no funcionan igual que una SERP tradicional.

11. AI Prompts

La plataforma genera automáticamente prompts relacionados con el negocio.

Ejemplo para un CRM inmobiliario:

Best CRM for real estate agencies

CRM for real estate agents with WhatsApp

Best software for managing real estate leads

HubSpot alternatives for real estate agencies

How should a small real estate agency manage leads?

Inicialmente:

10-20 prompts por proyecto.

El usuario también puede:

+ Add prompt

12. AI Engines

Para el MVP utilizaría tres fuentes:

OpenAI

Responses API + Web Search.

La Responses API actualmente permite usar búsqueda web como herramienta y obtener respuestas basadas en información de Internet.

Gemini

Gemini API utilizando Google Search grounding, que permite generar respuestas respaldadas por búsquedas web actuales.

Perplexity

Sonar proporciona respuestas generadas con búsqueda web y citas.

13. Importante: qué estamos midiendo realmente

No afirmaría:

“Sos #3 en ChatGPT.”

Las APIs no representan necesariamente exactamente todas las respuestas que un usuario verá en las aplicaciones de consumo.

Nuestro producto mediría experimentalmente:

Mention Rate

¿Cuántas respuestas mencionan tu marca?

Ejemplo:

17 / 50

34%

Citation Rate

¿Cuántas respuestas citan tu dominio?

8 / 50

16%

Share of Voice

De todas las marcas detectadas:

HubSpot — 38%
Pipedrive — 27%
Salesforce — 21%
You — 14%

Competitor Gap

Prompts donde:

competidor aparece

pero

vos no aparecés.

Esta métrica me parece especialmente importante.

14. Citations / Sources

Guardaríamos todas las URLs utilizadas como fuentes en las respuestas.

Ejemplo:

Most influential sources

G2

38 citations

Reddit

31

Capterra

27

Forbes

14

Y podríamos descubrir:

G2 aparece en 18 prompts donde tu competidor es recomendado.

Eso crea una oportunidad GEO.

15. Competitor Intelligence

El usuario selecciona hasta:

3 competidores.

El sistema compara:

Google
rankings
keywords
páginas posicionadas
AI
mentions
citations
share of voice
prompts ganados/perdidos

Ejemplo:

You vs Competitor

AI visibility

24% vs 46%

Google keywords Top 10

14 vs 37

AI citations

18 vs 52

16. Opportunity Engine

Esta debería ser la feature central del producto.

No quiero que el usuario tenga que interpretar 80 métricas.

Todo el sistema termina aquí:

Opportunities

La plataforma procesa:

SEO




Rankings




Search Console




GEO




Competidores

↓

y genera acciones.

Ejemplo 1
🔥 High Opportunity

CRM inmobiliario con WhatsApp

Google position

#13

Monthly potential

High

AI Visibility

8%

Competitor

51%

Why this matters

Tu competidor aparece en Google y en múltiples respuestas generadas por IA mientras tu marca tiene poca presencia.

Recommended actions
crear landing específica
mejorar title/H1
añadir sección comparativa
añadir FAQ
conseguir presencia en dos fuentes externas
17. Opportunity Score

Cada oportunidad tendría:

Impact

High

Confidence

87%

Effort

Medium

Y un score.

Ejemplo:

Opportunity Score

92 / 100

Eso permite ordenar:

Fix first
CRM WhatsApp — 92
CRM inmobiliario — 87
Software inmobiliaria — 76
Gestión leads — 64
18. AI Action

Acá aparece el primer componente “agentic”, pero controlado.

Botón:

Generate solution

La IA genera:

title recomendado
meta description
H1
headings
FAQ
keywords
internal links
content brief
fragmentos que deberían añadirse

OpenAI Structured Outputs permite devolver resultados ajustados a esquemas definidos, algo útil para convertir el análisis del modelo en objetos estructurados y no texto libre difícil de procesar.

19. Lo que NO hará todavía

Nada de:

Apply to website

todavía.

El usuario recibe:

Suggested changes

y puede copiarlos o implementarlos manualmente.

Esto elimina del MVP:

WordPress integration
Shopify integration
Webflow integration
GitHub modifications
rollback
CMS permissions
deployment failures
version history
automatic publishing

Nos ahorra muchísimo desarrollo.

20. Pantallas del MVP
1. Landing

Marketing.

CTA:

Analyze your website

2. Login / Signup

Auth.

3. Onboarding

Dominio

↓

Localización

↓

Competidores

↓

Google Search Console

↓

First analysis

4. Overview

La pantalla más importante.

Mostraría solamente:

Search Visibility

Google Visibility

64

AI Visibility

31

Biggest change

↑ +8 positions

AI mentions

26%

Opportunities

7 opportunities found

Top Opportunity

CRM inmobiliario WhatsApp

High impact

View opportunity

21. SEO

Página:

SEO Overview

Tabs:

Overview | Rankings | Pages | Audit

Así evitamos llenar el sidebar.

22. Rankings

Tabla:

Keyword	Position	Change	URL
CRM inmobiliario	8	↑5	/crm
CRM WhatsApp	13	↑2	/whatsapp
Software inmobiliario	21	↓3	/software
23. Pages

Listado de páginas:

/

89 SEO Score

/crm

94

/whatsapp

61

Al entrar:

Page analysis

SEO

Performance

Keywords

Issues

AI recommendations

24. AI Visibility

Tabs:

Overview | Prompts | Sources | Competitors

Overview:

AI Visibility

27%

Share of Voice

18%

Citations

38

Prompts tracked

20

25. Prompts

Cada prompt muestra:

Best CRM for real estate agencies

OpenAI

✅ Mentioned

Gemini

❌ Not mentioned

Perplexity

✅ Mentioned

Competitor A

3/3

26. Sources

Listado:

G2

34 citations

Reddit

28

Capterra

21

etc.

27. Competitors

Comparativa sencilla entre:

You

Competitor A

Competitor B

Competitor C

28. Opportunities

Probablemente mi pantalla favorita.

Filtros:

All

High impact

SEO

AI Search

Technical

Cada tarjeta:

CRM WhatsApp

High impact

SEO + AI Search

Score 92

View opportunity

29. Opportunity Detail

Aquí hacemos que el producto se sienta inteligente.

The problem

Explicación.

Evidence

Google ranking

AI visibility

Competitor visibility

Citations

Recommended strategy

Acciones.

AI solution

Generate content changes

30. Settings

Sections:

Project

Domain
Country
Language

Competitors

Add / remove

Integrations

Google Search Console

Billing

Plan

Account

Profile

31. Sidebar completo

No pondría 20 elementos.

Solo:

Overview

SEO

AI Visibility

Competitors

Opportunities

Settings abajo.

Eso es suficiente.

32. Arquitectura

Para el MVP NO utilizaría microservicios.

Tampoco construiría:

frontend repo




backend repo




AI service




crawler service




worker service.

Es innecesario.

Utilizaría una arquitectura modular monolítica.

33. Frontend + Backend

Mantendremos el stack actual y lo convertiremos en un monolito modular.

Frontend

React + TypeScript + Vite + Tailwind CSS

Backend

Node.js + Express + JavaScript

Autenticación

JWT con contraseña hasheada

34. Base de datos

MongoDB Atlas con Mongoose.

Colecciones por usuario y proyecto; sin RLS ni modelo de equipos en la beta.
35. Background Jobs

Este SaaS necesita procesamiento asíncrono.

Ejemplo:

Usuario pulsa:

Run analysis

No queremos que el navegador espere mientras hacemos:

20 prompts

×

3 proveedores




30 keywords




50 páginas.

La UI simplemente crea el análisis.

↓

Job queue

↓

workers ejecutan el trabajo.

Para la beta, cada job quedará persistido en MongoDB con estado, progreso, error y reintentos. Vercel Cron disparará las actualizaciones programadas; las etapas largas se dividirán en trabajos pequeños para respetar los límites de funciones serverless.

36. Arquitectura lógica
User

↓

React

Frontend

Express API

↓

MongoDB Atlas

Usuarios, proyectos, resultados y jobs

↓

Vercel Cron + jobs persistidos

Análisis y actualizaciones programadas

↓

External APIs

Google Search Console

PageSpeed

DataForSEO

OpenAI

Gemini

Perplexity

↓

Results

MongoDB Atlas

↓

Opportunity Engine

↓

Dashboard
37. Procesamiento

Cuando el usuario crea un proyecto:

Job 1

Discover website

↓

Sitemap

↓

Pages

Job 2

Page audit

Job 3

Search Console import

Job 4

Keyword rankings

Job 5

Generate GEO prompts

Job 6

Run prompts

Job 7

Extract mentions + citations

Job 8

Generate opportunities

Todo desacoplado.

Si Gemini falla:

no muere todo el análisis.

Se reintenta exclusivamente esa tarea.

38. Modelo de datos inicial

Tablas principales:

users
projects
competitors
pages
page_audits
keywords
keyword_rankings
search_console_metrics
geo_prompts
geo_runs
geo_responses
brand_mentions
citations
opportunities
opportunity_evidence
integrations
subscriptions

No necesitamos más para V1.

39. Scheduling

No analizaría todo constantemente.

Google rankings

1 vez/día

o incluso inicialmente:

3 veces por semana

GEO

1-2 veces por semana

Technical audit

1 vez por semana

Search Console

1 vez/día

Esto mantiene bajo control:

costes
rate limits
procesamiento
ruido estadístico

Vercel Cron iniciará los refresh y MongoDB mantendrá el estado de cada ejecución. No dependemos de un worker permanente para la beta.

40. Billing

Mercado Pago ya está integrado para el plan Pro mensual. El backend crea suscripciones, valida Webhooks y actualiza el acceso del usuario. Durante la beta se ofrece un único plan Pro; Starter y otros precios quedan fuera del alcance.

41. Deploy
Frontend/API
Vercel

React y Express se despliegan como proyectos separados en Vercel.

Database/Auth
MongoDB Atlas + JWT
Background processing
Vercel Cron + jobs persistidos en MongoDB
Domain

Custom domain

Monitoring
Vercel Logs y alertas básicas de errores.

42. Repositorio

Para este proyecto:

Monorepo

Un repositorio con dos aplicaciones:

/cliente

React, rutas y UI.

/server

Express, modelos Mongoose, servicios, controladores, rutas y tareas programadas.

La organización por módulos será `projects`, `analysis`, `rankings`, `ai-visibility`, `opportunities` y `billing`.

No necesitamos múltiples repositorios.

43. Fases de desarrollo
FASE 0 — Definición
6-8 horas
scope
wireframes
arquitectura
DB schema
APIs
modelo de proyectos
naming temporal
44. FASE 1 — Foundation
12-18 horas
React + Vite
Express
MongoDB Atlas
JWT
proyecto
project
layout
sidebar
onboarding
modelos Mongoose
validación de ownership

Resultado:

usuario puede registrarse y crear proyecto.

45. FASE 2 — SEO Engine
25-35 horas
sitemap parser
page crawler
metadata extraction
PageSpeed
SEO issues
keyword model
DataForSEO
rankings
history
Search Console

Resultado:

SEO Analyzer funcional.

Este es aproximadamente el punto al que nos ayuda muchísimo haber construido previamente el proyecto del video.

46. FASE 3 — GEO Engine
30-40 horas
prompt generation
prompt manager
OpenAI integration
Gemini integration
Perplexity integration
citation parsing
mentions
competitor detection
share of voice
visibility metrics
snapshots

Resultado:

GEO Analyzer funcional.

47. FASE 4 — Opportunity Engine
18-25 horas
scoring
SEO opportunities
GEO opportunities
competitor gaps
evidence
AI recommendations
Generate Solution
statuses

Resultado:

El SaaS deja de ser solamente un dashboard.

48. FASE 5 — UX / Visualization
12-18 horas
charts
loading states
job progress
empty states
tables
filters
responsive
polish
49. FASE 6 — Jobs / Reliability
12-18 horas
jobs persistidos en MongoDB
Vercel Cron
scheduled jobs
retries
provider failures
rate limiting
API budgets
duplicate prevention
job tracking
50. FASE 7 — Production
15-25 horas
error handling
security
revisión de ownership
API key protection
testing
production DB
logging
Vercel Logs
Vercel
domain
environment variables
production testing
51. Tiempo total estimado

Para una persona con base técnica + uso intensivo de IA para programar:

MVP Beta

130-170 horas

aproximadamente.

Con bastante ayuda de:

ChatGPT/Codex
Cursor
Claude
agentes de programación
generación de componentes
debugging asistido
SQL generado
tests generados
52. En tiempo calendario

Si trabajás:

40 h/semana

3.5-5 semanas

25 h/semana

5-7 semanas

15 h/semana

9-12 semanas

Estas son horas efectivas de desarrollo; no incluyen semanas enteras perdidas rediseñando cosas o añadiendo features fuera del MVP.

53. Con la base del proyecto del video

Si primero construimos correctamente el proyecto del tutorial y reutilizamos aprendizaje/código:

podríamos ahorrar aproximadamente:

15-30 horas.

Especialmente en:

UI
arquitectura
domain analysis
API flow
dashboards
auth
conceptos SEO

Entonces considero razonable apuntar a:

~120-150 horas

desde una buena base hasta una beta funcional desplegada.

No significa 120 horas escribiendo código manualmente.

Una buena parte será:

debugging

integraciones

datos inconsistentes

edge cases

diseño de métricas

testing.

Eso es lo que la IA todavía no hace desaparecer.

54. Lo que NO entra en esas 120-150 h

No incluiría:

❌ WordPress auto-publishing

❌ Shopify

❌ Webflow

❌ GitHub Agent

❌ automatic website edits

❌ backlinks database

❌ massive crawler

❌ thousands of keywords

❌ programmatic SEO

❌ content generation system

❌ automatic blog publishing

❌ AI writing calendar

❌ agencies / white label

❌ team permissions complejos

❌ 10 AI providers

❌ local SEO

❌ social media

❌ automatic link building

Porque convertiríamos un proyecto de un mes en uno de seis.

55. Qué considero “MVP terminado”

Para mí podemos decir MVP DONE cuando una persona pueda entrar desde Internet y hacer esto:

1.

Crear cuenta.

2.

Añadir:

mycompany.com

3.

Añadir tres competidores.

4.

Conectar Search Console.

5.

Esperar que termine el análisis.

6.

Ver:

SEO health

Google rankings

AI visibility

competitor visibility

citations

7.

Abrir:

Opportunities

8.

Ver:

These are the 5 actions most likely to improve your search visibility.

9.

Abrir una oportunidad.

10.

Pulsar:

Generate solution

y recibir acciones concretas.

Eso ya es un producto vendible/testeable.

56. Evolución después del MVP

Después viene lo realmente potente.

V1.1

Notifications

Weekly report

Mejoras de billing con Mercado Pago

More prompts

More keywords

V1.2
Content Intelligence

El agente genera:

briefs
articles
landing pages
comparisons
FAQ
V2
Fix with AI

WordPress integration.

El agente dice:

Encontré este problema.

↓

Preparé el cambio.

↓

Review

↓

Apply

V2.5

Webflow

Shopify

GitHub

V3
Autonomous Search Growth Agent

El usuario establece:

Increase organic visibility.

Y el sistema continuamente:

detecta

↓

analiza

↓

prioriza

↓

propone

↓

ejecuta

↓

mide resultados

↓

aprende de los cambios.

Ahí ya nos acercamos a la visión grande.

57. Prioridad de construcción

El orden que recomiendo es:

1. Construir el proyecto del video

Aprender y reutilizar conceptos.

↓

2. Limpiarlo / reorganizar arquitectura

Convertir tutorial → foundation.

↓

3. SEO Analyzer real

↓

4. Rank Tracker real

↓

5. GEO Analyzer

↓

6. Competitors

↓

7. Opportunity Engine

↓

8. AI recommendations

↓

9. Deploy Beta

↓

10. Conseguir usuarios

Y recién entonces:

Agent / Autopilot.
58. Resumen técnico

Frontend

React + TypeScript + Vite

UI

Tailwind CSS

Backend

Node.js + Express REST API

Database

MongoDB Atlas / Mongoose

Auth

JWT + bcrypt

SEO data

Google Search Console
PageSpeed Insights
DataForSEO

GEO

OpenAI Responses API
Gemini API
Perplexity Sonar

AI Intelligence

OpenAI

Jobs

Vercel Cron + jobs persistidos en MongoDB

Billing

Mercado Pago Subscriptions

Monitoring

Vercel Logs

Hosting

Vercel

Repository

GitHub

59. Mi estimación final
Complejidad

Media/Alta

No por el CRUD ni por el dashboard.

Lo complicado será conseguir que:

los datos sean buenos y las recomendaciones sean realmente útiles.

Tiempo MVP con IA + conocimientos técnicos

120-170 horas

Tiempo full-time

aproximadamente:

4-5 semanas

Tiempo trabajando 20-25 h semanales

aproximadamente:

6-8 semanas

Equipo necesario inicialmente

1 developer.

No contrataría backend + frontend + AI engineer para validar esto.

Mayor riesgo

No es la programación.

Es conseguir que el usuario mire una oportunidad y piense:

“Esto tiene sentido. Voy a hacerlo.”

Si conseguimos eso, después sí tiene muchísimo sentido avanzar hacia:

“¿Querés que lo haga por vos?”

Y ahí nace el verdadero AI Search Growth Agent.
