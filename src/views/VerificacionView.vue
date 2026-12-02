<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { PhArrowLeft, PhCheck, PhMapPin, PhWarningCircle, PhX } from '@phosphor-icons/vue'
import { mensajeDeError } from '@/api/http'
import { revision } from '@/api/panel'
import type { VerificacionDetalle } from '@/types/api'
import {
  ACCION_EVENTO,
  ESTADO_VERIFICACION,
  NOMBRE_TIPO,
  formatoFecha,
} from '@/utils/verificaciones'
import BotonAccion from '@/components/ui/BotonAccion.vue'
import InsigniaEstado from '@/components/ui/InsigniaEstado.vue'
import VisorEvidencias from '@/components/VisorEvidencias.vue'

const route = useRoute()
const v = shallowRef<VerificacionDetalle | null>(null)
const cargando = ref(true)
const error = ref<string | null>(null)

async function cargar() {
  cargando.value = true
  error.value = null
  try {
    v.value = await revision.ver(String(route.params.id))
    document.title = `${v.value.folio} · SIVEA`
  } catch (e) {
    error.value = mensajeDeError(e, 'No se pudo abrir el registro.')
  } finally {
    cargando.value = false
  }
}
watch(() => route.params.id, cargar, { immediate: true })

const esExamen = computed(() => v.value?.tipo === 'EXAMEN_FINAL')
const persona = (p: { nombre: string; clave_pvs: string | null } | null) =>
  p ? `${p.nombre}${p.clave_pvs ? ` · ${p.clave_pvs}` : ''}` : '—'
const mapa = computed(() =>
  v.value?.ubicacion
    ? `https://www.google.com/maps?q=${v.value.ubicacion.latitud},${v.value.ubicacion.longitud}`
    : null,
)
/** Nivel más alto del criterio → jade; más bajo → cinabrio; intermedio → neutro. */
type CriterioVisto = VerificacionDetalle['rubrica']['criterios'][number]
function tono(c: CriterioVisto) {
  const puntos = c.niveles.map((n) => n.puntos)
  const max = Math.max(...puntos)
  const min = Math.min(...puntos)
  if (!c.respuesta || max === min) return 'text-texto'
  if (c.respuesta.puntos >= max) return 'text-jade-800'
  if (c.respuesta.puntos <= min) return 'text-cinabrio'
  return 'text-texto'
}
</script>

