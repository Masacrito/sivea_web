<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { PhCalendarPlus, PhUserSwitch, PhX } from '@phosphor-icons/vue'
import { mensajeDeError } from '@/api/http'
import { educandos, obtenerCatalogos } from '@/api/panel'
import { useListado } from '@/composables/useListado'
import { useAvisos } from '@/composables/useAvisos'
import { useAuthStore } from '@/stores/auth'
import type { AplicacionExamen, Catalogos, Educando, EstadoExamen, Pvs } from '@/types/api'
import BotonAccion from '@/components/ui/BotonAccion.vue'
import CampoFormulario from '@/components/ui/CampoFormulario.vue'
import CampoBusqueda from '@/components/ui/CampoBusqueda.vue'
import DialogoConfirmacion from '@/components/ui/DialogoConfirmacion.vue'
import InsigniaEstado from '@/components/ui/InsigniaEstado.vue'
import PaginacionTabla from '@/components/ui/PaginacionTabla.vue'
import PanelLateral from '@/components/ui/PanelLateral.vue'
import PestanasVista from '@/components/ui/PestanasVista.vue'
import TablaDatos from '@/components/ui/TablaDatos.vue'

const auth = useAuthStore()
// Solo la administración asigna asesor y programa exámenes; la Coordinación consulta
const gestiona = computed(() => auth.puede('gestionar_asignaciones'))
const { avisar } = useAvisos()
const listas = shallowRef<Catalogos | null>(null)
const asesores = shallowRef<Pvs[]>([])

const pestana = ref<'educandos' | 'examenes'>('educandos')
const PESTANAS = [
  { valor: 'educandos' as const, texto: 'Educandos' },
  { valor: 'examenes' as const, texto: 'Exámenes programados' },
]

const fechaCorta = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeZone: 'UTC' })
const formatoFecha = (f: string | null) => (f ? fechaCorta.format(new Date(f)) : '—')

// ── Educandos ────────────────────────────────────────────────────────────────
const lista = useListado(educandos.listar, {
  buscar: '',
  asesor_id: '' as number | '',
  sin_asesor: '' as '' | '1',
  coordinacion_id: '' as number | '',
  activo: '1',
})

async function cargarAsesores() {
  const zona = auth.esAdmin ? Number(lista.filtros.coordinacion_id) || undefined : undefined
  asesores.value = await educandos.pvs('pvs_asesor', zona).catch(() => [])
}
onMounted(async () => {
  listas.value = await obtenerCatalogos().catch(() => null)
  cargarAsesores()
})
watch(
  () => lista.filtros.coordinacion_id,
  () => {
    lista.filtros.asesor_id = ''
    cargarAsesores()
  },
)

// Selección para asignar en bloque (se conserva al cambiar de página)
const seleccion = ref(new Map<number, Educando>())
const visibles = computed(() => lista.datos.value?.data ?? [])
const todosMarcados = computed(
  () => visibles.value.length > 0 && visibles.value.every((e) => seleccion.value.has(e.id)),
)
function alternar(e: Educando) {
  const m = new Map(seleccion.value)
  if (m.has(e.id)) m.delete(e.id)
  else m.set(e.id, e)
  seleccion.value = m
}
function alternarTodos() {
  const m = new Map(seleccion.value)
  if (todosMarcados.value) visibles.value.forEach((e) => m.delete(e.id))
  else visibles.value.forEach((e) => m.set(e.id, e))
  seleccion.value = m
}

// Asignar asesor
const panelAsignar = ref(false)
const asesorElegido = ref<number | ''>('')
const asignando = ref(false)
const errorAsignar = ref<string | null>(null)
const zonasSeleccion = computed(
  () => new Set([...seleccion.value.values()].map((e) => e.coordinacion.id)),
)
const asesoresDeZona = shallowRef<Pvs[]>([])

