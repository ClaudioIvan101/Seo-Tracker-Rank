# 🚀 Guía de Despliegue en Producción (Rankora)

Esta guía detalla los pasos para desplegar el backend y frontend en producción (ej. Vercel, Render o VPS) con todas las integraciones activas y seguras.

---

## 1. Variables de Entorno para el Backend (`server`)

Configura estas variables en tu proveedor de hosting (ej. Vercel Project Settings > Environment Variables):

| Variable | Descripción | Ejemplo / Valor |
| :--- | :--- | :--- |
| `NODE_ENV` | Entorno de ejecución | `production` |
| `PORT` | Puerto de escucha | `5000` |
| `FRONTEND_URL` | URL pública del cliente frontend | `https://seo-track-client.vercel.app` |
| `CORS_ORIGINS` | Orígenes permitidos (separados por coma) | `https://seo-track-client.vercel.app` |
| `MONGODB_URI` | Cadena de conexión MongoDB Atlas | `mongodb+srv://...` |
| `JWT_SECRET` | Secreto para firmar tokens JWT | `cadena_secreta_fuerte_64_caracteres` |
| `AI_RESULT_ENCRYPTION_KEY` | Clave secreta para cifrado AES-256 de respuestas de IA | `clave_hex_64_caracteres` |
| `GOOGLE_TOKEN_ENCRYPTION_KEY` | Clave secreta para cifrado de tokens OAuth | `clave_hex_32_caracteres` |
| `DATAFORSEO_LOGIN` | API Login oficial de DataForSEO | `tu_api_login` |
| `DATAFORSEO_PASSWORD` | API Password de DataForSEO | `tu_api_password` |
| `BROWSERBASE_API_KEY` | API Key de Browserbase para scraping de páginas | `bb_live_...` |
| `PAGESPEED_API_KEY` | Google PageSpeed Insights API Key | `AIzaSy...` |
| `GEMINI_API_KEY` | Google Gemini API Key | `AIzaSy...` |
| `MP_PUBLIC_KEY` | Clave pública de Mercado Pago | `APP_USR-...` o `TEST-...` |
| `MP_ACCESS_TOKEN` | Token de acceso de Mercado Pago | `APP_USR-...` o `TEST-...` |
| `MP_WEBHOOK_SECRET` | Secreto de firma del Webhook de Mercado Pago | `secreto_webhook_mp` |
| `PRO_PRICE_ARS` | Precio mensual del Plan Pro en ARS | `26600` |
| `PRO_REFERENCE_USD` | Precio de referencia en USD | `19` |
| `CRON_SECRET` | Token de autorización para tareas de cron | `clave_secreta_cron` |

---

## 2. Variables de Entorno para el Frontend (`cliente`)

Configura en el proyecto de Vercel del Frontend:

| Variable | Descripción | Ejemplo / Valor |
| :--- | :--- | :--- |
| `VITE_BACKEND_URL` | URL pública del Backend desplegado | `https://tu-backend.vercel.app` (sin barra final) |

---

## 3. Configuración del Webhook de Mercado Pago

1. Ingresa a tu panel de desarrollador en [Mercado Pago Developers](https://www.mercadopago.com/developers/panel/app).
2. En la sección **Webhooks / Notificaciones IPN**, agrega la URL de producción:
   ```
   https://tu-backend.vercel.app/api/payments/webhook
   ```
3. Selecciona los eventos: `subscriptions` y `payments`.
4. Copia el **Secret de Firma** y configúralo en la variable `MP_WEBHOOK_SECRET` del Backend.

---

## 4. Verificación de Salud del Sistema (Health Check)

Una vez desplegado el backend, puedes monitorear el estado del servicio en:
```bash
curl https://tu-backend.vercel.app/health
```
**Respuesta esperada:**
```json
{
  "success": true,
  "status": "ready",
  "database": "connected",
  "requestId": "..."
}
```

---

## 5. Comandos de Verificación Local

Antes de hacer deploy a producción, puedes validar todo ejecutando:

```bash
# Probar el Backend
cd server
npm test

# Compilar el Frontend
cd ../cliente
npm run build
```