<template>
  <div>
    <RouterLink
      :to="{ name: 'revision' }"
      class="inline-flex items-center gap-1.5 text-sm font-semibold text-jade-700 underline-offset-4 hover:underline"
    >
      <PhArrowLeft :size="16" weight="bold" /> Bandeja de revisión
    </RouterLink>

    <div v-if="error" role="alert" class="mt-6 flex flex-wrap items-center gap-3">
      <p class="flex items-center gap-2 font-medium text-cinabrio">
        <PhWarningCircle :size="20" weight="bold" /> {{ error }}
      </p>
      <BotonAccion variante="secundario" chico @click="cargar">Intentar de nuevo</BotonAccion>
    </div>

    <div
      v-else-if="cargando && !v"
      class="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]"
      aria-busy="true"
    >
      <div class="h-[32rem] animate-pulse rounded-[var(--radius-tarjeta)] bg-superficie" />
      <div class="h-80 animate-pulse rounded-[var(--radius-tarjeta)] bg-superficie" />
    </div>

    <template v-else-if="v">
      <!-- Encabezado -->
      <header class="mt-4 flex flex-wrap items-end gap-x-5 gap-y-2">
        <div>
          <p class="text-sm text-texto-suave">
            {{ NOMBRE_TIPO[v.tipo] }} · {{ v.modulo.clave }} {{ v.modulo.nombre }}
          </p>
          <h2 class="font-mono text-2xl font-semibold tracking-tight">{{ v.folio }}</h2>
        </div>
        <InsigniaEstado :tono="ESTADO_VERIFICACION[v.estado].tono" class="mb-1">{{
          ESTADO_VERIFICACION[v.estado].texto
        }}</InsigniaEstado>
        <p v-if="v.resultado" class="mb-1 ml-auto text-right">
          <span class="block text-[13px] text-texto-suave">Resultado de la rúbrica</span>
          <span class="text-lg font-semibold">{{ v.resultado }}</span>
          <span v-if="v.puntaje !== null" class="ml-2 font-mono text-sm text-texto-suave tabular"
            >{{ v.puntaje }} pts</span
          >
        </p>
      </header>

      <div class="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div class="min-w-0 space-y-6">
          <VisorEvidencias :evidencias="v.evidencias" :examen="esExamen" />

          <!-- Rúbrica -->
          <section
            class="rounded-[var(--radius-tarjeta)] border border-borde bg-superficie"
            aria-labelledby="titulo-rubrica"
          >
            <header
              class="flex items-baseline justify-between gap-3 border-b border-borde px-5 py-4"
            >
              <h3 id="titulo-rubrica" class="font-semibold">{{ v.rubrica.nombre }}</h3>
              <span class="font-mono text-[13px] text-texto-suave">v{{ v.rubrica.version }}</span>
            </header>
            <ol class="divide-y divide-borde">
              <li v-for="c in v.rubrica.criterios" :key="c.id" class="flex gap-4 px-5 py-3.5">
                <span class="w-6 shrink-0 font-mono text-sm text-texto-suave tabular">{{
                  c.orden
                }}</span>
                <div class="min-w-0 flex-1">
                  <p class="text-[15px]">{{ c.texto }}</p>
                  <p v-if="c.respuesta?.comentario" class="mt-1 text-sm text-texto-suave">
                    “{{ c.respuesta.comentario }}”
                  </p>
                </div>
                <span
                  v-if="c.respuesta"
                  class="flex shrink-0 items-center gap-1.5 self-start text-sm font-semibold"
                  :class="tono(c)"
                >
                  <PhCheck
                    v-if="tono(c) === 'text-jade-800'"
                    :size="16"
                    weight="bold"
                    aria-hidden="true"
                  />
                  <PhX
                    v-else-if="tono(c) === 'text-cinabrio'"
                    :size="16"
                    weight="bold"
                    aria-hidden="true"
                  />
                  {{ c.respuesta.etiqueta }}
                </span>
                <span v-else class="shrink-0 self-start text-sm text-texto-suave"
                  >Sin responder</span
                >
              </li>
            </ol>
          </section>

          <!-- Incidencias (examen) y comentarios del PVS -->
          <section
            v-if="esExamen || v.incidencias.length"
            class="rounded-[var(--radius-tarjeta)] border border-borde bg-superficie px-5 py-4"
            aria-labelledby="titulo-incidencias"
          >
            <h3 id="titulo-incidencias" class="font-semibold">Incidencias de la aplicación</h3>
            <p v-if="!v.incidencias.length" class="mt-1 text-texto-suave">Sin incidencias.</p>
            <ul v-else class="mt-2 space-y-2">
              <li v-for="i in v.incidencias" :key="i.id" class="flex gap-3">
                <span class="mt-0.5 font-mono text-[13px] text-texto-suave">{{ i.clave }}</span>
                <span>
                  <span class="font-medium">{{ i.descripcion }}</span>
                  <span v-if="i.detalle" class="block text-sm text-texto-suave">{{
                    i.detalle
                  }}</span>
                </span>
              </li>
            </ul>
          </section>

          <section
            v-if="v.observaciones"
            class="rounded-[var(--radius-tarjeta)] border border-borde bg-superficie px-5 py-4"
            aria-labelledby="titulo-notas"
          >
            <h3 id="titulo-notas" class="font-semibold">
              {{ esExamen ? 'Notas del aplicador' : 'Avance anotado por el asesor' }}
            </h3>
            <p class="mt-1 max-w-[70ch] whitespace-pre-line">{{ v.observaciones }}</p>
          </section>
        </div>

        <!-- Columna lateral -->
        <aside class="space-y-6">
          <section
            class="rounded-[var(--radius-tarjeta)] border border-borde bg-superficie px-5 py-4"
            aria-labelledby="titulo-datos"
          >
            <h3 id="titulo-datos" class="font-semibold">Datos del registro</h3>
            <dl class="mt-3 space-y-3 text-[15px]">
              <div>
                <dt class="text-[13px] text-texto-suave">Persona educanda</dt>
                <dd class="font-medium">{{ v.educando.nombre_completo }}</dd>
                <dd class="font-mono text-[13px] text-texto-suave">
                  {{ v.educando.clave_externa
                  }}<template v-if="v.educando.curp"> · {{ v.educando.curp }}</template>
                </dd>
              </div>
              <div>
                <dt class="text-[13px] text-texto-suave">Coordinación de Zona</dt>
                <dd>{{ v.coordinacion.clave }} · {{ v.coordinacion.nombre }}</dd>
                <dd v-if="v.localidad" class="text-sm text-texto-suave">
                  {{ v.localidad.nombre }}, {{ v.localidad.municipio }}
                </dd>
              </div>
              <div>
                <dt class="text-[13px] text-texto-suave">Asesor</dt>
                <dd>{{ persona(v.asesor) }}</dd>
              </div>
              <div v-if="esExamen">
                <dt class="text-[13px] text-texto-suave">Aplicador</dt>
                <dd>{{ persona(v.aplicador) }}</dd>
                <dd v-if="v.examen" class="text-sm text-texto-suave">
                  Programado para el {{ formatoFecha(v.examen.fecha_programada, true) }}
                </dd>
              </div>
              <div v-else>
                <dt class="text-[13px] text-texto-suave">Registró</dt>
                <dd>{{ persona(v.registrado_por) }}</dd>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <dt class="text-[13px] text-texto-suave">Capturado</dt>
                  <dd class="text-sm tabular">{{ formatoFecha(v.capturada_en) }}</dd>
                </div>
                <div>
                  <dt class="text-[13px] text-texto-suave">Recibido</dt>
                  <dd class="text-sm tabular">{{ formatoFecha(v.recibida_en) }}</dd>
                </div>
              </div>
              <div v-if="mapa">
                <dt class="sr-only">Ubicación</dt>
                <dd>
                  <a
                    :href="mapa"
                    target="_blank"
                    rel="noopener"
                    class="inline-flex items-center gap-1.5 text-sm font-semibold text-jade-700 underline-offset-4 hover:underline"
                  >
                    <PhMapPin :size="16" weight="bold" /> Ver ubicación de la captura
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          <section
            v-if="v.observaciones_revision.length"
            class="rounded-[var(--radius-tarjeta)] border border-borde bg-superficie px-5 py-4"
            aria-labelledby="titulo-observaciones"
          >
            <h3 id="titulo-observaciones" class="font-semibold">Observaciones de revisión</h3>
            <ul class="mt-3 space-y-3">
              <li v-for="o in v.observaciones_revision" :key="o.id" class="text-[15px]">
                <p>{{ o.texto }}</p>
                <p class="text-[13px] text-texto-suave">
                  {{ o.autor }} · {{ formatoFecha(o.creada_en) }} ·
                  {{ o.estado === 'abierta' ? 'Abierta' : 'Atendida' }}
                </p>
              </li>
            </ul>
          </section>

          <section
            class="rounded-[var(--radius-tarjeta)] border border-borde bg-superficie px-5 py-4"
            aria-labelledby="titulo-historial"
          >
            <h3 id="titulo-historial" class="font-semibold">Historial</h3>
            <ol class="historial mt-3">
              <li v-for="e in v.historial" :key="e.id" class="relative pb-4 pl-6 last:pb-0">
                <p class="text-[15px] font-medium">{{ ACCION_EVENTO[e.accion] ?? e.accion }}</p>
                <p class="text-[13px] text-texto-suave">
                  {{ e.usuario ?? 'Sistema' }} ·
                  <span class="tabular">{{ formatoFecha(e.fecha) }}</span>
                </p>
              </li>
            </ol>
          </section>
        </aside>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* Línea de tiempo: un punto por evento unido por una línea */
.historial li::before {
  content: '';
  position: absolute;
  left: 0.3rem;
  top: 0.55rem;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 999px;
  background: var(--color-jade-700);
}
.historial li:not(:last-child)::after {
  content: '';
  position: absolute;
  left: calc(0.55rem - 0.5px);
  top: 1.2rem;
  bottom: 0.1rem;
  width: 1px;
  background: var(--color-borde);
}
</style>
