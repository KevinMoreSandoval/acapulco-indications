# Frontend en Vercel

Este proyecto conserva Next.js y se publica por separado del backend Spring Boot.
En Vercel, seleccionar esta carpeta como **Root Directory** y **Next.js** como framework.
Usar Node.js 24, `npm ci` para instalar y `npm run build` para compilar. Conservar el
directorio de salida automático de Next.js; no usar exportación estática.

## Variables del proyecto

Configurar en Vercel, sin prefijo `NEXT_PUBLIC_`:

| Variable | Valor |
| --- | --- |
| `BACKEND_API_URL` | `https://<dominio-produccion-backend>/api/v1` |
| `BACKEND_API_TIMEOUT_MS` | `30000`, para tolerar el arranque de una instancia del backend |

El backend también se puede publicar en Vercel mediante su `Dockerfile.vercel`.
Usar su dominio estable de producción, no una URL temporal de preview. Verificar que
Deployment Protection no bloquee las llamadas del frontend al dominio de producción.

Las cookies de sesión usan HTTPS, HttpOnly y SameSite=Lax. Las llamadas al backend se
realizan desde el servidor de Next.js; el navegador no necesita credenciales de base
de datos ni SMTP. Configurar esas credenciales únicamente en el proyecto del backend.

Para previews, utilizar un backend y una base de datos de pruebas separados. Las
variables de Production no deben aplicarse automáticamente al ambiente Preview.

## Verificación antes de publicar

```sh
npm ci
npm run lint -- --max-warnings=0
npm run typecheck
npm test
npm run build
npm run test:integration
```

Las pruebas de integración usan APIs simuladas y la compilación de producción.
Las verificaciones de navegador requieren Edge; `EDGE_PATH` permite indicar su ruta.
Las fuentes Poppins están en `src/app/fonts`, con su licencia OFL. El build no consulta
Google Fonts ni necesita una conexión activa al backend de negocio.

`.vercelignore` excluye variables locales, dependencias, capturas, pruebas y resultados
de compilaciones anteriores. No cargar `.env.production.local` a Vercel: registrar
las variables en la configuración del proyecto. La plantilla es `.env.production.example`.

Una vez publicados ambos proyectos, configurar `APP_PUBLIC_URL` en el backend con el
origen HTTPS del frontend, sin `/login` ni otras rutas. Probar login, consulta de una
prueba y creación de un usuario con un correo de prueba controlado.
