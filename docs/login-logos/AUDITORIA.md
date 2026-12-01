# Integración de logos oficiales

21 de noviembre de 2026.

- El segundo logo, ICHEJA, se usa como identidad principal del organismo en el encabezado del login.
- El logo Humanismo que Transforma identifica al Gobierno de Chiapas: en el panel derecho en escritorio y junto a ICHEJA en móvil.
- Se mantienen proporciones con dimensiones intrínsecas correctas y `object-fit: contain`. No se aplican filtros de color ni recortes.
- Se conserva SIVEA como nombre del sistema. El símbolo ilustrativo anterior se retira únicamente del encabezado del login.
- Revisión con los criterios de las skills ya aplicadas: jerarquía institucional, separación entre marcas, texto alternativo, espacio alrededor de los logos y conservación del formulario.

## Archivos y transparencia

`public/logo.png` ya tenía transparencia real: se conserva intacto. El archivo original `public/images.png` tenía fondo negro opaco. Los dos originales están respaldados en `backups/logos-originales/`.

Se empleó la herramienta integrada **imagegen** para generar `public/icheja-transparente.png`, PNG de 1141 × 1379 con canal alfa. Se verificó alfa 0 en la esquina y en el espacio negativo central. La vista usa este archivo nuevo; `images.png` se conserva como original. La extracción mediante IA es una derivación visual del archivo entregado.

Prompt utilizado:

> Use case: background-extraction. Edit target: the attached official ICHEJA logo. Remove ONLY the solid black background, including black negative space surrounding and inside the symbol, and deliver a clean PNG with a true transparent alpha channel. Preserve the EXACT original symbol, geometric contours, three human figures around an open book, original burgundy shades and the dark gray word ICHEJA at the bottom. Keep the text exactly 'ICHEJA', unchanged in font, spacing and shape. This is an official government institution logo, not a new logo design. Do not redesign, retype, stylize, add elements, shadows, borders or a background. Keep all intended burgundy and gray artwork opaque. Keep original portrait aspect ratio and full uncropped logo with a small transparent margin.

## Validación

- Compilación final de producción y comprobación de tipos correctas.
- 20 pruebas existentes correctas tras integrar las marcas.
- ESLint y formato correctos en la vista.
- Verificación con Playwright en navegador: ambos recursos cargan; logos transparentes sobre fondos claros; página sin desbordamiento a 1366 × 768 y 390 × 844.
- Capturas del resultado: `desktop.jpg` y `mobile.jpg`.
- Respaldo adicional de la propuesta anterior sin logos: `backups/login-ejemplo-01-sin-logos/LoginView.vue.original`.

La autenticación y el backend permanecen sin cambios.
