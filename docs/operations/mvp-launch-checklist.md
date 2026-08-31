# Checklist de lanzamiento MVP

Este documento sirve para validar una instalación antes de invitar usuarios. No contiene ni solicita secretos.

## 1. Backend y base de datos

- En MongoDB Atlas, autorizar la IP que usará el backend o configurar el acceso de red que corresponda a Vercel.
- Definir `MONGODB_URI` y `JWT_SECRET` solo en el backend.
- Abrir `GET /health`: debe responder `200` con `database: "connected"`.
- Si responde `DATABASE_UNAVAILABLE`, revisar Atlas Network Access y la URI antes de probar autenticación o pagos.

## 2. Pagos

- Definir `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `FRONTEND_URL` y `CORS_ORIGINS` en el backend.
- Configurar en Mercado Pago el webhook público `/api/payments/webhook` del backend de producción.
- Crear una suscripción de prueba con comprador y vendedor distintos, y comprobar que el usuario pasa a Pro tras la notificación.

## 3. Datos SEO

- Para rankings, definir `DATAFORSEO_LOGIN` y `DATAFORSEO_PASSWORD`; crear una keyword y comprobar una medición con fuente y fecha.
- Para Search Console, registrar el callback exacto, definir las cuatro variables `GOOGLE_OAUTH_*` / `GOOGLE_TOKEN_ENCRYPTION_KEY`, conectar una propiedad y sincronizar.
- Al terminar correctamente una medición de ranking o una sincronización de Search Console, las oportunidades se recalculan solas usando esa evidencia. **Re-evaluar oportunidades** queda como acción manual para volver a procesar los datos ya guardados.
- `PAGESPEED_API_KEY` es opcional: sin ella la auditoría técnica continúa, pero las métricas Lighthouse/CrUX aparecen no disponibles.
- Una auditoría lee HTML público del servidor; no usarla como prueba de contenido que existe solamente después de ejecutar JavaScript en el navegador.

## 4. Visibilidad IA y jobs

- Definir `AI_RESULT_ENCRYPTION_KEY` y al menos un proveedor de IA antes de ejecutar una corrida GEO.
- GEO usa el país del proyecto como ubicación de búsqueda. Actualmente el onboarding admite Argentina y Estados Unidos, que se convierten a los nombres requeridos por DataForSEO. El cupo mensual cuenta únicamente respuestas de proveedor completadas; un intento fallido no consume consultas del usuario.
- Al abrir una corrida GEO activa, el backend reconcilia sus consultas hijas agotadas para evitar que una ejecución fallida permanezca mostrada como `running`.
- Una corrida GEO activa puede cancelarse desde su detalle. Se cancelan sus jobs pendientes y se conserva la evidencia de cualquier consulta ya completada.
- La generación de una solución para una oportunidad requiere `GEMINI_API_KEY` de servidor; sin esa clave el sistema informa que falta configuración y no fabrica copy genérico.
- Definir `CRON_SECRET`; cada creación de job intenta ejecutarlo inmediatamente y el cron diario sirve de recuperación.
- En Vercel Hobby, presentar la actualización como manual o diaria. No prometer monitoreo continuo ni semanal automático.
- Una auditoría activa puede cancelarse desde la pantalla SEO. La cancelación detiene sus jobs pendientes, libera el proyecto y conserva los resultados que ya hubieran terminado.
- Una auditoría de sitio, rankings o GEO no bloquean una auditoría rápida de una URL del mismo proyecto. Solo se impide ejecutar dos auditorías rápidas individuales a la vez.
- Vercel Hobby ejecuta cron como máximo una vez por día y sin precisión por minuto; no es una cola continua para auditorías largas. Para procesamiento frecuente hay que usar un scheduler externo o Vercel Pro.

## 5. Prueba de recorrido

1. Registrar una cuenta y crear un proyecto.
2. Ejecutar una auditoría de sitio y revisar una evidencia concreta.
3. Agregar una keyword y comprobar su fuente DataForSEO.
4. Conectar Search Console, elegir propiedad y sincronizar.
5. Completar el perfil GEO, revisar prompts y ejecutar un proveedor disponible.
6. Evaluar oportunidades: solo deben generarse si hay evidencia de auditoría, rankings, Search Console o GEO.
7. Abrir el dashboard y comprobar que cada conexión muestra `Listo` o `Pendiente` sin revelar secretos.

## Endpoint de diagnóstico seguro

`GET /api/integrations/status` requiere sesión y devuelve únicamente booleanos de disponibilidad para pagos, datos, IA, PageSpeed y cron. No devuelve valores de variables de entorno.
