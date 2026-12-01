<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  PhCheckCircle,
  PhDownloadSimple,
  PhFileXls,
  PhUploadSimple,
  PhWarningCircle,
} from '@phosphor-icons/vue'
import { mensajeDeError } from '@/api/http'
import { importaciones } from '@/api/panel'
import { useListado } from '@/composables/useListado'
import { useAvisos } from '@/composables/useAvisos'
import type { Importacion, TipoImportacion } from '@/types/api'
import BotonAccion from '@/components/ui/BotonAccion.vue'
import InsigniaEstado from '@/components/ui/InsigniaEstado.vue'
import PaginacionTabla from '@/components/ui/PaginacionTabla.vue'
import PanelLateral from '@/components/ui/PanelLateral.vue'
import TablaDatos from '@/components/ui/TablaDatos.vue'

/** Orden real de carga: sin padrón no hay a quién asignar ni a quién programar examen. */
const TIPOS: { valor: TipoImportacion; titulo: string; texto: string; columnas: string[] }[] = [
  {
    valor: 'educandos',
    titulo: 'Padrón de educandos',
    texto: 'Alta o actualización por clave del educando. Si ya existe, se actualizan sus datos.',
    columnas: ['clave_externa', 'nombre', 'coordinacion', 'apellidos, CURP, nivel, módulo…'],
  },
  {
    valor: 'asignaciones',
    titulo: 'Asesor de cada educando',
    texto: 'Asigna o cambia el asesor. El anterior queda en el historial.',
    columnas: ['clave_educando', 'asesor', 'vigente_desde'],
  },
  {
    valor: 'aplicaciones_examen',
    titulo: 'Exámenes programados',
    texto: 'Quién aplica cada examen final y cuándo. El aplicador no puede ser el asesor.',
    columnas: ['clave_educando', 'modulo', 'aplicador', 'fecha_programada'],
  },
]
const NOMBRE_TIPO = Object.fromEntries(TIPOS.map((t) => [t.valor, t.titulo])) as Record<
  TipoImportacion,
  string
>

const { avisar } = useAvisos()
const tipo = ref<TipoImportacion>('educandos')
const archivo = ref<File | null>(null)
const subiendo = ref(false)
const errorSubida = ref<string | null>(null)
const entrada = ref<HTMLInputElement>()
const arrastrando = ref(false)

function elegir(f: File | undefined | null) {
  errorSubida.value = null
  if (!f) return
  if (!/\.(xlsx|csv)$/i.test(f.name)) {
    errorSubida.value = 'Sube un archivo Excel (.xlsx) o CSV.'
    return
  }
  if (f.size > 10 * 1024 * 1024) {
    errorSubida.value = 'El archivo no debe pasar de 10 MB. Divídelo en partes.'
    return
  }
  archivo.value = f
}

function alSoltar(e: DragEvent) {
  arrastrando.value = false
  elegir(e.dataTransfer?.files[0])
}

