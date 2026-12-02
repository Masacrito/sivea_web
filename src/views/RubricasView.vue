<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { isAxiosError } from 'axios'
import { onBeforeRouteLeave } from 'vue-router'
import {
  PhArrowDown,
  PhArrowLeft,
  PhArrowUp,
  PhCheckCircle,
  PhClockCounterClockwise,
  PhPencilSimple,
  PhPlus,
  PhTrash,
  PhWarningCircle,
} from '@phosphor-icons/vue'
import { mensajeDeError } from '@/api/http'
import { rubricas } from '@/api/panel'
import { useAvisos } from '@/composables/useAvisos'
import type {
  ConfigResultado,
  CriterioRubrica,
  ErrorApi,
  RubricaResumen,
  VersionDetalle,
  VersionResumen,
} from '@/types/api'
import { calcularResultado } from '@/utils/rubrica'
import { formatoFecha } from '@/utils/verificaciones'
import BotonAccion from '@/components/ui/BotonAccion.vue'
import DialogoConfirmacion from '@/components/ui/DialogoConfirmacion.vue'
import InsigniaEstado from '@/components/ui/InsigniaEstado.vue'

const { avisar } = useAvisos()

// ── Lista de rúbricas y versiones ─────────────────────────────────────────────
const lista = shallowRef<RubricaResumen[]>([])
const cargando = ref(true)
const errorLista = ref<string | null>(null)

async function cargarLista() {
  cargando.value = true
  errorLista.value = null
  try {
    lista.value = await rubricas.listar()
  } catch (e) {
    errorLista.value = mensajeDeError(e, 'No se pudieron cargar las rúbricas.')
  } finally {
    cargando.value = false
  }
}
onMounted(cargarLista)

const publicada = (r: RubricaResumen) => r.versiones.find((v) => v.estado === 'publicada')
const borrador = (r: RubricaResumen) => r.versiones.find((v) => v.estado === 'borrador')
const PARA: Record<RubricaResumen['aplica_a'], string> = {
  FORMATIVA: 'Evaluaciones Formativas 1 y 2 · la llena el PVS Asesor',
  EXAMEN_FINAL: 'Examen final · la llena el PVS Aplicador',
}
const ESTADO: Record<
  VersionResumen['estado'],
  { texto: string; tono: 'jade' | 'ambar' | 'neutro' }
> = {
  publicada: { texto: 'Publicada', tono: 'jade' },
  borrador: { texto: 'Borrador', tono: 'ambar' },
  archivada: { texto: 'Archivada', tono: 'neutro' },
}

// ── Edición de una versión ────────────────────────────────────────────────────
const version = shallowRef<VersionDetalle | null>(null)
const config = ref<ConfigResultado>({
  tipo: 'todos_cumplen',
  nivel_cumple: 'Cumple',
  si: 'Cumple',
  no: 'No cumple',
})
const criterios = ref<CriterioRubrica[]>([])
const errores = ref<Record<string, string>>({})
const guardando = ref(false)
const abriendo = ref<number | null>(null)
let original = ''

const editable = computed(() => version.value?.estado === 'borrador')
const instantanea = () => JSON.stringify({ c: config.value, k: criterios.value })
const sinGuardar = computed(() => editable.value && instantanea() !== original)

function cargarEnEditor(v: VersionDetalle) {
  version.value = v
  config.value = structuredClone(v.config_resultado)
  criterios.value = v.criterios.map((c) => ({
    texto: c.texto,
    ayuda: c.ayuda,
    obligatorio: c.obligatorio,
    niveles: c.niveles.map((n) => ({ etiqueta: n.etiqueta, puntos: n.puntos })),
  }))
  errores.value = {}
  elegidos.value = {}
  original = instantanea()
}

async function abrir(v: VersionResumen) {
  abriendo.value = v.id
  try {
    cargarEnEditor(await rubricas.version(v.id))
    window.scrollTo({ top: 0 })
  } catch (e) {
    avisar(mensajeDeError(e), 'error')
  } finally {
    abriendo.value = null
  }
}

async function nuevaVersion(r: RubricaResumen) {
  abriendo.value = r.id
  try {
    cargarEnEditor(await rubricas.nuevaVersion(r.id))
    cargarLista()
  } catch (e) {
    avisar(mensajeDeError(e), 'error')
  } finally {
    abriendo.value = null
  }
}

