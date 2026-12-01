<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { PhArrowRight, PhDeviceMobile } from '@phosphor-icons/vue'
import { useAuthStore } from '@/stores/auth'
import { MODULOS } from '@/navegacion'
import { NOMBRE_ROL } from '@/types/api'

const auth = useAuthStore()
const esPvs = computed(() => auth.tieneRol('pvs_asesor', 'pvs_aplicador'))
const modulos = computed(() =>
  MODULOS.filter((m) => m.nombre !== 'inicio' && auth.puede(...m.permisos)),
)
const nombre = computed(() => auth.cuenta?.usuario.nombre.split(' ')[0] ?? '')
</script>

<template>
  <div class="max-w-3xl">
    <p class="entrada text-2xl font-semibold tracking-[-0.02em]">Hola, {{ nombre }}</p>
    <p class="entrada mt-1 text-texto-suave" style="--i: 1">
      Entraste como
      <span class="font-medium text-texto">{{
        auth.cuenta ? NOMBRE_ROL[auth.cuenta.rol] : ''
      }}</span>
      <template v-if="auth.cuenta?.usuario.coordinacion">
        de la
        <span class="font-medium text-texto">{{
          auth.cuenta.usuario.coordinacion.nombre
        }}</span></template
      >.
    </p>

    <div v-if="esPvs" class="entrada mt-10 flex gap-4 border-t border-borde pt-6" style="--i: 2">
      <PhDeviceMobile :size="28" weight="bold" class="shrink-0 text-jade-700" />
      <div>
        <h2 class="text-lg font-semibold">Tus registros se hacen en la app</h2>
        <p class="mt-1 max-w-[60ch] text-texto-suave">
          Las evaluaciones formativas y la validación de exámenes se capturan desde la app SIVEA en
          tu teléfono, incluso sin señal. Este panel es para la revisión de las coordinaciones y la
          administración.
        </p>
      </div>
    </div>

    <section v-else class="mt-10" aria-labelledby="titulo-modulos">
      <h2 id="titulo-modulos" class="entrada text-lg font-semibold" style="--i: 2">
        Lo que puedes hacer
      </h2>
      <ul class="mt-4 divide-y divide-borde border-y border-borde">
        <li v-for="(m, i) in modulos" :key="m.nombre" class="entrada" :style="{ '--i': i + 3 }">
          <RouterLink
            :to="m.ruta"
            class="group -mx-3 flex items-start gap-4 rounded-[var(--radius-boton)] px-3 py-4 transition-colors duration-150 hover:bg-superficie"
          >
            <component
              :is="m.icono"
              :size="22"
              weight="bold"
              class="mt-0.5 shrink-0 text-jade-700"
            />
            <span class="min-w-0 flex-1">
              <span class="font-semibold group-hover:text-jade-700">{{ m.titulo }}</span>
              <span class="block text-sm text-texto-suave">{{ m.descripcion }}</span>
            </span>
            <PhArrowRight
              :size="18"
              weight="bold"
              class="mt-1 shrink-0 text-texto-suave opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
            />
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>