const tamano = computed(() => {
  const b = archivo.value?.size ?? 0
  return b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`
})

async function subir() {
  if (!archivo.value) {
    errorSubida.value = 'Elige el archivo que vas a importar.'
    return
  }
  subiendo.value = true
  errorSubida.value = null
  try {
    await importaciones.subir(tipo.value, archivo.value)
    avisar('Archivo recibido. Se está procesando; el resultado aparece en el historial.')
    archivo.value = null
    if (entrada.value) entrada.value.value = ''
    if (pagina.value !== 1) pagina.value = 1
    else recargar()
  } catch (e) {
    errorSubida.value = mensajeDeError(e)
  } finally {
    subiendo.value = false
  }
}

// Historial: se refresca solo mientras haya importaciones en proceso
const { pagina, datos, cargando, error, recargar } = useListado(importaciones.listar, {})
const enProceso = computed(() =>
  datos.value?.data.some((i) => i.estado === 'pendiente' || i.estado === 'procesando'),
)
let temporizador: ReturnType<typeof setInterval> | undefined
watch(enProceso, (activo) => {
  clearInterval(temporizador)
  if (activo) temporizador = setInterval(recargar, 3000)
})
onBeforeUnmount(() => clearInterval(temporizador))

const fecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' })
const ESTADO: Record<
  Importacion['estado'],
  { texto: string; tono: 'jade' | 'ambar' | 'cinabrio' | 'neutro' }
> = {
  pendiente: { texto: 'En cola', tono: 'neutro' },
  procesando: { texto: 'Procesando', tono: 'ambar' },
  terminada: { texto: 'Terminada', tono: 'jade' },
  fallida: { texto: 'No se pudo leer', tono: 'cinabrio' },
}

// Detalle de errores
const detalle = ref<Importacion | null>(null)
const cargandoDetalle = ref(false)
async function verDetalle(i: Importacion) {
  detalle.value = i
  cargandoDetalle.value = true
  try {
    detalle.value = await importaciones.ver(i.id)
  } catch (e) {
    avisar(mensajeDeError(e), 'error')
  } finally {
    cargandoDetalle.value = false
  }
}
</script>

<template>
  <div>
    <section aria-labelledby="titulo-nueva">
      <h2 id="titulo-nueva" class="text-lg font-semibold">Nueva importación</h2>
      <p class="mt-1 max-w-[65ch] text-texto-suave">
        Carga en este orden. Cada fila se revisa por separado: las que tengan un problema se
        reportan y las demás se guardan.
      </p>

      <fieldset class="mt-5">
        <legend class="sr-only">Qué vas a importar</legend>
        <ol class="grid gap-3 md:grid-cols-3">
          <li v-for="(t, i) in TIPOS" :key="t.valor">
            <label
              class="tipo group relative flex h-full cursor-pointer flex-col rounded-[var(--radius-tarjeta)] border-[1.5px] bg-superficie p-5 transition-colors"
              :class="
                tipo === t.valor
                  ? 'border-jade-700 bg-jade-50/50'
                  : 'border-borde hover:border-[#8a929e]'
              "
            >
              <input v-model="tipo" type="radio" name="tipo" :value="t.valor" class="sr-only" />
              <span class="flex items-baseline gap-3">
                <span
                  class="titulo-institucional text-2xl tabular"
                  :class="tipo === t.valor ? 'text-jade-700' : 'text-arena'"
                  aria-hidden="true"
                  >{{ i + 1 }}</span
                >
                <span class="font-semibold">{{ t.titulo }}</span>
              </span>
              <span class="mt-2 text-sm text-texto-suave">{{ t.texto }}</span>
              <span class="mt-3 flex flex-wrap gap-1.5">
                <code
                  v-for="c in t.columnas"
                  :key="c"
                  class="rounded bg-fondo px-1.5 py-0.5 font-mono text-[12px] text-texto"
                  >{{ c }}</code
                >
              </span>
              <a
                :href="importaciones.urlPlantilla(t.valor)"
                class="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-jade-700 underline-offset-4 hover:underline"
                @click.stop
              >
                <PhDownloadSimple :size="16" weight="bold" /> Plantilla CSV
                <span class="sr-only">de {{ t.titulo }}</span>
              </a>
            </label>
          </li>
        </ol>
      </fieldset>

      <form class="mt-4" novalidate @submit.prevent="subir">
        <label
          class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-tarjeta)] border-[1.5px] border-dashed px-6 py-8 text-center transition-colors"
          :class="
            arrastrando
              ? 'border-jade bg-jade-50'
              : errorSubida
                ? 'border-cinabrio bg-superficie'
                : 'border-[#8a929e] bg-superficie hover:border-jade-700'
          "
          @dragover.prevent="arrastrando = true"
          @dragleave="arrastrando = false"
          @drop.prevent="alSoltar"
        >
          <input
            ref="entrada"
            type="file"
            accept=".xlsx,.csv"
            class="sr-only"
            :aria-invalid="errorSubida ? 'true' : undefined"
            aria-describedby="ayuda-archivo"
            @change="elegir(($event.target as HTMLInputElement).files?.[0])"
          />
          <template v-if="archivo">
            <PhFileXls :size="32" weight="duotone" class="text-jade-700" />
            <span class="font-semibold">{{ archivo.name }}</span>
            <span class="text-sm text-texto-suave">{{ tamano }} · Haz clic para cambiarlo</span>
          </template>
          <template v-else>
            <PhUploadSimple :size="28" weight="bold" class="text-texto-suave" />
            <span class="font-semibold">Elige o arrastra el archivo aquí</span>
            <span id="ayuda-archivo" class="text-sm text-texto-suave"
              >Excel (.xlsx) o CSV, hasta 10 MB. La primera fila lleva los nombres de las
              columnas.</span
            >
          </template>
        </label>
        <p
          v-if="errorSubida"
          role="alert"
          class="mt-2 flex items-center gap-1.5 text-sm font-medium text-cinabrio"
        >
          <PhWarningCircle :size="16" weight="bold" /> {{ errorSubida }}
        </p>
        <div class="mt-4 flex justify-end">
          <BotonAccion tipo="submit" :cargando="subiendo"
            >Importar {{ NOMBRE_TIPO[tipo].toLowerCase() }}</BotonAccion
          >
        </div>
      </form>
    </section>

    <section class="mt-12" aria-labelledby="titulo-historial">
      <h2 id="titulo-historial" class="text-lg font-semibold">Historial</h2>
      <TablaDatos
        class="mt-4"
        titulo="Historial de importaciones"
        :cargando
        :error
        :vacia="!datos?.data.length"
        @reintentar="recargar"
      >
        <template #vacio>
          <p class="font-medium">Todavía no se ha importado nada.</p>
          <p class="mt-1 text-sm text-texto-suave">
            Empieza por el padrón de educandos; descarga su plantilla arriba.
          </p>
        </template>
        <table>
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Qué se importó</th>
              <th scope="col">Por</th>
              <th scope="col">Resultado</th>
              <th scope="col">Estado</th>
              <th scope="col"><span class="sr-only">Detalle</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="i in datos?.data" :key="i.id">
              <td class="tabular text-sm whitespace-nowrap">
                {{ i.creada_en ? fecha.format(new Date(i.creada_en)) : '—' }}
              </td>
              <td class="font-medium">{{ NOMBRE_TIPO[i.tipo] }}</td>
              <td class="font-mono text-[13px] text-texto-suave">{{ i.subida_por ?? '—' }}</td>
              <td class="tabular text-sm">
                <template v-if="i.estado === 'terminada'">
                  <span class="inline-flex items-center gap-1 text-jade-800">
                    <PhCheckCircle :size="16" weight="fill" />
                    {{ i.filas_ok.toLocaleString('es-MX') }} guardadas
                  </span>
                  <span
                    v-if="i.filas_error"
                    class="ml-3 inline-flex items-center gap-1 text-cinabrio"
                  >
                    <PhWarningCircle :size="16" weight="fill" />
                    {{ i.filas_error.toLocaleString('es-MX') }} con error
                  </span>
                </template>
                <span v-else class="text-texto-suave">—</span>
              </td>
              <td>
                <InsigniaEstado :tono="ESTADO[i.estado].tono">{{
                  ESTADO[i.estado].texto
                }}</InsigniaEstado>
              </td>
              <td class="text-right">
                <BotonAccion
                  v-if="i.filas_error || i.estado === 'fallida'"
                  variante="fantasma"
                  chico
                  @click="verDetalle(i)"
                >
                  Ver errores<span class="sr-only"> de la importación del {{ i.creada_en }}</span>
                </BotonAccion>
              </td>
            </tr>
          </tbody>
        </table>
      </TablaDatos>
      <PaginacionTabla v-model="pagina" :datos etiqueta="importaciones" />
    </section>

    <PanelLateral
      :abierto="!!detalle"
      :titulo="detalle ? NOMBRE_TIPO[detalle.tipo] : ''"
      :descripcion="
        detalle?.estado === 'fallida'
          ? 'El archivo no se pudo leer.'
          : `${detalle?.filas_error ?? 0} filas no se guardaron. Corrígelas en tu archivo y vuelve a importarlo: lo que ya entró no se duplica.`
      "
      @cerrar="detalle = null"
    >
      <div v-if="cargandoDetalle" class="space-y-2" aria-busy="true">
        <div v-for="n in 5" :key="n" class="h-12 animate-pulse rounded-md bg-fondo" />
      </div>
      <ul v-else class="divide-y divide-borde">
        <li v-for="e in detalle?.errores" :key="`${e.fila}-${e.mensaje}`" class="flex gap-4 py-3">
          <span class="w-16 shrink-0 font-mono text-sm text-texto-suave tabular">{{
            e.fila ? `Fila ${e.fila}` : 'Archivo'
          }}</span>
          <span class="text-[15px]">{{ e.mensaje }}</span>
        </li>
      </ul>
      <p
        v-if="detalle && (detalle.errores?.length ?? 0) < detalle.filas_error"
        class="mt-4 text-sm text-texto-suave"
      >
        Se muestran los primeros {{ detalle.errores?.length }} errores.
      </p>
    </PanelLateral>
  </div>
</template>

<style scoped>
/* Foco visible en la tarjeta cuando el radio (oculto) tiene el foco */
.tipo:has(input:focus-visible) {
  outline: 3px solid var(--color-jade);
  outline-offset: 2px;
}
</style>
