<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { PhCamera, PhCopy, PhFiles } from '@phosphor-icons/vue'
import { obtenerCatalogos, revision } from '@/api/panel'
import { useListado } from '@/composables/useListado'
import { useAuthStore } from '@/stores/auth'
import type { Catalogos, EstadoVerificacion, PaginaRevision } from '@/types/api'
import { ESTADO_VERIFICACION, NOMBRE_TIPO, formatoFecha } from '@/utils/verificaciones'
import CampoBusqueda from '@/components/ui/CampoBusqueda.vue'
import PaginacionTabla from '@/components/ui/PaginacionTabla.vue'
import PestanasVista from '@/components/ui/PestanasVista.vue'
import TablaDatos from '@/components/ui/TablaDatos.vue'

const auth = useAuthStore()
const router = useRouter()
const listas = shallowRef<Catalogos | null>(null)
onMounted(async () => {
  if (auth.esAdmin) listas.value = await obtenerCatalogos().catch(() => null)
})

type Pestana = Exclude<EstadoVerificacion, 'borrador'>
const ORDEN: Pestana[] = ['registrada', 'observada', 'en_correccion', 'aceptada', 'anulada']

const { filtros, pagina, datos, cargando, error, recargar } = useListado<
  PaginaRevision['data'][number],
  Record<string, string | number>
>(
  async (f) => {
    const r = await revision.listar(f)
    totales.value = r.totales
    return r
  },
  {
    estado: 'registrada',
    buscar: '',
    tipo: '',
    coordinacion_id: '',
    desde: '',
    hasta: '',
    imagen_repetida: '',
  },
)

const totales = ref<PaginaRevision['totales']>({})
const pestanas = computed(() =>
  ORDEN.map((e) => ({
    valor: e,
    texto: `${ESTADO_VERIFICACION[e].texto}${totales.value[e] ? ` · ${totales.value[e]}` : ''}`,
  })),
)
const estado = computed({
  get: () => filtros.estado as Pestana,
  set: (v: Pestana) => (filtros.estado = v),
})

const hayFiltros = computed(
  () =>
    !!(
      filtros.buscar ||
      filtros.tipo ||
      filtros.coordinacion_id ||
      filtros.desde ||
      filtros.hasta ||
      filtros.imagen_repetida
    ),
)
const abrir = (id: string) => router.push({ name: 'revision-detalle', params: { id } })
const tipoTexto = (t: keyof typeof NOMBRE_TIPO) => NOMBRE_TIPO[t]
const reloj = new Intl.DateTimeFormat('es-MX', { timeStyle: 'short' })
const hora = (iso: string) => reloj.format(new Date(iso))
</script>

