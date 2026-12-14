<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Estados sin contenido

Cuando una vista, lista, sección o gráfico no tenga contenido, usar el componente
compartido `DSAEmptyState` (`src/shared/components/empty-state`) con un icono contextual,
un título y una descripción útil. Agregar una acción si corresponde (por ejemplo,
limpiar filtros). Aplicar esta convención también a futuras funcionalidades.
Los valores numéricos cero son datos válidos; conservarlos en los indicadores.
Mantener los estados de carga y error separados de los estados vacíos.

## Modales

Los modales de contenido se cierran con la X y, cuando el diseño lo incluya,
el botón Cancelar. No cerrarlos con Escape, clic en el fondo ni automáticamente al guardar o eliminar.
Mostrar la confirmación dentro del modal y evitar envíos repetidos tras el éxito.

## Colores por flujo

Superadmin usa negro `#212121` y verde `#11ed85`, definidos mediante el tema
`data-theme="superadmin"`. Mantener esa paleta limitada a este flujo, incluidos los
modales y menús renderizados en portales. Los demás flujos conservan el color principal
`#104c80` de la pantalla de indicaciones. Los componentes compartidos deben consumir
variables de tema en lugar de fijar los colores de superadmin globalmente.

## Identificadores y valores de selección

- Los selects, multiselects y demás controles de catálogo deben conservar y enviar el
  `id` o el `code` estable definido por la API. El atributo `value` de cada opción debe
  contener ese identificador; el texto visible (`label`, `name` o su traducción) sirve
  únicamente para mostrarlo al usuario.
- Ejemplos: una categoría envía `analysisTypeId`, las muestras envían `sampleTypeIds`
  y un estado envía su código de dominio (`DRAFT`, `PUBLISHED`). Nunca enviar
  `Hematología`, `Suero`, `Borrador` o `Publicada` como identificadores.
- Mantener esta separación en formularios, estado de componentes, filtros, parámetros
  de URL, peticiones y almacenamiento persistente. No identificar registros por el
  índice de la opción, su posición, texto mostrado o nombre normalizado.
- Respetar los tipos del contrato: convertir de forma validada los IDs numéricos que
  entregan los controles como cadenas; conservar UUIDs y códigos como cadenas.
  No convertir una selección vacía en `0`, `NaN` o un identificador ficticio.
- Cargar los IDs de los catálogos desde la API. No asumir IDs fijos por el orden de
  las migraciones ni copiar IDs de ejemplos. Si hace falta un código común entre
  entornos, debe existir explícitamente en el contrato; no derivarlo del texto.

## Presentación de catálogos

- Los iconos, colores, clases CSS, variantes visuales y traducciones se definen en el
  frontend. No añadir estos campos a los DTOs, peticiones o tablas del backend.
- Resolver la presentación mediante configuraciones del frontend asociadas al ID o
  código de dominio, con una apariencia genérica para valores desconocidos. Cambiar
  una etiqueta, icono o color no debe cambiar la identidad ni los datos guardados.
