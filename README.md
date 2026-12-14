# Indicaciones de laboratorio — Centro de Salud Acapulco

Frontend con Next.js 16 (App Router), React 19 y TypeScript. La consulta pública está en `/test-indications` y el formulario institucional en `/login`.

Despliegue: [Producción en Vercel](PRODUCTION.md). Las fuentes Poppins se sirven
localmente desde `src/app/fonts` y conservan su licencia OFL.

Dominio de la web: [acapulco-indications.vercel.app](https://acapulco-indications.vercel.app/test-indications).
El dominio de la API se configura por separado en `BACKEND_API_URL`.

## Requisitos y módulos

- Node.js 24 y npm; instalar dependencias con `npm ci` usando `package-lock.json`.
- Backend Spring Boot accesible desde el servidor de Next.js.
- Edge para ejecutar las verificaciones de navegador de las pruebas de integración.

| Ruta | Función |
| --- | --- |
| `/test-indications` | Catálogo público, búsqueda y filtros por categoría. |
| `/test-indications/[id]` | Descripción, condiciones, muestras, preparación e interpretación. |
| `/login` | Acceso institucional. |
| `/crear-contrasena` | Definir la contraseña mediante una invitación por correo. |
| `/admin` y `/admin/pruebas` | Dashboard del laboratorio y administración de pruebas. |
| `/superadmin` | Indicadores y gráficos. |
| `/superadmin/pruebas` | Consulta de pruebas y autoría. |
| `/superadmin/reportes` | Exportación de reportes CSV. |
| `/superadmin/usuarios` | Gestión de usuarios y reenvío de invitaciones. |
| `/cuenta` | Información básica de la sesión y cierre de sesión. |

El login está conectado al backend mediante Server Actions y el cliente HTTP de servidor. La sesión utiliza un token Bearer en una cookie HttpOnly. El catálogo, las categorías y el detalle de indicaciones consultan datos reales; las aperturas de detalle registran visitas anónimas.

La API utiliza tokens Bearer. Su documentación está disponible en desarrollo mediante
[Swagger UI](http://localhost:8080/swagger-ui/index.html) y
[OpenAPI JSON](http://localhost:8080/v3/api-docs). El perfil `prod` del backend desactiva
esas rutas de documentación.

## Ambientes local y producción

Los archivos deben estar en la raíz, junto a `package.json`.

| Archivo | Uso | Git |
| --- | --- | --- |
| `.env.development.example` | Plantilla de desarrollo | Versionado |
| `.env.development.local` | Configuración para `npm run dev` | Ignorado |
| `.env.production.example` | Plantilla de producción | Versionado |
| `.env.production.local` | Configuración para `npm run build` y `npm start` | Ignorado |

En un clon nuevo, copiar las plantillas sin sobrescribir configuraciones existentes.
En Vercel, registrar las variables en el proyecto en lugar de subir archivos `.local`.

| Variable | Local | Producción | Uso |
| --- | --- | --- | --- |
| `BACKEND_API_URL` | `http://localhost:8080/api/v1` | `https://<backend>.vercel.app/api/v1` | Base de peticiones desde el servidor de Next.js |
| `BACKEND_API_TIMEOUT_MS` | `10000` | `30000` | Límite de espera en milisegundos |

La base incluye `/api/v1`; los servicios agregan rutas relativas como `auth/me`, sin repetir ese prefijo. El cliente valida una URL HTTP(S) y un timeout entero positivo. Sin URL, las solicitudes fallan sin recurrir al backend de desarrollo. El build puede completarse sin URL porque las páginas autenticadas se resuelven por solicitud.

Estas variables son privadas del servidor. No agregar `NEXT_PUBLIC_`: la arquitectura propuesta llama al backend desde Next.js. No configurar contraseñas de usuarios ni credenciales Basic globales en estos archivos.

### Desarrollo

```powershell
npm ci
# Solo en un clon nuevo, si el archivo local no existe:
Copy-Item .env.development.example .env.development.local
npm run dev
```

Levantar el backend en `http://localhost:8080`. Abrir `http://localhost:3000/login` o `http://localhost:3000/test-indications`. Reiniciar Next.js después de cambiar variables.

### Comprobar producción localmente

```powershell
# Solo si no existe una configuración de producción:
Copy-Item .env.production.example .env.production.local
# Completar BACKEND_API_URL con la dirección real antes de continuar.
npm run build
npm start
```

La URL de producción queda vacía hasta disponer de la dirección real. En hosting administrado, configurar las variables en el servicio, disponibles al ejecutar Next.js y también al compilar si el build las requiere. Usar HTTPS para comunicaciones autenticadas. No desplegar archivos locales de desarrollo.

Prioridad de Next.js: entorno del proceso, `.env.<ambiente>.local`, `.env.local`, `.env.<ambiente>` y `.env`. Evitar un `.env.local` común con la URL de desarrollo porque podría afectar producción si falta la variable específica. Los comandos asignan `development` o `production`; no establecer `NODE_ENV=local`.

### Desplegar ambos proyectos en Vercel

Crear dos proyectos independientes:

| Proyecto | Root Directory | Framework |
| --- | --- | --- |
| Frontend | `lab-indications`, si el repositorio contiene ambas carpetas | Next.js |
| Backend | `acapulco-indications`, si el repositorio contiene ambas carpetas | Container |

Si cada proyecto tiene su propio repositorio, usar la raíz de ese repositorio.
El backend incluye `Dockerfile.vercel` y `vercel.json` para ejecutar Spring Boot.
PostgreSQL debe ser externo y persistente.

Para el frontend, usar Node.js 24, `npm ci` y `npm run build`, manteniendo el directorio
de salida automático de Next.js. Configurar `BACKEND_API_URL` con el dominio estable
de producción del backend e incluir `/api/v1`. En el backend, configurar
`APP_PUBLIC_URL=https://<frontend>.vercel.app`, sin rutas adicionales.

Los dominios de ejemplo deben reemplazarse por los reales. Mantener los ambientes
Preview y Production separados. `.vercelignore` excluye archivos locales, pruebas y
resultados de compilaciones anteriores de la carga mediante Vercel CLI; los archivos
con credenciales también están excluidos de Git. Consultar [PRODUCTION.md](PRODUCTION.md)
para las variables, conectividad y comprobaciones del despliegue.

## Arquitectura

La paleta se aplica por flujo. Superadmin define `data-theme="superadmin"` y utiliza
`#212121` con acentos `#11ed85`; botones, gráficos, formularios y menús comparten esas
variables. Los menús de Radix que salen al `body` reciben el mismo tema explícitamente.
Los demás flujos conservan el azul principal `#104c80` de indicaciones. No aplicar el
verde de superadmin en `:root` ni directamente a componentes compartidos.

El navegador llama al mismo origen de Next.js. La autenticación usa Server Actions; las páginas públicas y protegidas consultan servicios desde Server Components. Un Route Handler registra las aperturas del detalle. Solo el servidor lee las variables y construye las llamadas al backend.

```mermaid
flowchart LR
    Browser["Navegador: formulario y filtros"] --> Routes["Next.js: Route Handlers /api/*"]
    Browser --> Actions["Server Actions: login y logout"]
    Actions --> Client
    Routes --> Services["Servicios por funcionalidad"]
    Pages["Server Components"] --> Services
    Services --> Client["Cliente HTTP de servidor"]
    Env["Variables del ambiente"] --> Client
    Client --> Backend["Backend /api/v1"]
```

| Capa | Responsabilidad |
| --- | --- |
| `src/lib/api/api-client.ts` | Cliente exclusivo del servidor; valida configuración, limita las rutas a la base configurada, aplica timeout y `no-store`, e interpreta errores. |
| `src/features/auth/services/` | Resuelve la cookie, consulta `auth/me` y protege páginas por rol. |
| `src/features/auth/actions.ts` | Server Actions de login y logout; validan entradas y administran la cookie. |
| `src/features/tests/services/` | Consulta todas las páginas de tipos, pruebas y secciones públicas; adapta y ordena los detalles. |
| `src/features/tests/components/analysis-view-tracker/` | Registra una apertura tras mostrar correctamente el detalle en una pestaña visible. |
| `src/app/api/tests/[id]/views/` | Valida UUID de prueba, UUID de visitante y origen; reenvía el evento público sin credenciales ni fecha del navegador. |
| Hooks y componentes | Muestran carga, validación, errores y resultados. No persisten contraseñas ni acceden al token. |

Las lecturas del catálogo se realizan directamente en servidor; el navegador solo envía eventos a `/api/tests/{id}/views`. No puede suministrar una URL arbitraria para consultar. Login y logout se ejecutan mediante Server Actions.

## Contrato de integración

Rutas relativas a `BACKEND_API_URL`. La autenticación vigente utiliza Bearer; Basic es una opción de compatibilidad del backend, deshabilitada por defecto.

| Operación | Acceso documentado | Uso |
| --- | --- | --- |
| `GET analysis-types` y `GET analysis-types/{id}` | Público | Tipos de análisis |
| `GET sample-types` y `GET sample-types/{id}` | Público | Tipos de muestra |
| `GET laboratory-analyses` y `GET laboratory-analyses/{id}` | Público | Catálogo y detalle |
| `GET laboratory-analyses/{analysisId}/conditions` | Público | Condiciones |
| `GET laboratory-analyses/{analysisId}/indications` | Público | Indicaciones |
| `GET laboratory-analyses/{analysisId}/interpretations` | Público | Interpretaciones |
| `POST laboratory-analyses/{analysisId}/views` | Público | Registrar visita con `{ "visitorId": "UUID" }` |
| `POST auth/login` | Público | Email y contraseña; devuelve token y expiración |
| `POST auth/password-setup` | Público con token de invitación válido | Establecer la primera contraseña |
| `GET auth/me` | Bearer | Email, roles y permisos vigentes del usuario activo |
| `POST auth/logout` | Bearer | Revoca el token actual |
| Escrituras de catálogo y `PUT laboratory-analyses/{id}/publication` | Bearer y permisos | Crear, editar, eliminar y publicar |
| Rutas de usuarios, roles y permisos | `SUPER_ADMIN` y permiso correspondiente | Administración |
| `GET statistics/views` y rutas de auditoría | `SUPER_ADMIN` | Estadísticas y trazabilidad |

En el módulo de laboratorio, **Eliminar prueba** oculta la prueba del listado y de la
consulta pública. El administrador no ve una sección de archivadas ni puede restaurarlas.
Las antiguas URLs con `archived=true` redirigen al listado normal y los detalles de
pruebas eliminadas no están disponibles. El backend conserva contenido, muestras,
estadísticas y auditoría mediante archivado lógico; la consulta interna y restauración
quedan reservadas al superadministrador con los permisos correspondientes.
La confirmación de eliminación bloquea nuevos envíos tras el éxito hasta cerrar el modal.

Los listados de tipos, análisis y sus secciones usan `page` desde `0` y `size` entre `1` y `100`, por defecto `20`. La respuesta contiene `content`, `page`, `size`, `totalElements` y `totalPages`.

`GET laboratory-analyses` solo documenta `page` y `size`: no hay parámetros de búsqueda ni filtro por tipo. Se cargan todas las páginas de un catálogo acotado y se filtra en cliente por texto y categoría real. Para un catálogo grande, conviene implementar búsqueda y filtros paginados en el backend.

`LaboratoryAnalysisResponse` incluye `id` UUID, `name`, `description`, `analysisTypeId`,
`sampleTypeIds`, `status` (`DRAFT` o `PUBLISHED`), `createdAt` y `archivedAt`. Los IDs de
categorías y muestras son numéricos. Las condiciones, indicaciones e interpretaciones
admiten hasta 157 caracteres; el orden se ajusta arrastrando cada fila en administración.
Las selecciones envían los IDs reales de la API, nunca el nombre mostrado.

## Consulta pública y registro de visitas

1. `/test-indications` carga todas las páginas de tipos y pruebas publicadas desde Next.js, sin credenciales, incluso si el visitante inició sesión como administrador.
2. El catálogo permite buscar por nombre o descripción y filtrar por el ID real de categoría; muestra estados de carga, vacío y error con reintento.
3. “Ver indicaciones” abre `/test-indications/{id}`. El servidor carga la descripción, las tres secciones completas ordenadas por `displayOrder` e ID y las muestras asociadas. El detalle usa tarjetas desplegables, dos columnas en escritorio y una columna en tablet y móvil. Una prueba ausente u oculta muestra “Prueba no disponible”.
4. Solo después de renderizar correctamente el detalle, `AnalysisViewTracker` envía `POST /api/tests/{id}/views` con `{ visitorId }`. Si la pestaña está oculta espera a que sea visible; el catálogo, las precargas y las consultas fallidas no registran visitas.
5. `acapulco.visitorId` conserva un UUID en localStorage, compartido entre pruebas y recargas. Si el almacenamiento está bloqueado se usa una identidad en memoria durante la navegación de la pestaña. No se utiliza la cuenta del usuario para las estadísticas.
6. Next.js reenvía el evento a `POST laboratory-analyses/{id}/views`, sin cookies, Authorization, email ni fechas del navegador. El backend asigna la fecha y deduplica por navegador y prueba durante 30 minutos.
7. Un fallo de estadísticas no bloquea las indicaciones ni genera reintentos automáticos. El mismo detalle no vuelve a enviar el evento por cambios de visibilidad; una nueva apertura o recarga sí puede enviarlo y el backend decide si contarlo.

La consulta pública es accesible sin sesión. El backend restringe los resultados anónimos y el registro de visitas a pruebas publicadas. Las lecturas usan `no-store` y se resuelven por solicitud; el build no necesita consultar el catálogo.

## Flujo de autenticación implementado

1. El formulario valida correo y contraseña y bloquea envíos duplicados mientras espera.
2. La Server Action `login` vuelve a validar los datos y llama a `POST auth/login` desde Next.js.
3. Con el token recibido consulta `GET auth/me`, sin caché, para obtener roles y permisos.
4. Guarda solo el token en `acapulco_session`: HttpOnly, SameSite=Lax, Path=/, Secure en producción y expiración absoluta igual a la del backend. La contraseña no se persiste. El token no se devuelve al código cliente ni se guarda en localStorage.
5. Redirige según el rol: `SUPER_ADMIN` → `/superadmin`, `ADMIN` → `/admin`, otros roles o sin roles → `/cuenta`. Si hay varios roles, prevalece `SUPER_ADMIN`.
6. Cada página protegida vuelve a consultar `auth/me`; una cookie o un rol enviado por el navegador no bastan para autorizar. Cambios de roles, desactivación y revocación se reflejan en la siguiente solicitud al servidor. Los permisos siguen siendo responsabilidad del backend en cada operación.
7. Logout revoca el token en el backend y elimina la cookie. Si el backend falla, muestra un error y permite reintentar conservando la sesión; si devuelve 401, elimina la cookie porque el token ya no es válido.

`/superadmin` muestra indicadores, gráficos y acceso a pruebas, reportes y usuarios.
`/admin` tiene una entrada independiente para el personal de laboratorio. `/cuenta`
es una pantalla autenticada básica y no concede funciones administrativas a roles
desconocidos. La consulta pública sigue en `/test-indications`.

Las Server Actions usan POST y la comprobación de Origin/Host incorporada de Next.js contra CSRF. Al desplegar detrás de un proxy, conservar correctamente Host y X-Forwarded-Host; no ampliar orígenes permitidos sin necesidad. El backend recibe Authorization: Bearer construido en el servidor. No se necesita CORS entre navegador y backend.

Un 401 de `auth/me` devuelve al login. Una caída del backend muestra una pantalla recuperable sin dar acceso a la zona protegida. Login distingue credenciales inválidas o cuenta inactiva, límite de intentos (Retry-After) e indisponibilidad. No hay renovación automática del token: al vencer, se debe iniciar sesión de nuevo.

Para nuevos roles, actualizar el destino en `src/features/auth/types/session.ts` y crear páginas que llamen a `requireUser` con su rol. Para nuevas operaciones, resolver sesión y validar el permiso correspondiente en servidor, conservando la autorización del backend.

## Dashboard de superadmin

El pie del sidebar muestra foto, nombre y correo de la sesión mediante `auth/me`.
`SidebarProfile` pertenece a la feature de superadmin y utiliza el avatar compartido.
Si no hay foto o falla su carga, se muestran iniciales. Al contraer el sidebar permanece
el avatar; el menú móvil también muestra el perfil completo. Si la cuenta aún no tiene
perfil, se utiliza “Superadmin” junto con su correo, sin bloquear el acceso.

`/superadmin` consulta `GET statistics/dashboard` desde el servidor usando el token de la
cookie HttpOnly. El servicio está en `src/features/superadmin/services/dashboard.ts`;
la tarjeta genérica sigue en `shared/components/kpi-card`. Los indicadores muestran
pruebas totales (incluidos borradores), pruebas publicadas, cuentas activas y aperturas
de indicaciones en los últimos 30 días calendario, incluido hoy en Lima.

Los conteos provienen del backend y no usan datos de demostración ni caché compartida.
Los valores cero se muestran como cero. La carga muestra guiones y, si falla la consulta
o la respuesta es inválida, se presenta un error con reintento. Un 401 devuelve al login;
los accesos por rol se comprueban tanto en Next.js como en el backend.

Los gráficos usan Recharts 3 y series agregadas del mismo endpoint: dona de pruebas
publicadas/borradores, barras por categoría (incluidos borradores) y ranking horizontal
de hasta ocho pruebas con más visitas durante el mismo período de 30 días. El ranking
incluye las visitas conservadas de pruebas eliminadas. Los gráficos vacíos muestran un
mensaje, sin datos inventados; las barras incluyen una tabla desplegable con nombres
completos y valores. Los componentes genéricos están en `shared/components/charts` y
`shared/components/chart-card`; la composición está en `features/superadmin/components/dashboard-charts`.

Reiniciar o desplegar el backend actualizado para habilitar `/api/v1/statistics/dashboard`.
No requiere cambios de esquema. Las visitas solo aumentan cuando el frontend registra
las aperturas mediante el endpoint de visitas; conectar este dashboard no genera eventos.

## Escrituras, permisos y errores

### Gestión de usuarios

`/superadmin/usuarios` está conectado a `user-management`: muestra nombre del perfil,
correo, todos los roles asignados, estado y fecha de creación en Lima. La búsqueda por
nombre o correo se aplica con el botón Buscar o Enter; los filtros por rol y estado y la
paginación de 20 filas se resuelven en el backend sobre todo el conjunto de usuarios.
Los parámetros se conservan en la URL. Hay copia de correo, creación, edición y
eliminación con confirmación, además de estados vacíos con iconos y errores recuperables.

La feature vive en `src/features/users` (tipos, servicios, acciones, validación y componentes).
El diálogo, la copia de texto y el campo de búsqueda son compartidos. Las acciones usan
Server Actions y la cookie HttpOnly; vuelven a verificar rol y permisos antes de escribir.
La interfaz muestra únicamente las acciones permitidas. El formulario no pide contraseña
ni estado: las cuentas nuevas se crean activas; al editar se conservan el estado y las
credenciales existentes. Sin contraseña manual, el backend crea una credencial aleatoria
no expuesta y envía una invitación por correo con el botón **Crear mi contraseña**.
El enlace abre `/crear-contrasena`, vence en 24 horas por defecto y se usa una sola vez.
La tabla muestra **Contraseña pendiente** y permite reenviar la invitación después de
un minuto. Cada reenvío invalida el enlace anterior. Si falla el envío, la creación se
revierte. La recuperación de contraseñas ya establecidas todavía requiere contactar
a ADARK Solutions; el reenvío de invitaciones no sustituye ese flujo.
Las operaciones de cuenta, perfil y roles se guardan en una única transacción del backend.
El formulario elige el rol mediante un select: muestra su nombre, usa el UUID como valor
y guarda `roleIds: [role.id]`. Si una cuenta antigua tiene varios roles, se conservan mientras no se cambie
la selección; elegir otro rol reemplaza sus asignaciones por el rol seleccionado.
El componente compartido `DSASelectField` usa `@radix-ui/react-select` para el rol y los
filtros, con estilos uniformes, indicador de selección y navegación por teclado. Dentro
de un diálogo, el menú se inserta en el propio diálogo para respetar la capa superior del
navegador. `onValueChange` devuelve el ID seleccionado, nunca el texto visible.
Eliminar retira también perfil y asignaciones; conserva la auditoría. La cuenta propia
no se puede eliminar, desactivar ni perder su rol de superadmin.

Los modales ignoran Escape y el fondo. La X permite cerrarlos y el formulario de usuario
incluye además Cancelar y Guardar usuario en el footer. Después de
guardar o eliminar permanecen abiertos con la confirmación y bloquean envíos repetidos
hasta que se cierren; la X está deshabilitada mientras se procesa una operación.

`npm run test:users` requiere build previo y verifica el contrato HTTP y el flujo real en
Edge con datos simulados aislados. Nunca escribe cuentas en la base de datos real.

Next.js valida entrada y sesión antes de cada escritura. Los permisos devueltos por
`auth/me`, como `CATALOG_CREATE`, `CATALOG_UPDATE` y `CATALOG_PUBLISH`, determinan las
acciones visibles; el backend autoriza cada operación. Publicar usa
`PUT laboratory-analyses/{id}/publication` con `status: PUBLISHED` o `DRAFT`.
Después de guardar se invalidan los datos afectados.

| Situación | Comportamiento previsto |
| --- | --- |
| Datos inválidos (`400` u otro estado acordado) | Mostrar mensaje y errores de campo cuando se conozca el contrato |
| `401` | En login: credenciales inválidas; en operación protegida: sesión inválida o vencida |
| `403` | Mostrar falta de permisos |
| `404` | Mostrar recurso no encontrado |
| `429`, si se utiliza | Respetar espera indicada y evitar envíos repetidos |
| `5xx` | Mostrar indisponibilidad sin detalles internos |
| Timeout o fallo de red | Mostrar error recuperable y permitir reintento manual |
| Respuesta vacía o no JSON | Interpretar según endpoint; no ejecutar `response.json()` incondicionalmente |

El backend devuelve errores de autenticación en formato Problem Detail. El cliente normaliza los estados sin mostrar detalles internos. No reintentar automáticamente login ni escrituras. No registrar contraseñas, Authorization ni información personal innecesaria.

## Validación

```powershell
npm run lint -- --max-warnings=0
npm run typecheck
npm test
npm run build
npm run test:integration
```

`npm test` ejecuta las pruebas unitarias. `npm run test:integration` ejecuta de forma
secuencial las pruebas de autenticación, consulta pública, administración de pruebas,
navegación, invitaciones y usuarios. Requiere build previo y utiliza Next.js con APIs
simuladas; no modifica la base de negocio ni envía correos reales.

Para comprobar solo autenticación, usar `npm run test:auth` después del build. Comprueba
login, cookies, redirecciones, revocación, cambios de roles, acceso anónimo, CSRF y
errores. Las pruebas Java del backend cubren su autenticación y autorización por separado.

`npm run test:views` también requiere build previo. Verifica paginación completa, validación del evento y ausencia de conteos en GET; con Edge prueba navegación real, UUID persistente, recargas, errores de métricas, detalle fallido, pestaña oculta y almacenamiento bloqueado. Usa un perfil temporal y backend simulado. En Windows detecta Edge en su ruta habitual; se puede configurar `EDGE_PATH`. Si no hay Edge, los casos HTTP se ejecutan y el caso de navegador se marca omitido.
## Categorías en los formularios

El selector de categoría de «Crear prueba» reutiliza `DSASelectField` (Radix) y muestra
un icono contextual con color. La selección conserva `category.id` y envía
`analysisTypeId` numérico al backend.

Los iconos y colores se definen en
`src/features/laboratory/config/category-appearance.ts`, asociados al `code` de dominio
que devuelve la API. No se resuelven por el nombre visible ni por IDs de ejemplo.
Los códigos desconocidos o ausentes usan un icono genérico. La misma presentación
se utiliza en los filtros de pruebas. El backend requiere la migración
`V7__analysis_type_codes.sql` para identificar las categorías principales.

## Tipos de muestra en las pruebas

Al crear o editar una prueba, el campo opcional «Tipos de muestra» permite marcar
varias opciones cargadas desde todas las páginas de `GET /api/v1/sample-types`.
El formulario conserva los IDs numéricos y envía `sampleTypeIds` en las peticiones
de creación y actualización. Al editar se cargan las asociaciones existentes;
desmarcar todas envía `[]` para quitarlas. Los nombres solo se usan para mostrar
las opciones y no se guardan como identificadores.