async function abrirAsignar() {
  errorAsignar.value = null
  asesorElegido.value = ''
  panelAsignar.value = true
  if (zonasSeleccion.value.size === 1) {
    const [zona] = zonasSeleccion.value
    asesoresDeZona.value = await educandos.pvs('pvs_asesor', zona).catch(() => [])
  } else asesoresDeZona.value = []
}

async function asignar() {
  if (!asesorElegido.value) {
    errorAsignar.value = 'Elige al asesor.'
    return
  }
  asignando.value = true
  errorAsignar.value = null
  try {
    const r = await educandos.asignar([...seleccion.value.keys()], asesorElegido.value)
    avisar(r.message)
    seleccion.value = new Map()
    panelAsignar.value = false
    lista.recargar()
    cargarAsesores()
  } catch (e) {
    errorAsignar.value = mensajeDeError(e)
  } finally {
    asignando.value = false
  }
}

// Programar examen
const panelExamen = ref(false)
const educandoExamen = ref<Educando | null>(null)
const aplicadores = shallowRef<Pvs[]>([])
const formExamen = reactive({
  modulo_id: '' as number | '',
  aplicador_id: '' as number | '',
  fecha_programada: '',
})
const erroresExamen = ref<Record<string, string>>({})
const errorExamen = ref<string | null>(null)
const programando = ref(false)
const hoy = new Date().toISOString().slice(0, 10)

const modulosDelNivel = computed(() => {
  const nivel = educandoExamen.value?.nivel?.id
  const todos = listas.value?.modulos ?? []
  return nivel ? todos.filter((m) => m.nivel_id === nivel) : todos
})

async function abrirExamen(e: Educando) {
  educandoExamen.value = e
  Object.assign(formExamen, { modulo_id: '', aplicador_id: '', fecha_programada: '' })
  erroresExamen.value = {}
  errorExamen.value = null
  panelExamen.value = true
  // El asesor del educando no puede aplicarle: se quita de la lista desde aquí
  aplicadores.value = (
    await educandos.pvs('pvs_aplicador', e.coordinacion.id).catch(() => [])
  ).filter((p) => p.id_usuario !== e.asesor?.id_usuario)
}

async function programar() {
  if (!educandoExamen.value) return
  programando.value = true
  erroresExamen.value = {}
  errorExamen.value = null
  try {
    await educandos.programarExamen({ educando_id: educandoExamen.value.id, ...formExamen })
    avisar(`Examen programado para ${educandoExamen.value.nombre_completo}.`)
    panelExamen.value = false
    if (pestana.value === 'examenes') examenes.recargar()
  } catch (e) {
    const r = (e as { response?: { data?: { errors?: Record<string, string[]> } } }).response?.data
    if (r?.errors)
      erroresExamen.value = Object.fromEntries(
        Object.entries(r.errors).map(([k, v]) => [k, v[0] ?? '']),
      )
    else errorExamen.value = mensajeDeError(e)
  } finally {
    programando.value = false
  }
}

// ── Exámenes programados ─────────────────────────────────────────────────────
const examenes = useListado(educandos.examenes, {
  buscar: '',
  estado: 'programado' as EstadoExamen | '',
})
const ESTADO_EXAMEN: Record<
  EstadoExamen,
  { texto: string; tono: 'jade' | 'ambar' | 'cinabrio' | 'neutro' }
> = {
  programado: { texto: 'Programado', tono: 'ambar' },
  aplicado: { texto: 'Aplicado', tono: 'jade' },
  no_presentado: { texto: 'No se presentó', tono: 'cinabrio' },
  cancelado: { texto: 'Cancelado', tono: 'neutro' },
}
watch(pestana, (p) => p === 'examenes' && examenes.recargar())

const porCancelar = ref<AplicacionExamen | null>(null)
const cancelando = ref(false)
async function cancelar() {
  if (!porCancelar.value) return
  cancelando.value = true
  try {
    await educandos.cancelarExamen(porCancelar.value.id)
    avisar('Se canceló el examen.')
    examenes.recargar()
  } catch (e) {
    avisar(mensajeDeError(e), 'error')
  } finally {
    cancelando.value = false
    porCancelar.value = null
  }
}
</script>

