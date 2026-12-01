<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { PhList, PhSignOut, PhX } from '@phosphor-icons/vue'
import { useAuthStore } from '@/stores/auth'
import { MODULOS } from '@/navegacion'
import { NOMBRE_ROL } from '@/types/api'
import PatronTextil from '@/components/PatronTextil.vue'
import MarcaSivea from '@/components/MarcaSivea.vue'
import RegionAvisos from '@/components/ui/RegionAvisos.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const menuAbierto = ref(false)
const saliendo = ref(false)

// En móvil, el menú cerrado queda fuera de pantalla: se marca inert para que el teclado no entre ahí
const consulta = window.matchMedia('(min-width: 64rem)')
const esEscritorio = ref(consulta.matches)
const alCambiar = (e: MediaQueryListEvent) => (esEscritorio.value = e.matches)
consulta.addEventListener('change', alCambiar)
onBeforeUnmount(() => consulta.removeEventListener('change', alCambiar))

const modulos = computed(() => MODULOS.filter((m) => auth.puede(...m.permisos)))
const tituloPagina = computed(() => route.meta.titulo ?? 'SIVEA')
const iniciales = computed(() =>
  (auth.cuenta?.usuario.nombre ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase(),
)

// En móvil el menú se cierra al navegar
watch(
  () => route.fullPath,
  () => (menuAbierto.value = false),
)

async function salir() {
  saliendo.value = true
  try {
    await auth.salir()
    await router.replace({ name: 'login' })
  } finally {
    saliendo.value = false
  }
}
</script>

<template>
  <div class="min-h-dvh lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
    <a
      href="#contenido"
      class="z-aviso sr-only rounded-[var(--radius-boton)] bg-white px-4 py-2 font-medium shadow-[var(--shadow-elevada)] focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >Saltar al contenido</a
    >

    <!-- Fondo del menú móvil -->
    <div
      v-if="menuAbierto"
      class="z-menu-fondo fixed inset-0 bg-noche/45 lg:hidden"
      aria-hidden="true"
      @click="menuAbierto = false"
    />

    <!-- Menú lateral: oscuro por identidad institucional (humanismo-frontend) -->
    <aside
      id="menu-principal"
      class="z-menu fixed inset-y-0 left-0 flex w-[16.5rem] flex-col bg-noche text-white shadow-[var(--shadow-elevada)] transition-transform duration-300 ease-[var(--ease-salida)] lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 lg:shadow-none"
      :class="menuAbierto ? 'translate-x-0' : '-translate-x-full'"
      :inert="!menuAbierto && !esEscritorio"
      aria-label="Menú principal"
    >
      <div class="relative flex items-center justify-between overflow-hidden px-6 py-6">
        <PatronTextil :opacidad="0.08" />
        <MarcaSivea tono="oscuro" class="relative" />
        <button
          type="button"
          class="relative rounded-[var(--radius-boton)] p-2 text-noche-texto hover:bg-white/10 hover:text-white lg:hidden"
          @click="menuAbierto = false"
        >
          <span class="sr-only">Cerrar menú</span>
          <PhX :size="20" weight="bold" />
        </button>
      </div>

      <nav class="flex-1 overflow-y-auto px-3 py-2" aria-label="Principal">
        <ul class="space-y-0.5">
          <li v-for="m in modulos" :key="m.nombre">
            <RouterLink v-slot="{ isExactActive, href, navigate }" :to="m.ruta" custom>
              <a
                :href="href"
                class="relative flex items-center gap-3 rounded-[var(--radius-boton)] px-3 py-2.5 text-[15px] transition-colors duration-150"
                :class="
                  isExactActive
                    ? 'bg-white/8 font-semibold text-white before:absolute before:inset-y-2 before:-left-3 before:w-[3px] before:rounded-r before:bg-jade'
                    : 'text-noche-texto hover:bg-white/5 hover:text-white'
                "
                :aria-current="isExactActive ? 'page' : undefined"
                @click="navigate"
              >
                <component
                  :is="m.icono"
                  :size="18"
                  :weight="isExactActive ? 'fill' : 'bold'"
                  class="shrink-0"
                />
                <span>{{ m.titulo }}</span>
              </a>
            </RouterLink>
          </li>
        </ul>
      </nav>

      <div class="flex items-center gap-3 border-t border-white/10 px-5 py-4">
        <span
          class="grid size-9 shrink-0 place-items-center rounded-[var(--radius-boton)] bg-jade-700 text-[13px] font-bold text-white"
          aria-hidden="true"
          >{{ iniciales }}</span
        >
        <div class="min-w-0 flex-1 leading-tight">
          <p class="truncate text-sm font-semibold text-white">{{ auth.cuenta?.usuario.nombre }}</p>
          <p class="truncate text-xs text-noche-texto">
            {{ auth.cuenta ? NOMBRE_ROL[auth.cuenta.rol] : '' }}
          </p>
        </div>
        <button
          type="button"
          class="rounded-[var(--radius-boton)] p-2 text-noche-texto transition hover:bg-white/10 hover:text-white disabled:opacity-50"
          :disabled="saliendo"
          @click="salir"
        >
          <span class="sr-only">Cerrar sesión</span>
          <PhSignOut :size="20" weight="bold" />
        </button>
      </div>
    </aside>

    <!-- Contenido -->
    <main id="contenido" class="min-w-0" tabindex="-1">
      <div
        class="sticky top-0 z-20 flex h-[4.5rem] items-center gap-3 border-b border-borde bg-fondo/85 px-4 backdrop-blur-md sm:px-6 lg:px-12"
      >
        <button
          type="button"
          class="-ml-1 rounded-[var(--radius-boton)] p-2.5 text-texto-suave hover:bg-black/5 hover:text-texto lg:hidden"
          :aria-expanded="menuAbierto"
          aria-controls="menu-principal"
          @click="menuAbierto = true"
        >
          <span class="sr-only">Abrir menú</span>
          <PhList :size="22" weight="bold" />
        </button>
        <h1 class="titulo-institucional text-lg text-texto sm:text-xl">{{ tituloPagina }}</h1>
        <p
          v-if="auth.cuenta?.usuario.coordinacion"
          class="ml-auto hidden text-sm text-texto-suave sm:block"
        >
          {{ auth.cuenta.usuario.coordinacion.nombre }}
        </p>
      </div>
      <div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-12 lg:py-10">
        <RouterView />
      </div>
    </main>
    <RegionAvisos />
  </div>
</template>
