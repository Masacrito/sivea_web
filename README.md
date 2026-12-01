# SIVEA · Panel web

Panel de coordinaciones y administración del **Sistema Digital de Verificación de Evidencias y Avance Educativo** (ICHEJA).
Vue 3 · TypeScript · Vite · Pinia · Vue Router · Tailwind CSS 4 · Axios. Identidad: *Humanismo que Transforma*.

## Arranque local

Requiere Node `^22.18` o `>=24.12` y **npm 11 o superior** (npm 10 falla al instalar con el error `edgesOut`):

```powershell
npm i -g npm@11
cd C:\REPOS\GOB\sivea_web
copy .env.example .env
npm install
npm run dev          # http://localhost:5173
```

La API debe estar corriendo en `http://127.0.0.1:8010` (`composer dev` en `sivea_back`).
Vite hace proxy de `/api` y `/sanctum`, así el panel y la API comparten origen y la sesión por cookie de Sanctum funciona igual que en producción.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Revisa tipos (vue-tsc) y compila a `dist/` |
| `npm run test:unit` | Pruebas (Vitest) |
| `npm run lint` | oxlint + ESLint |
| `npm run format` | Prettier |

## Estructura

```
src/
  api/          cliente Axios (cookie + CSRF de Sanctum) y llamadas por módulo
  stores/       Pinia: sesión y permisos
  router/       rutas y guardas por permiso
  navegacion.ts módulos del menú (ruta, permisos, etapa del plan)
  layouts/      AppLayout: menú lateral por rol
  views/        pantallas
  components/   marca, patrón textil, íconos
  assets/       main.css: tokens de la paleta oficial
```

## Diseño y accesibilidad

- Paleta oficial *Humanismo que Transforma* en `@theme` (`src/assets/main.css`).
- Botones y enlaces en jade-700 `#007a6e` (5.2:1 con blanco). El jade oficial `#009887` con texto blanco da 3.6:1 y no pasa WCAG AA, así que se usa solo en acentos y anillos de foco.
- Títulos en Archivo con ancho expandido como sustituto de Novecento Wide, que es tipografía de licencia. Si el ICHEJA entrega las fuentes oficiales, se cambian en `--font-titulo` y `--font-sans`.
- Auditado con axe-core (WCAG 2.1 AA): login, inicio y módulos sin problemas en escritorio y móvil.