function volver() {
  if (sinGuardar.value && !window.confirm('Tienes cambios sin guardar. ¿Salir de todos modos?'))
    return
  version.value = null
  cargarLista()
}

// Criterios y niveles
const NIVELES_BASE = () => [
  { etiqueta: 'Cumple', puntos: 1 },
  { etiqueta: 'No cumple', puntos: 0 },
]
function agregarCriterio() {
  const ultimo = criterios.value[criterios.value.length - 1]
  criterios.value.push({
    texto: '',
    ayuda: null,
    obligatorio: true,
    niveles: ultimo ? ultimo.niveles.map((n) => ({ ...n })) : NIVELES_BASE(),
  })
}
function mover(i: number, paso: -1 | 1) {
  const j = i + paso
  const lista = criterios.value
  if (j < 0 || j >= lista.length) return
  ;[lista[i], lista[j]] = [lista[j]!, lista[i]!]
}
const quitarCriterio = (i: number) => criterios.value.splice(i, 1)
const agregarNivel = (c: CriterioRubrica) => c.niveles.push({ etiqueta: '', puntos: 0 })
const quitarNivel = (c: CriterioRubrica, j: number) => c.niveles.splice(j, 1)

function cambiarTipo(tipo: ConfigResultado['tipo']) {
  config.value =
    tipo === 'suma'
      ? {
          tipo: 'suma',
          umbrales: [
            { min: 0, etiqueta: 'No cumple' },
            { min: 1, etiqueta: 'Cumple' },
          ],
        }
      : { tipo: 'todos_cumplen', nivel_cumple: 'Cumple', si: 'Cumple', no: 'No cumple' }
}

/** Etiquetas usadas en los niveles: sugerencias para "nivel que cuenta como cumplido". */
const etiquetas = computed(() => [
  ...new Set(
    criterios.value.flatMap((c) => c.niveles.map((n) => n.etiqueta.trim())).filter(Boolean),
  ),
])

function leerErrores(e: unknown) {
  errores.value = {}
  const datos = isAxiosError<ErrorApi>(e) ? e.response?.data : undefined
  if (datos?.errors) {
    for (const [campo, msgs] of Object.entries(datos.errors)) errores.value[campo] = msgs[0] ?? ''
  }
  avisar(datos?.errors ? 'Revisa los campos marcados.' : mensajeDeError(e), 'error')
}

async function guardar(silencioso = false) {
  if (!version.value) return false
  guardando.value = true
  try {
    const v = await rubricas.guardar(version.value.id, {
      config_resultado: config.value,
      criterios: criterios.value,
    })
    cargarEnEditor(v)
    if (!silencioso) avisar('Borrador guardado.')
    return true
  } catch (e) {
    leerErrores(e)
    return false
  } finally {
    guardando.value = false
  }
}

// Publicar y descartar
const confirmar = ref<'publicar' | 'descartar' | null>(null)
const procesando = ref(false)
async function ejecutar() {
  const v = version.value
  if (!v) return
  procesando.value = true
  try {
    if (confirmar.value === 'publicar') {
      if (sinGuardar.value && !(await guardar(true))) return
      const r = await rubricas.publicar(v.id)
      cargarEnEditor(r.data)
      avisar(r.message)
    } else {
      await rubricas.descartar(v.id)
      avisar('Borrador descartado.')
      version.value = null
    }
    cargarLista()
  } catch (e) {
    leerErrores(e)
  } finally {
    procesando.value = false
    confirmar.value = null
  }
}

const error = (campo: string) => errores.value[campo]
const errorCriterio = (i: number) =>
  Object.entries(errores.value).find(
    ([k]) => k.startsWith(`criterios.${i}.`) || k === `criterios.${i + 1}`,
  )?.[1]

// ── Vista previa: como la verá el PVS en la app ──────────────────────────────
const elegidos = ref<Record<number, number>>({})
const previa = computed(() => calcularResultado(config.value, criterios.value, elegidos.value))
watch(
  () => criterios.value.length,
  () => (elegidos.value = {}),
)

