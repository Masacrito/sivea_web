# Login · ejemplo 01

Fecha: 21 de noviembre de 2026.

Primera propuesta local: formulario a la izquierda, identidad institucional a la derecha y una sola columna en móvil. Se conserva el sistema de colores, la marca, las fuentes instaladas y la autenticación existente. No se añaden dependencias.

## Auditoría del código nuevo con las skills

Se aplicaron `minimalist-ui`, `design-taste-frontend-v1` y `redesign-existing-projects`, las skills disponibles citadas por los estilos originales. Se priorizó la identidad institucional documentada en el proyecto frente a las preferencias genéricas de las skills. `humanismo-frontend` está citada por el código, pero no está disponible como skill instalada.

| Revisión | Resultado |
| --- | --- |
| Jerarquía y contenido | El formulario es el elemento principal. El texto explicativo se reduce y la matriz decorativa anterior se sustituye por una composición de documentos en CSS. |
| Identidad | Se reutilizan MarcaSivea y el patrón textil. El patrón está en el panel decorativo, separado del formulario. |
| Tipografía | Geist para la interfaz; se conserva Archivo en la marca. Etiquetas sobre los campos y campos de 16 px. |
| Superficies | Fondos claros, jade para la acción, radios de 6 px en los campos y el botón, sombra decorativa tintada de opacidad 0.04. |
| Movimiento | Solo transiciones de interacción. No se añaden animaciones automáticas ni librerías de movimiento. |
| Accesibilidad | Etiquetas, autocompletado, foco visible, enlace para saltar al formulario, avisos y errores anunciados, control de contraseña con nombre accesible y estado pulsado. |
| Contraste medido en navegador | Botón: 5.24:1; texto introductorio: 5.98:1; encabezado pequeño del formulario: 6.97:1; descripción del panel: 5.59:1. Son comprobaciones puntuales, no una certificación WCAG completa. |
| Estados | Validación vacía, envío con botón deshabilitado y aria-busy, protección contra doble envío, error con reintento y limpieza de contraseña. |
| Alcance de CSS | Estilos scoped en LoginView. Los estilos globales y los componentes compartidos quedan intactos. |

## Validación técnica

- `npm run build`: correcto, incluidos los tipos de Vue/TypeScript.
- `npm run test:unit -- --run`: 20 pruebas correctas en 3 archivos.
- ESLint y Oxlint sobre la vista y sus pruebas: sin errores.
- Prettier aplicado a los dos archivos editados.
- Se añadieron 3 pruebas funcionales: mostrar/ocultar contraseña conservando su valor; impedir envíos duplicados y completar la navegación; limpiar contraseña y permitir reintentar tras un error.

## Verificación en navegador con Playwright

Se usó Playwright a través del navegador integrado de Codex.

| Tamaño | Observación |
| --- | --- |
| 1366 × 768 | La pantalla completa cabe sin desplazamiento; formulario y panel de identidad visibles. |
| 1024 × 768 | Sin desbordamiento horizontal ni vertical. Se verificó separación entre ilustración y texto. |
| 390 × 844 | Una columna, panel decorativo oculto y contenido completo sin desplazamiento. |
| 320 × 667 | Sin desbordamiento horizontal. Se permite desplazamiento vertical para conservar legibilidad; el botón queda visible inicialmente. |

Se comprobó en navegador la validación del formulario vacío, el cambio de tipo del campo de contraseña y el orden de teclado de usuario a contraseña. Durante la auditoría se corrigieron el exceso de altura en laptop y la separación de la ilustración respecto al encabezado.

Capturas verificadas: [escritorio](desktop.jpg) y [móvil](mobile.jpg).

Límite: no se validó un inicio de sesión real contra la API. Los casos de éxito, envío y fallo se verificaron con mocks en las pruebas unitarias. No se ejecutó axe-core en esta revisión.

## Respaldo

El diseño original está en `backups/login-original-2026-11-21/`, con instrucciones de restauración. No se cambió la API, el store de sesión ni las guardas de rutas.
