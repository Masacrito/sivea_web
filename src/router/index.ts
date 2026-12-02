import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { MODULOS } from '@/navegacion'
import AppLayout from '@/layouts/AppLayout.vue'

declare module 'vue-router' {
  interface RouteMeta {
    publica?: boolean
    titulo?: string
    /** Basta con uno; el rol admin pasa siempre */
    permisos?: string[]
  }
}

/** Vistas construidas; el resto muestra "en desarrollo" hasta su etapa. */
const VISTAS: Record<string, () => Promise<unknown>> = {
  inicio: () => import('@/views/InicioView.vue'),
  educandos: () => import('@/views/EducandosView.vue'),
  catalogos: () => import('@/views/CatalogosView.vue'),
  usuarios: () => import('@/views/UsuariosView.vue'),
  importaciones: () => import('@/views/ImportacionesView.vue'),
  rubricas: () => import('@/views/RubricasView.vue'),
  revision: () => import('@/views/RevisionView.vue'),
}

const hijas: RouteRecordRaw[] = MODULOS.map((m) => ({
  path: m.ruta === '/' ? '' : m.ruta.slice(1),
  name: m.nombre,
  component: VISTAS[m.nombre] ?? (() => import('@/views/ModuloPendienteView.vue')),
  meta: { titulo: m.titulo, permisos: m.permisos },
}))

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { publica: true, titulo: 'Iniciar sesión' },
    },
    {
      path: '/',
      component: AppLayout,
      children: [
        ...hijas,
        {
          path: 'revision/:id',
          name: 'revision-detalle',
          component: () => import('@/views/VerificacionView.vue'),
          meta: { titulo: 'Detalle del registro', permisos: ['revisar_verificaciones'] },
        },
      ],
    },
    {
      path: '/:ruta(.*)*',
      name: 'no-encontrado',
      component: () => import('@/views/NoEncontradoView.vue'),
      meta: { publica: true },
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.verificarSesion()

  if (to.name === 'login' && auth.autenticada) return { name: 'inicio' }
  if (to.meta.publica) return true
  if (!auth.autenticada)
    return { name: 'login', query: to.fullPath !== '/' ? { desde: to.fullPath } : {} }
  if (to.meta.permisos?.length && !auth.puede(...to.meta.permisos)) return { name: 'inicio' }
  return true
})

router.afterEach((to) => {
  document.title = to.meta.titulo ? `${to.meta.titulo} · SIVEA` : 'SIVEA · ICHEJA'
})

export default router
