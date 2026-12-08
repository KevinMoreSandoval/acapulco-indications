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