<template>
  <div>
    <PestanasVista v-model="estado" :opciones="pestanas" etiqueta="Estado de los registros" />

    <div class="flex flex-wrap items-end gap-3 pt-6">
      <CampoBusqueda
        v-model="filtros.buscar as string"
        etiqueta="Buscar por folio, nombre o clave del educando"
        marcador="Folio, nombre o clave"
      />
      <label class="w-full min-w-[10rem] sm:w-auto">
        <span class="sr-only">Tipo de registro</span>
        <select v-model="filtros.tipo" class="campo">
          <option value="">Todos los tipos</option>
          <option value="FORMATIVA">Formativas 1 y 2</option>
          <option value="FORMATIVA_1">Formativa 1</option>
          <option value="FORMATIVA_2">Formativa 2</option>
          <option value="EXAMEN_FINAL">Examen final</option>
        </select>
      </label>
      <label v-if="auth.esAdmin" class="w-full min-w-[11rem] sm:w-auto">
        <span class="sr-only">Coordinación de Zona</span>
        <select v-model="filtros.coordinacion_id" class="campo">
          <option value="">Todas las zonas</option>
          <option v-for="c in listas?.coordinaciones" :key="c.id" :value="c.id">
            {{ c.clave }} · {{ c.nombre }}
          </option>
        </select>
      </label>
      <fieldset class="flex flex-wrap items-center gap-2">
        <legend class="sr-only">Periodo de captura</legend>
        <label class="flex items-center gap-2 text-[15px]">
          Del
          <input v-model="filtros.desde" type="date" class="campo w-[11.5rem]" />
        </label>
        <label class="flex items-center gap-2 text-[15px]">
          al
          <input
            v-model="filtros.hasta"
            type="date"
            class="campo w-[11.5rem]"
            :min="filtros.desde as string"
          />
        </label>
      </fieldset>
      <label class="flex min-h-[2.9rem] items-center gap-2 px-1 text-[15px]">
        <input
          v-model="filtros.imagen_repetida"
          type="checkbox"
          true-value="1"
          false-value=""
          class="size-4 accent-[var(--color-jade-700)]"
        />
        Solo con imagen repetida
      </label>
    </div>

    <TablaDatos
      class="mt-5"
      titulo="Registros"
      :cargando
      :error
      :vacia="!datos?.data.length"
      @reintentar="recargar"
    >
      <template #vacio>
        <p class="font-medium">
          {{ hayFiltros ? 'Ningún registro coincide.' : 'No hay registros en este estado.' }}
        </p>
        <p class="mt-1 text-sm text-texto-suave">
          {{
            hayFiltros
              ? 'Quita algún filtro o revisa la búsqueda.'
              : 'Los registros llegan cuando las PVS sincronizan su teléfono.'
          }}
        </p>
      </template>
      <table>
        <thead>
          <tr>
            <th scope="col">Folio</th>
            <th scope="col">Capturado</th>
            <th scope="col">Persona educanda</th>
            <th scope="col">Módulo</th>
            <th scope="col">PVS</th>
            <th scope="col">Resultado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="v in datos?.data" :key="v.id" class="cursor-pointer" @click="abrir(v.id)">
            <td class="whitespace-nowrap">
              <RouterLink
                :to="{ name: 'revision-detalle', params: { id: v.id } }"
                class="font-mono text-[13px] font-semibold text-jade-800 underline-offset-4 hover:underline"
                @click.stop
                >{{ v.folio }}</RouterLink
              >
              <span
                v-if="v.imagen_repetida"
                class="ml-1 inline-flex translate-y-0.5 text-cinabrio"
                title="Una foto aparece también en otro registro"
              >
                <PhCopy :size="16" weight="bold" aria-hidden="true" />
                <span class="sr-only">Imagen repetida</span>
              </span>
              <span class="block text-[13px] text-texto-suave">{{ tipoTexto(v.tipo) }}</span>
            </td>
            <td class="text-sm whitespace-nowrap tabular">
              {{ formatoFecha(v.capturada_en, true) }}
              <span class="block text-[13px] text-texto-suave">{{ hora(v.capturada_en) }}</span>
            </td>
            <td>
              <p class="font-medium">{{ v.educando.nombre_completo }}</p>
              <p class="font-mono text-[12px] whitespace-nowrap text-texto-suave">
                {{ v.educando.clave_externa
                }}<template v-if="auth.esAdmin"> · {{ v.coordinacion.clave }}</template>
              </p>
            </td>
            <td class="text-sm">
              <span class="font-mono text-[13px]">{{ v.modulo.clave }}</span>
              <span class="block max-w-[12rem] truncate text-texto-suave">{{
                v.modulo.nombre
              }}</span>
            </td>
            <td class="text-sm">{{ v.registrado_por.nombre }}</td>
            <td class="text-sm whitespace-nowrap">
              <span class="font-medium">{{ v.resultado ?? '—' }}</span>
              <span class="ml-2 inline-flex items-center gap-1 text-texto-suave tabular">
                <component
                  :is="v.tipo === 'EXAMEN_FINAL' ? PhFiles : PhCamera"
                  :size="15"
                  aria-hidden="true"
                />
                {{ v.evidencias_count }}
                <span class="sr-only">{{ v.tipo === 'EXAMEN_FINAL' ? 'hojas' : 'fotos' }}</span>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </TablaDatos>
    <PaginacionTabla v-model="pagina" :datos etiqueta="registros" />
  </div>
</template>
