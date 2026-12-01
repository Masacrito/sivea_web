# Logo oficial de SIVEA junto a ICHEJA

23 de noviembre de 2026.

## Decisión de composición

ICHEJA a la izquierda como organismo y el imagotipo de SIVEA a la derecha como sistema, separados por una línea arena y espacio. Se sustituye el anterior texto del encabezado `SIVEA / Panel institucional`: la versión seleccionada ya incluye el nombre del sistema. El logo del Gobierno de Chiapas permanece separado para que las dos marcas principales formen un grupo reconocible.

## Origen del recurso

El PDF original se conserva en `Logo_SIVEA.pdf`, junto a este documento. Se utilizó el imagotipo a color de la columna central superior, sin el descriptor pequeño, para mantener legibilidad en el encabezado. No se redibujó ni generó con IA.

Extracción: página 1, MediaBox/CropBox `[292, 929, 500, 1121]` en puntos PDF; exportación directa con PDFium a escala 4 y fondo alfa 0. Resultado: `public/sivea-oficial.png`, 832 × 768, RGBA. El área exterior tiene transparencia real. La esquina superior izquierda se comprobó como `(0, 0, 0, 0)`.

## Implementación y revisión de diseño

- `MarcaSivea.vue` reúne las dos imágenes oficiales y se reutiliza en el login y el menú del sistema.
- Las imágenes mantienen sus proporciones, colores y textos. No se aplican filtros ni recortes CSS.
- En el menú oscuro se usa una superficie blanca para conservar la legibilidad de ambos logos, sin inventar una variante de marca.
- Alturas: 80 px en el login de escritorio y 72 px en móvil; alturas independientes de las dimensiones del archivo para evitar deformación.
- Texto alternativo para cada marca; la línea divisoria es decorativa.
- Auditoría según los criterios de `redesign-existing-projects`, `minimalist-ui` y `design-taste-frontend-v1` aplicados al proyecto: jerarquía, espacio, legibilidad, identidad existente y coherencia entre superficies.
- Se redujeron separación y tamaño del logo gubernamental por debajo de 380 px para conservar los márgenes del encabezado.

## Verificación

- Compilación de producción y tipos correctos.
- 24 pruebas existentes correctas, 4 archivos.
- ESLint, Oxlint y Prettier correctos para los archivos modificados.
- Navegador: recursos cargados y sin desbordamientos a 1366 × 768 y 390 × 844. Revisión adicional a 320 × 667: formulario legible con desplazamiento vertical y sin desbordamiento horizontal.
- Capturas: `desktop.jpg` y `mobile.jpg`.
- Se revisó el login en navegador; no se inició una sesión real para inspeccionar visualmente el menú autenticado.
- Respaldo de ambos componentes anteriores en `backups/login-antes-logo-sivea-2026-11-23/`.

No se modifica la autenticación ni las pantallas funcionales.