<template>
  <div>
    <PestanasVista v-model="pestana" :opciones="PESTANAS" etiqueta="Vista" />

    <!-- Educandos -->
    <div
      v-show="pestana === 'educandos'"
      id="contenido-educandos"
      role="tabpanel"
      aria-labelledby="pestana-educandos"
      class="pt-6"
    >
      <div class="flex flex-wrap items-end gap-3">
        <CampoBusqueda
          v-model="lista.filtros.buscar"
          etiqueta="Buscar por nombre, clave o CURP"
          marcador="Nombre, clave o CURP"
        />
        <label v-if="auth.esAdmin" class="w-full sm:w-auto min-w-[11rem]">
          <span class="sr-only">Coordinación de Zona</span>
          <select v-model="lista.filtros.coordinacion_id" class="campo">
            <option value="">Todas las zonas</option>
            <option v-for="c in listas?.coordinaciones" :key="c.id" :value="c.id">
              {{ c.clave }} · {{ c.nombre }}
            </option>
          </select>
        </label>
        <label class="w-full sm:w-auto min-w-[12rem]">
          <span class="sr-only">Asesor</span>
          <select
            v-model="lista.filtros.asesor_id"
            class="campo"
            :disabled="lista.filtros.sin_asesor === '1'"
          >
            <option value="">Cualquier asesor</option>
            <option v-for="a in asesores" :key="a.id_usuario" :value="a.id_usuario">
              {{ a.nombre }} ({{ a.asignaciones_vigentes_count }})
            </option>
          </select>
        </label>
        <label class="flex min-h-[2.9rem] items-center gap-2 px-1 text-[15px]">
          <input
            v-model="lista.filtros.sin_asesor"
            type="checkbox"
            true-value="1"
            false-value=""
            class="size-4 accent-[var(--color-jade-700)]"
          />
          Solo sin asesor
        </label>
      </div>

      <TablaDatos
        class="mt-5"
        titulo="Educandos"
        :cargando="lista.cargando.value"
        :error="lista.error.value"
        :vacia="!visibles.length"
        @reintentar="lista.recargar"
      >
        <template #vacio>
          <p class="font-medium">
            {{
              lista.filtros.buscar || lista.filtros.asesor_id || lista.filtros.sin_asesor
                ? 'Ningún educando coincide.'
                : 'Aún no hay educandos.'
            }}
          </p>
          <p class="mt-1 text-sm text-texto-suave">
            {{
              lista.filtros.buscar || lista.filtros.asesor_id || lista.filtros.sin_asesor
                ? 'Quita algún filtro o revisa la búsqueda.'
                : 'El padrón se carga en Importaciones.'
            }}
          </p>
        </template>
        <table>
          <thead>
            <tr>
              <th v-if="gestiona" scope="col" class="w-10">
                <input
                  type="checkbox"
                  class="size-4 accent-white"
                  :checked="todosMarcados"
                  aria-label="Seleccionar todos los de esta página"
                  @change="alternarTodos"
                />
              </th>
              <th scope="col">Educando</th>
              <th scope="col">Localidad</th>
              <th scope="col">Asesor</th>
              <th v-if="gestiona" scope="col"><span class="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="e in visibles"
              :key="e.id"
              :class="{ '!bg-jade-50/60': seleccion.has(e.id) }"
            >
              <td v-if="gestiona">
                <input
                  type="checkbox"
                  class="size-4 accent-[var(--color-jade-700)]"
                  :checked="seleccion.has(e.id)"
                  :aria-label="`Seleccionar a ${e.nombre_completo}`"
                  @change="alternar(e)"
                />
              </td>
              <td>
                <p class="font-medium">{{ e.nombre_completo }}</p>
                <p class="font-mono text-[13px] text-texto-suave">
                  {{ e.clave_externa }}<template v-if="e.nivel"> · {{ e.nivel.nombre }}</template>
                </p>
              </td>
              <td class="text-sm">
                <template v-if="e.localidad">
                  {{ e.localidad.nombre }}
                  <span
                    v-if="e.localidad.municipio !== e.localidad.nombre"
                    class="block text-texto-suave"
                    >{{ e.localidad.municipio }}</span
                  >
                </template>
                <span v-else class="text-texto-suave">—</span>
                <span v-if="auth.esAdmin" class="block font-mono text-[12px] text-texto-suave">{{
                  e.coordinacion.clave
                }}</span>
              </td>
              <td class="text-sm">
                <template v-if="e.asesor">
                  {{ e.asesor.nombre }}
                  <span class="block text-texto-suave"
                    >desde {{ formatoFecha(e.asesor_desde) }}</span
                  >
                </template>
                <InsigniaEstado v-else tono="magenta">Sin asesor</InsigniaEstado>
              </td>
              <td v-if="gestiona" class="text-right">
                <BotonAccion variante="fantasma" chico @click="abrirExamen(e)">
                  <PhCalendarPlus :size="16" weight="bold" />
                  Programar examen<span class="sr-only"> de {{ e.nombre_completo }}</span>
                </BotonAccion>
              </td>
            </tr>
          </tbody>
        </table>
      </TablaDatos>
      <PaginacionTabla
        v-model="lista.pagina.value"
        :datos="lista.datos.value"
        etiqueta="educandos"
      />

      <!-- Barra de selección -->
      <Transition name="barra">
        <div
          v-if="gestiona && seleccion.size"
          class="sticky bottom-4 z-10 mt-4 flex flex-wrap items-center gap-3 rounded-[var(--radius-tarjeta)] bg-noche px-5 py-3 text-white shadow-[var(--shadow-elevada)]"
          role="region"
          aria-label="Educandos seleccionados"
        >
          <p class="tabular font-medium">
            {{ seleccion.size }}
            {{ seleccion.size === 1 ? 'educando seleccionado' : 'educandos seleccionados' }}
          </p>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-[var(--radius-boton)] px-2 py-1 text-sm text-noche-texto hover:bg-white/10 hover:text-white"
            @click="seleccion = new Map()"
          >
            <PhX :size="14" weight="bold" /> Quitar selección
          </button>
          <BotonAccion class="ml-auto" @click="abrirAsignar">
            <PhUserSwitch :size="18" weight="bold" /> Asignar asesor
          </BotonAccion>
        </div>
      </Transition>
    </div>

    <!-- Exámenes -->
    <div
      v-show="pestana === 'examenes'"
      id="contenido-examenes"
      role="tabpanel"
      aria-labelledby="pestana-examenes"
      class="pt-6"
    >
      <div class="flex flex-wrap items-end gap-3">
        <CampoBusqueda
          v-model="examenes.filtros.buscar"
          etiqueta="Buscar por educando"
          marcador="Nombre o clave del educando"
        />
        <label class="w-full sm:w-auto min-w-[11rem]">
          <span class="sr-only">Estado del examen</span>
          <select v-model="examenes.filtros.estado" class="campo">
            <option value="">Cualquier estado</option>
            <option v-for="(v, k) in ESTADO_EXAMEN" :key="k" :value="k">{{ v.texto }}</option>
          </select>
        </label>
      </div>
      <TablaDatos
        class="mt-5"
        titulo="Exámenes programados"
        :cargando="examenes.cargando.value"
        :error="examenes.error.value"
        :vacia="!examenes.datos.value?.data.length"
        @reintentar="examenes.recargar"
      >
        <template #vacio>
          <p class="font-medium">No hay exámenes con ese filtro.</p>
          <p class="mt-1 text-sm text-texto-suave">
            {{
              gestiona
                ? 'Se programan desde la pestaña Educandos con “Programar examen”.'
                : 'Los programa la administración estatal.'
            }}
          </p>
        </template>
        <table>
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Educando</th>
              <th scope="col">Módulo</th>
              <th scope="col">Aplicador</th>
              <th scope="col">Estado</th>
              <th v-if="gestiona" scope="col"><span class="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in examenes.datos.value?.data" :key="a.id">
              <td class="tabular text-sm whitespace-nowrap">
                {{ formatoFecha(a.fecha_programada) }}
              </td>
              <td>
                <p class="font-medium">{{ a.educando.nombre_completo }}</p>
                <p class="font-mono text-[13px] text-texto-suave">{{ a.educando.clave_externa }}</p>
              </td>
              <td class="text-sm">
                <span class="font-mono text-[13px]">{{ a.modulo.clave }}</span>
                <span class="block text-texto-suave">{{ a.modulo.nombre }}</span>
              </td>
              <td class="text-sm">{{ a.aplicador.nombre }}</td>
              <td>
                <InsigniaEstado :tono="ESTADO_EXAMEN[a.estado].tono">{{
                  ESTADO_EXAMEN[a.estado].texto
                }}</InsigniaEstado>
              </td>
              <td v-if="gestiona" class="text-right">
                <BotonAccion
                  v-if="a.estado === 'programado'"
                  variante="fantasma"
                  chico
                  @click="porCancelar = a"
                >
                  Cancelar<span class="sr-only"> examen de {{ a.educando.nombre_completo }}</span>
                </BotonAccion>
              </td>
            </tr>
          </tbody>
        </table>
      </TablaDatos>
      <PaginacionTabla
        v-model="examenes.pagina.value"
        :datos="examenes.datos.value"
        etiqueta="exámenes"
      />
    </div>

    <!-- Panel: asignar asesor -->
    <PanelLateral
      :abierto="panelAsignar"
      titulo="Asignar asesor"
      :descripcion="`${seleccion.size} ${seleccion.size === 1 ? 'educando' : 'educandos'}. Si ya tenían asesor, el anterior queda en su historial.`"
      @cerrar="panelAsignar = false"
    >
      <p
        v-if="zonasSeleccion.size > 1"
        role="alert"
        class="rounded-[var(--radius-campo)] bg-cinabrio-50 px-4 py-3 text-sm font-medium text-cinabrio"
      >
        Elegiste educandos de {{ zonasSeleccion.size }} Coordinaciones de Zona. Selecciona solo los
        de una para asignarles asesor.
      </p>
      <form v-else id="form-asignar" novalidate @submit.prevent="asignar">
        <p
          v-if="errorAsignar"
          role="alert"
          class="mb-4 rounded-[var(--radius-campo)] bg-cinabrio-50 px-4 py-3 text-sm font-medium text-cinabrio"
        >
          {{ errorAsignar }}
        </p>
        <fieldset>
          <legend class="mb-2 text-sm font-medium">PVS Asesor</legend>
          <p v-if="!asesoresDeZona.length" class="text-sm text-texto-suave">
            No hay asesores activos en esta zona. Créalos en Usuarios.
          </p>
          <ul class="divide-y divide-borde rounded-[var(--radius-campo)] border border-borde">
            <li v-for="a in asesoresDeZona" :key="a.id_usuario">
              <label
                class="flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-fondo"
                :class="{ 'bg-jade-50/60': asesorElegido === a.id_usuario }"
              >
                <input
                  v-model="asesorElegido"
                  type="radio"
                  name="asesor"
                  :value="a.id_usuario"
                  class="size-4 accent-[var(--color-jade-700)]"
                />
                <span class="flex-1">
                  <span class="font-medium">{{ a.nombre }}</span>
                  <span v-if="a.clave_pvs" class="ml-2 font-mono text-[13px] text-texto-suave">{{
                    a.clave_pvs
                  }}</span>
                </span>
                <span class="tabular text-sm text-texto-suave"
                  >{{ a.asignaciones_vigentes_count }} educandos</span
                >
              </label>
            </li>
          </ul>
        </fieldset>
      </form>
      <template #pie>
        <BotonAccion variante="fantasma" @click="panelAsignar = false">Cancelar</BotonAccion>
        <BotonAccion
          tipo="submit"
          form="form-asignar"
          :cargando="asignando"
          :disabled="zonasSeleccion.size > 1"
        >
          Asignar asesor
        </BotonAccion>
      </template>
    </PanelLateral>

    <!-- Panel: programar examen -->
    <PanelLateral
      :abierto="panelExamen"
      titulo="Programar examen final"
      :descripcion="
        educandoExamen ? `${educandoExamen.nombre_completo} · ${educandoExamen.clave_externa}` : ''
      "
      @cerrar="panelExamen = false"
    >
      <form id="form-examen" class="space-y-5" novalidate @submit.prevent="programar">
        <p
          v-if="errorExamen"
          role="alert"
          class="rounded-[var(--radius-campo)] bg-cinabrio-50 px-4 py-3 text-sm font-medium text-cinabrio"
        >
          {{ errorExamen }}
        </p>
        <CampoFormulario
          v-slot="{ id, invalido, describe }"
          etiqueta="Módulo"
          :error="erroresExamen.modulo_id"
        >
          <select
            :id
            v-model="formExamen.modulo_id"
            class="campo"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          >
            <option value="" disabled>Elige el módulo</option>
            <option v-for="m in modulosDelNivel" :key="m.id" :value="m.id">
              {{ m.clave }} · {{ m.nombre }}
            </option>
          </select>
        </CampoFormulario>
        <CampoFormulario
          v-slot="{ id, invalido, describe }"
          etiqueta="PVS Aplicador"
          :error="erroresExamen.aplicador_id"
          :ayuda="
            educandoExamen?.asesor
              ? `No aparece ${educandoExamen.asesor.nombre}: es su asesor y no puede aplicarle el examen.`
              : undefined
          "
        >
          <select
            :id
            v-model="formExamen.aplicador_id"
            class="campo"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          >
            <option value="" disabled>
              {{
                aplicadores.length ? 'Elige al aplicador' : 'No hay aplicadores activos en la zona'
              }}
            </option>
            <option v-for="a in aplicadores" :key="a.id_usuario" :value="a.id_usuario">
              {{ a.nombre }}
            </option>
          </select>
        </CampoFormulario>
        <CampoFormulario
          v-slot="{ id, invalido, describe }"
          etiqueta="Fecha"
          :error="erroresExamen.fecha_programada"
        >
          <input
            :id
            v-model="formExamen.fecha_programada"
            type="date"
            :min="hoy"
            class="campo tabular"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          />
        </CampoFormulario>
      </form>
      <template #pie>
        <BotonAccion variante="fantasma" @click="panelExamen = false">Cancelar</BotonAccion>
        <BotonAccion tipo="submit" form="form-examen" :cargando="programando"
          >Programar examen</BotonAccion
        >
      </template>
    </PanelLateral>

    <DialogoConfirmacion
      :abierto="!!porCancelar"
      titulo="¿Cancelar este examen?"
      accion="Cancelar examen"
      peligro
      :cargando="cancelando"
      @cancelar="porCancelar = null"
      @confirmar="cancelar"
    >
      {{ porCancelar?.educando.nombre_completo }} ya no aparecerá en la app de
      {{ porCancelar?.aplicador.nombre }}. Si hace falta, prográmalo de nuevo.
    </DialogoConfirmacion>
  </div>
</template>

<style scoped>
.barra-enter-active,
.barra-leave-active {
  transition:
    transform 260ms var(--ease-salida),
    opacity 260ms var(--ease-salida);
}
.barra-enter-from,
.barra-leave-to {
  transform: translateY(1rem);
  opacity: 0;
}
</style>