// Salir del panel con cambios sin guardar
function antesDeSalir(e: BeforeUnloadEvent) {
  if (sinGuardar.value) e.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', antesDeSalir))
onBeforeUnmount(() => window.removeEventListener('beforeunload', antesDeSalir))
// Salir por el menú con el borrador sin guardar
onBeforeRouteLeave(
  () => !sinGuardar.value || window.confirm('Tienes cambios sin guardar. ¿Salir de todos modos?'),
)
</script>

<template>
  <div>
    <!-- ═══ Lista de rúbricas ═══ -->
    <template v-if="!version">
      <p class="max-w-[65ch] text-texto-suave">
        Cada rúbrica tiene versiones. Edita un borrador y al publicarlo las PVS lo reciben en su
        siguiente sincronización; la versión anterior queda archivada y los registros hechos con
        ella se conservan.
      </p>

      <div v-if="errorLista" role="alert" class="mt-6 flex items-center gap-3">
        <p class="flex items-center gap-2 font-medium text-cinabrio">
          <PhWarningCircle :size="20" weight="bold" /> {{ errorLista }}
        </p>
        <BotonAccion variante="secundario" chico @click="cargarLista"
          >Intentar de nuevo</BotonAccion
        >
      </div>

      <div
        v-else-if="cargando && !lista.length"
        class="mt-6 grid gap-4 lg:grid-cols-2"
        aria-busy="true"
      >
        <div
          v-for="n in 2"
          :key="n"
          class="h-72 animate-pulse rounded-[var(--radius-tarjeta)] bg-superficie"
        />
      </div>

      <div v-else class="mt-6 grid gap-4 lg:grid-cols-2">
        <article
          v-for="(r, i) in lista"
          :key="r.id"
          class="entrada flex flex-col rounded-[var(--radius-tarjeta)] border border-borde bg-superficie p-6 shadow-[var(--shadow-suave)]"
          :style="{ '--i': i }"
          :aria-labelledby="`rubrica-${r.id}`"
        >
          <header class="flex items-start gap-4">
            <span
              class="titulo-institucional grid size-12 shrink-0 place-items-center rounded-xl bg-jade-50 text-2xl text-jade-800"
              aria-hidden="true"
              >{{ r.codigo }}</span
            >
            <div class="min-w-0">
              <h2 :id="`rubrica-${r.id}`" class="text-lg font-semibold">{{ r.nombre }}</h2>
              <p class="text-sm text-texto-suave">{{ PARA[r.aplica_a] }}</p>
            </div>
          </header>

          <dl class="mt-5 grid grid-cols-2 gap-4 border-y border-borde py-4">
            <div>
              <dt class="text-[13px] text-texto-suave">Versión vigente</dt>
              <dd class="mt-0.5 font-semibold">
                <template v-if="publicada(r)">
                  v{{ publicada(r)!.version }}
                  <span class="font-normal text-texto-suave">
                    · {{ publicada(r)!.criterios_count }} criterios</span
                  >
                </template>
                <span v-else class="font-medium text-cinabrio">Sin publicar</span>
              </dd>
            </div>
            <div>
              <dt class="text-[13px] text-texto-suave">Publicada</dt>
              <dd class="mt-0.5 text-[15px]">
                {{ formatoFecha(publicada(r)?.publicada_en, true) }}
                <span
                  v-if="publicada(r)?.publicada_por"
                  class="font-mono text-[13px] text-texto-suave"
                >
                  · {{ publicada(r)!.publicada_por }}</span
                >
              </dd>
            </div>
          </dl>

          <p v-if="!publicada(r)" class="mt-4 flex gap-2 text-sm text-cinabrio">
            <PhWarningCircle :size="18" weight="bold" class="shrink-0" />
            Sin versión publicada, las PVS no pueden registrar
            {{ r.aplica_a === 'FORMATIVA' ? 'evaluaciones formativas' : 'exámenes finales' }}.
          </p>

          <div class="mt-5 flex flex-wrap gap-2">
            <BotonAccion
              v-if="borrador(r)"
              :cargando="abriendo === borrador(r)!.id"
              @click="abrir(borrador(r)!)"
            >
              <PhPencilSimple :size="18" weight="bold" /> Continuar borrador v{{
                borrador(r)!.version
              }}
            </BotonAccion>
            <BotonAccion v-else :cargando="abriendo === r.id" @click="nuevaVersion(r)">
              <PhPlus :size="18" weight="bold" />
              {{ publicada(r) ? 'Nueva versión' : 'Crear primera versión' }}
            </BotonAccion>
          </div>

          <details v-if="r.versiones.length" class="group mt-5">
            <summary
              class="flex cursor-pointer items-center gap-2 text-sm font-semibold text-jade-700 select-none"
            >
              <PhClockCounterClockwise :size="16" weight="bold" /> Historial de versiones ({{
                r.versiones.length
              }})
            </summary>
            <ul class="mt-3 divide-y divide-borde">
              <li v-for="v in r.versiones" :key="v.id" class="flex items-center gap-3 py-2.5">
                <span class="w-10 font-mono text-sm font-semibold tabular">v{{ v.version }}</span>
                <InsigniaEstado :tono="ESTADO[v.estado].tono">{{
                  ESTADO[v.estado].texto
                }}</InsigniaEstado>
                <span class="flex-1 text-sm text-texto-suave tabular">
                  {{ v.criterios_count }} criterios ·
                  {{ formatoFecha(v.publicada_en ?? v.actualizada_en, true) }}
                </span>
                <BotonAccion
                  variante="fantasma"
                  chico
                  :cargando="abriendo === v.id"
                  @click="abrir(v)"
                >
                  {{ v.estado === 'borrador' ? 'Editar' : 'Ver'
                  }}<span class="sr-only"> versión {{ v.version }}</span>
                </BotonAccion>
              </li>
            </ul>
          </details>
        </article>
      </div>
    </template>

    <!-- ═══ Editor / visor de una versión ═══ -->
    <template v-else>
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <BotonAccion variante="fantasma" chico @click="volver">
          <PhArrowLeft :size="16" weight="bold" /> Rúbricas
        </BotonAccion>
        <h2 class="text-lg font-semibold">
          {{ version.rubrica.nombre }} · versión {{ version.version }}
        </h2>
        <InsigniaEstado :tono="ESTADO[version.estado].tono">{{
          ESTADO[version.estado].texto
        }}</InsigniaEstado>
        <span v-if="sinGuardar" class="text-sm font-medium text-texto-suave" role="status"
          >Cambios sin guardar</span
        >
      </div>
      <p v-if="!editable" class="mt-2 max-w-[70ch] text-sm text-texto-suave">
        Esta versión está {{ version.estado }} y ya no se edita{{
          version.registros_count
            ? ` (${version.registros_count.toLocaleString('es-MX')} registros la usan)`
            : ''
        }}. Para cambiarla, crea una versión nueva desde la lista.
      </p>

      <div class="mt-6 grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <form class="min-w-0" novalidate @submit.prevent="guardar()">
          <fieldset :disabled="!editable" class="contents">
            <!-- Cómo se calcula -->
            <section
              class="rounded-[var(--radius-tarjeta)] border border-borde bg-superficie p-6"
              aria-labelledby="titulo-resultado"
            >
              <h3 id="titulo-resultado" class="font-semibold">Cómo se calcula el resultado</h3>
              <div
                class="mt-3 flex flex-wrap gap-x-6 gap-y-2"
                role="radiogroup"
                aria-label="Tipo de cálculo"
              >
                <label class="flex items-center gap-2 text-[15px]">
                  <input
                    type="radio"
                    name="tipo"
                    class="size-4 accent-[var(--color-jade-700)]"
                    :checked="config.tipo === 'todos_cumplen'"
                    @change="cambiarTipo('todos_cumplen')"
                  />
                  Cumple si todos los obligatorios cumplen
                </label>
                <label class="flex items-center gap-2 text-[15px]">
                  <input
                    type="radio"
                    name="tipo"
                    class="size-4 accent-[var(--color-jade-700)]"
                    :checked="config.tipo === 'suma'"
                    @change="cambiarTipo('suma')"
                  />
                  Por suma de puntos
                </label>
              </div>

              <div
                v-if="config.tipo === 'todos_cumplen'"
                class="mt-4 grid items-end gap-4 sm:grid-cols-3"
              >
                <label class="block">
                  <span class="mb-1.5 block text-sm font-medium"
                    >Nivel que cuenta como cumplido</span
                  >
                  <input
                    v-model="config.nivel_cumple"
                    list="etiquetas-nivel"
                    class="campo"
                    :aria-invalid="error('config_resultado.nivel_cumple') ? 'true' : undefined"
                  />
                  <datalist id="etiquetas-nivel">
                    <option v-for="e in etiquetas" :key="e" :value="e" />
                  </datalist>
                </label>
                <label class="block">
                  <span class="mb-1.5 block text-sm font-medium">Resultado si cumple</span>
                  <input v-model="config.si" class="campo" />
                </label>
                <label class="block">
                  <span class="mb-1.5 block text-sm font-medium">Resultado si no</span>
                  <input v-model="config.no" class="campo" />
                </label>
              </div>

              <div v-else class="mt-4">
                <p class="text-sm text-texto-suave">
                  Gana el umbral más alto que alcance la suma. Incluye uno desde 0.
                </p>
                <ul class="mt-3 space-y-2">
                  <li v-for="(u, k) in config.umbrales" :key="k" class="flex items-end gap-2">
                    <label class="w-28">
                      <span class="mb-1 block text-[13px] text-texto-suave">Desde</span>
                      <input
                        v-model.number="u.min"
                        type="number"
                        min="0"
                        step="0.5"
                        class="campo tabular"
                      />
                    </label>
                    <label class="flex-1">
                      <span class="mb-1 block text-[13px] text-texto-suave">Resultado</span>
                      <input v-model="u.etiqueta" class="campo" />
                    </label>
                    <BotonAccion
                      variante="fantasma"
                      chico
                      :disabled="config.umbrales.length < 2"
                      @click="config.umbrales.splice(k, 1)"
                    >
                      <PhTrash :size="16" weight="bold" /><span class="sr-only">Quitar umbral</span>
                    </BotonAccion>
                  </li>
                </ul>
                <BotonAccion
                  v-if="editable"
                  class="mt-2"
                  variante="fantasma"
                  chico
                  @click="config.umbrales.push({ min: 0, etiqueta: '' })"
                >
                  <PhPlus :size="16" weight="bold" /> Umbral
                </BotonAccion>
              </div>
              <p
                v-if="error('config_resultado')"
                class="mt-3 text-[13px] font-medium text-cinabrio"
                role="alert"
              >
                {{ error('config_resultado') }}
              </p>
            </section>

            <!-- Criterios -->
            <section class="mt-6" aria-labelledby="titulo-criterios">
              <div class="flex items-baseline justify-between gap-4">
                <h3 id="titulo-criterios" class="font-semibold">
                  Criterios
                  <span class="font-normal text-texto-suave tabular">({{ criterios.length }})</span>
                </h3>
                <p
                  v-if="error('criterios')"
                  class="text-[13px] font-medium text-cinabrio"
                  role="alert"
                >
                  {{ error('criterios') }}
                </p>
              </div>

              <ol class="mt-3 space-y-4">
                <li
                  v-for="(c, i) in criterios"
                  :key="i"
                  class="rounded-[var(--radius-tarjeta)] border bg-superficie p-5"
                  :class="errorCriterio(i) ? 'border-cinabrio' : 'border-borde'"
                >
                  <div class="flex items-start gap-3">
                    <span
                      class="titulo-institucional mt-2 w-7 shrink-0 text-xl text-arena tabular"
                      aria-hidden="true"
                      >{{ i + 1 }}</span
                    >
                    <div class="min-w-0 flex-1 space-y-3">
                      <label class="block">
                        <span class="sr-only">Criterio {{ i + 1 }}</span>
                        <textarea
                          v-model="c.texto"
                          rows="2"
                          class="campo resize-y"
                          placeholder="Qué se revisa, p. ej. “Identifica las ideas principales del texto”"
                          :aria-invalid="error(`criterios.${i}.texto`) ? 'true' : undefined"
                        />
                      </label>
                      <label class="block">
                        <span class="sr-only">Ayuda para el PVS (opcional)</span>
                        <input
                          :value="c.ayuda ?? ''"
                          class="campo text-[15px]"
                          placeholder="Ayuda para el PVS (opcional)"
                          @input="c.ayuda = ($event.target as HTMLInputElement).value || null"
                        />
                      </label>
                      <label class="flex items-center gap-2 text-[15px]">
                        <input
                          v-model="c.obligatorio"
                          type="checkbox"
                          class="size-4 accent-[var(--color-jade-700)]"
                        />
                        Obligatorio
                      </label>

                      <fieldset>
                        <legend class="text-[13px] font-medium text-texto-suave">Niveles</legend>
                        <ul class="mt-1.5 space-y-2">
                          <li v-for="(n, j) in c.niveles" :key="j" class="flex items-center gap-2">
                            <label class="flex-1">
                              <span class="sr-only"
                                >Nivel {{ j + 1 }} del criterio {{ i + 1 }}</span
                              >
                              <input
                                v-model="n.etiqueta"
                                class="campo py-2"
                                placeholder="Etiqueta"
                                :aria-invalid="
                                  error(`criterios.${i}.niveles.${j}.etiqueta`) ? 'true' : undefined
                                "
                              />
                            </label>
                            <label class="w-24">
                              <span class="sr-only">Puntos</span>
                              <input
                                v-model.number="n.puntos"
                                type="number"
                                min="0"
                                step="0.5"
                                class="campo py-2 tabular"
                                aria-describedby="ayuda-puntos"
                              />
                            </label>
                            <BotonAccion
                              v-if="editable"
                              variante="fantasma"
                              chico
                              :disabled="c.niveles.length <= 2"
                              @click="quitarNivel(c, j)"
                            >
                              <PhTrash :size="16" weight="bold" /><span class="sr-only"
                                >Quitar nivel {{ j + 1 }}</span
                              >
                            </BotonAccion>
                          </li>
                        </ul>
                        <BotonAccion
                          v-if="editable && c.niveles.length < 10"
                          class="mt-1"
                          variante="fantasma"
                          chico
                          @click="agregarNivel(c)"
                        >
                          <PhPlus :size="16" weight="bold" /> Nivel
                        </BotonAccion>
                      </fieldset>
                      <p v-if="errorCriterio(i)" class="text-[13px] font-medium text-cinabrio">
                        {{ errorCriterio(i) }}
                      </p>
                    </div>

                    <div v-if="editable" class="flex shrink-0 flex-col gap-1">
                      <BotonAccion
                        variante="fantasma"
                        chico
                        :disabled="i === 0"
                        @click="mover(i, -1)"
                      >
                        <PhArrowUp :size="16" weight="bold" /><span class="sr-only"
                          >Subir criterio {{ i + 1 }}</span
                        >
                      </BotonAccion>
                      <BotonAccion
                        variante="fantasma"
                        chico
                        :disabled="i === criterios.length - 1"
                        @click="mover(i, 1)"
                      >
                        <PhArrowDown :size="16" weight="bold" /><span class="sr-only"
                          >Bajar criterio {{ i + 1 }}</span
                        >
                      </BotonAccion>
                      <BotonAccion variante="fantasma" chico @click="quitarCriterio(i)">
                        <PhTrash :size="16" weight="bold" /><span class="sr-only"
                          >Quitar criterio {{ i + 1 }}</span
                        >
                      </BotonAccion>
                    </div>
                  </div>
                </li>
              </ol>
              <p id="ayuda-puntos" class="sr-only">Puntos que suma este nivel</p>

              <button
                v-if="editable"
                type="button"
                class="mt-4 flex w-full items-center justify-center gap-2 rounded-[var(--radius-tarjeta)] border-[1.5px] border-dashed border-[#8a929e] bg-superficie py-4 font-semibold text-jade-700 transition-colors hover:border-jade-700"
                @click="agregarCriterio"
              >
                <PhPlus :size="18" weight="bold" /> Agregar criterio
              </button>
              <p v-if="!criterios.length && !editable" class="mt-3 text-texto-suave">
                Sin criterios.
              </p>
            </section>

            <!-- Acciones -->
            <div
              v-if="editable"
              class="sticky bottom-0 mt-6 flex flex-wrap items-center gap-2 border-t border-borde bg-fondo/95 py-4 backdrop-blur"
            >
              <BotonAccion tipo="submit" variante="secundario" :cargando="guardando"
                >Guardar borrador</BotonAccion
              >
              <BotonAccion :disabled="guardando" @click="confirmar = 'publicar'">
                <PhCheckCircle :size="18" weight="bold" /> Publicar versión {{ version.version }}
              </BotonAccion>
              <BotonAccion
                class="ml-auto"
                variante="fantasma"
                chico
                @click="confirmar = 'descartar'"
              >
                <PhTrash :size="16" weight="bold" /> Descartar
              </BotonAccion>
            </div>
          </fieldset>
        </form>

        <!-- Vista previa -->
        <aside class="xl:sticky xl:top-6" aria-labelledby="titulo-previa">
          <div class="rounded-[var(--radius-tarjeta)] border border-borde bg-superficie">
            <header class="border-b border-borde px-5 py-4">
              <h3 id="titulo-previa" class="font-semibold">Vista previa</h3>
              <p class="text-[13px] text-texto-suave">
                Así la llena el PVS en la app. Elige niveles para probar el cálculo.
              </p>
            </header>
            <ol class="max-h-[55vh] divide-y divide-borde overflow-y-auto">
              <li v-for="(c, i) in criterios" :key="i" class="px-5 py-4">
                <fieldset>
                  <legend class="text-[15px] font-medium">
                    {{ i + 1 }}. {{ c.texto || 'Criterio sin texto' }}
                    <span v-if="!c.obligatorio" class="font-normal text-texto-suave"
                      >(opcional)</span
                    >
                  </legend>
                  <p v-if="c.ayuda" class="mt-0.5 text-[13px] text-texto-suave">{{ c.ayuda }}</p>
                  <div class="mt-2 flex flex-wrap gap-2">
                    <label
                      v-for="(n, j) in c.niveles"
                      :key="j"
                      class="nivel cursor-pointer rounded-full border-[1.5px] px-3 py-1 text-sm transition-colors"
                      :class="
                        elegidos[i] === j
                          ? 'border-jade-700 bg-jade-50 font-semibold text-jade-800'
                          : 'border-borde hover:border-[#8a929e]'
                      "
                    >
                      <input
                        v-model="elegidos[i]"
                        type="radio"
                        :name="`previa-${i}`"
                        :value="j"
                        class="sr-only"
                      />
                      {{ n.etiqueta || '—' }}
                    </label>
                  </div>
                </fieldset>
              </li>
            </ol>
            <footer
              class="flex items-center justify-between gap-3 border-t border-borde bg-fondo/60 px-5 py-4"
              aria-live="polite"
            >
              <div>
                <p class="text-[13px] text-texto-suave">Resultado</p>
                <p class="text-lg font-semibold" :class="previa.faltan ? 'text-texto-suave' : ''">
                  {{ previa.faltan ? `Faltan ${previa.faltan} obligatorios` : previa.resultado }}
                </p>
              </div>
              <p class="text-right">
                <span class="block text-[13px] text-texto-suave">Puntos</span>
                <span class="font-mono text-lg font-semibold tabular">{{ previa.puntaje }}</span>
              </p>
            </footer>
          </div>
        </aside>
      </div>
    </template>

    <DialogoConfirmacion
      :abierto="confirmar !== null"
      :titulo="
        confirmar === 'publicar'
          ? `¿Publicar la versión ${version?.version}?`
          : `¿Descartar el borrador v${version?.version}?`
      "
      :accion="confirmar === 'publicar' ? 'Publicar' : 'Descartar'"
      :peligro="confirmar === 'descartar'"
      :cargando="procesando"
      @cancelar="confirmar = null"
      @confirmar="ejecutar"
    >
      <template v-if="confirmar === 'publicar'">
        Ya no se podrá editar. Las PVS la reciben en su siguiente sincronización y la versión
        anterior queda archivada; los registros que se capturaron con ella siguen siendo válidos.
      </template>
      <template v-else
        >Se pierden los cambios de este borrador. La versión publicada no cambia.</template
      >
    </DialogoConfirmacion>
  </div>
</template>

<style scoped>
.nivel:has(input:focus-visible) {
  outline: 3px solid var(--color-jade);
  outline-offset: 2px;
}
</style>
