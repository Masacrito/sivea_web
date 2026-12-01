<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { PhPencilSimple, PhPlus } from '@phosphor-icons/vue'
import { mensajeDeError } from '@/api/http'
import {
  catalogos,
  obtenerCatalogos,
  type NombreCatalogo,
  type RegistroCatalogo,
} from '@/api/panel'
import { useListado } from '@/composables/useListado'
import { useAvisos } from '@/composables/useAvisos'
import type { Catalogos } from '@/types/api'
import BotonAccion from '@/components/ui/BotonAccion.vue'
import CampoFormulario from '@/components/ui/CampoFormulario.vue'
import CampoBusqueda from '@/components/ui/CampoBusqueda.vue'
import InsigniaEstado from '@/components/ui/InsigniaEstado.vue'
import PaginacionTabla from '@/components/ui/PaginacionTabla.vue'
import PanelLateral from '@/components/ui/PanelLateral.vue'
import PestanasVista from '@/components/ui/PestanasVista.vue'
import TablaDatos from '@/components/ui/TablaDatos.vue'

interface CampoForm {
  nombre: string
  etiqueta: string
  tipo: 'texto' | 'coordinacion' | 'nivel' | 'aplica_a'
  opcional?: boolean
  ayuda?: string
  mono?: boolean
}

interface Config {
  singular: string
  plural: string
  campos: CampoForm[]
  columnas: { etiqueta: string; valor: (r: RegistroCatalogo) => string; mono?: boolean }[]
}

const texto = (campo: string) => (r: RegistroCatalogo) => String(r[campo] ?? '—')

const CONFIG: Record<NombreCatalogo, Config> = {
  coordinaciones: {
    singular: 'coordinación',
    plural: 'coordinaciones',
    campos: [
      { nombre: 'clave', etiqueta: 'Clave', tipo: 'texto', mono: true, ayuda: 'Ej. CZ01' },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
      { nombre: 'sede', etiqueta: 'Sede', tipo: 'texto', opcional: true },
    ],
    columnas: [
      { etiqueta: 'Clave', valor: texto('clave'), mono: true },
      { etiqueta: 'Nombre', valor: texto('nombre') },
      { etiqueta: 'Sede', valor: texto('sede') },
    ],
  },
  localidades: {
    singular: 'localidad',
    plural: 'localidades',
    campos: [
      { nombre: 'coordinacion_id', etiqueta: 'Coordinación de Zona', tipo: 'coordinacion' },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
      { nombre: 'municipio', etiqueta: 'Municipio', tipo: 'texto' },
      {
        nombre: 'clave_inegi',
        etiqueta: 'Clave INEGI',
        tipo: 'texto',
        opcional: true,
        mono: true,
        ayuda: '9 dígitos: estado, municipio y localidad.',
      },
    ],
    columnas: [
      { etiqueta: 'Localidad', valor: texto('nombre') },
      { etiqueta: 'Municipio', valor: texto('municipio') },
      { etiqueta: 'Clave INEGI', valor: texto('clave_inegi'), mono: true },
    ],
  },
  modulos: {
    singular: 'módulo',
    plural: 'módulos',
    campos: [
      { nombre: 'nivel_id', etiqueta: 'Nivel', tipo: 'nivel' },
      { nombre: 'clave', etiqueta: 'Clave', tipo: 'texto', mono: true },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
      { nombre: 'eje', etiqueta: 'Eje', tipo: 'texto', opcional: true },
    ],
    columnas: [
      { etiqueta: 'Clave', valor: texto('clave'), mono: true },
      { etiqueta: 'Nombre', valor: texto('nombre') },
      {
        etiqueta: 'Nivel',
        valor: (r) => (r.nivel as { nombre?: string } | undefined)?.nombre ?? '—',
      },
    ],
  },
  incidencias: {
    singular: 'incidencia',
    plural: 'incidencias',
    campos: [
      { nombre: 'clave', etiqueta: 'Clave', tipo: 'texto', mono: true },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto' },
      { nombre: 'aplica_a', etiqueta: 'Aplica a', tipo: 'aplica_a' },
    ],
    columnas: [
      { etiqueta: 'Clave', valor: texto('clave'), mono: true },
      { etiqueta: 'Descripción', valor: texto('descripcion') },
      {
        etiqueta: 'Aplica a',
        valor: (r) => (r.aplica_a === 'FORMATIVA' ? 'Evaluación formativa' : 'Examen final'),
      },
    ],
  },
}

const PESTANAS: { valor: NombreCatalogo; texto: string }[] = [
  { valor: 'coordinaciones', texto: 'Coordinaciones de Zona' },
  { valor: 'localidades', texto: 'Localidades' },
  { valor: 'modulos', texto: 'Módulos' },
  { valor: 'incidencias', texto: 'Incidencias' },
]

const activo = ref<NombreCatalogo>('coordinaciones')
const config = computed(() => CONFIG[activo.value])
const listas = shallowRef<Catalogos | null>(null)
const { avisar } = useAvisos()

const { filtros, pagina, datos, cargando, error, recargar } = useListado(
  (f) => catalogos.listar(activo.value, f),
  { buscar: '', activo: '' as '' | '1' | '0', coordinacion_id: '' as number | '' },
)
watch(activo, () => {
  filtros.coordinacion_id = ''
  if (pagina.value !== 1) pagina.value = 1
  else recargar()
})

onMounted(async () => {
  listas.value = await obtenerCatalogos().catch(() => null)
})

// Formulario
const panelAbierto = ref(false)
const editando = ref<RegistroCatalogo | null>(null)
const form = reactive<Record<string, string | number | boolean>>({})
const errores = ref<Record<string, string>>({})
const guardando = ref(false)
const errorGeneral = ref<string | null>(null)

function abrir(registro: RegistroCatalogo | null) {
  editando.value = registro
  errores.value = {}
  errorGeneral.value = null
  for (const k of Object.keys(form)) delete form[k]
  for (const c of config.value.campos) form[c.nombre] = (registro?.[c.nombre] as string) ?? ''
  if (activo.value === 'incidencias' && !registro) form.aplica_a = 'EXAMEN_FINAL'
  form.activo = registro?.activo ?? true
  panelAbierto.value = true
}

async function guardar() {
  guardando.value = true
  errores.value = {}
  errorGeneral.value = null
  const datosForm = Object.fromEntries(
    Object.entries(form).map(([k, v]) => [k, v === '' ? null : v]),
  )
  try {
    if (editando.value) {
      await catalogos.actualizar(activo.value, editando.value.id, datosForm)
      avisar(`Se guardaron los cambios de ${config.value.singular}.`)
    } else {
      await catalogos.crear(activo.value, datosForm)
      avisar(
        activo.value === 'modulos'
          ? 'Se agregó el módulo.'
          : `Se agregó la ${config.value.singular}.`,
      )
    }
    panelAbierto.value = false
    recargar()
    if (activo.value === 'coordinaciones' || activo.value === 'modulos')
      listas.value = await obtenerCatalogos().catch(() => listas.value)
  } catch (e) {
    const respuesta = (e as { response?: { data?: { errors?: Record<string, string[]> } } })
      .response?.data
    if (respuesta?.errors) {
      errores.value = Object.fromEntries(
        Object.entries(respuesta.errors).map(([k, v]) => [k, v[0] ?? '']),
      )
    } else errorGeneral.value = mensajeDeError(e)
  } finally {
    guardando.value = false
  }
}

const tituloPanel = computed(() =>
  editando.value ? `Editar ${config.value.singular}` : `Agregar ${config.value.singular}`,
)
</script>

<template>
  <div>
    <p class="max-w-[65ch] text-texto-suave">
      Las listas que usan el panel y la app. Nada se borra: lo que ya no se use se desactiva, porque
      los registros anteriores siguen apuntando ahí.
    </p>

    <PestanasVista v-model="activo" :opciones="PESTANAS" etiqueta="Catálogo" class="mt-6" />

    <div
      :id="`contenido-${activo}`"
      role="tabpanel"
      :aria-labelledby="`pestana-${activo}`"
      class="pt-6"
    >
      <div class="flex flex-wrap items-end gap-3">
        <CampoBusqueda
          v-model="filtros.buscar"
          :etiqueta="`Buscar ${config.plural}`"
          :marcador="`Buscar ${config.plural}`"
        />
        <label v-if="activo === 'localidades'" class="w-full sm:w-auto min-w-[12rem]">
          <span class="sr-only">Coordinación de Zona</span>
          <select v-model="filtros.coordinacion_id" class="campo">
            <option value="">Todas las coordinaciones</option>
            <option v-for="c in listas?.coordinaciones" :key="c.id" :value="c.id">
              {{ c.clave }} · {{ c.nombre }}
            </option>
          </select>
        </label>
        <label class="w-full sm:w-auto min-w-[9rem]">
          <span class="sr-only">Estado</span>
          <select v-model="filtros.activo" class="campo">
            <option value="">Activos e inactivos</option>
            <option value="1">Solo activos</option>
            <option value="0">Solo inactivos</option>
          </select>
        </label>
        <BotonAccion class="ml-auto" @click="abrir(null)">
          <PhPlus :size="18" weight="bold" /> Agregar {{ config.singular }}
        </BotonAccion>
      </div>

      <TablaDatos
        class="mt-5"
        :titulo="config.plural"
        :cargando
        :error
        :vacia="!datos?.data.length"
        @reintentar="recargar"
      >
        <template #vacio>
          <p class="font-medium">
            {{ filtros.buscar ? 'Nada coincide con la búsqueda.' : `Aún no hay ${config.plural}.` }}
          </p>
          <p class="mt-1 text-sm text-texto-suave">
            {{
              filtros.buscar
                ? 'Revisa lo que escribiste o quita los filtros.'
                : `Usa el botón “Agregar ${config.singular}” para empezar.`
            }}
          </p>
        </template>
        <table>
          <thead>
            <tr>
              <th v-for="c in config.columnas" :key="c.etiqueta" scope="col">{{ c.etiqueta }}</th>
              <th scope="col">Estado</th>
              <th scope="col"><span class="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in datos?.data" :key="r.id">
              <td
                v-for="(c, i) in config.columnas"
                :key="c.etiqueta"
                :class="[c.mono && 'font-mono text-sm', i === 0 && 'font-medium']"
              >
                {{ c.valor(r) }}
              </td>
              <td>
                <InsigniaEstado :tono="r.activo ? 'jade' : 'neutro'">{{
                  r.activo ? 'Activo' : 'Inactivo'
                }}</InsigniaEstado>
              </td>
              <td class="text-right">
                <BotonAccion variante="fantasma" chico @click="abrir(r)">
                  <PhPencilSimple :size="16" weight="bold" />
                  Editar<span class="sr-only"> {{ config.columnas[0]?.valor(r) }}</span>
                </BotonAccion>
              </td>
            </tr>
          </tbody>
        </table>
      </TablaDatos>
      <PaginacionTabla v-model="pagina" :datos :etiqueta="config.plural" />
    </div>

    <PanelLateral :abierto="panelAbierto" :titulo="tituloPanel" @cerrar="panelAbierto = false">
      <form id="form-catalogo" class="space-y-5" novalidate @submit.prevent="guardar">
        <p
          v-if="errorGeneral"
          role="alert"
          class="rounded-[var(--radius-campo)] bg-cinabrio-50 px-4 py-3 text-sm font-medium text-cinabrio"
        >
          {{ errorGeneral }}
        </p>
        <CampoFormulario
          v-for="c in config.campos"
          :key="c.nombre"
          v-slot="{ id, invalido, describe }"
          :etiqueta="c.etiqueta"
          :error="errores[c.nombre]"
          :ayuda="c.ayuda"
          :opcional="c.opcional"
        >
          <select
            v-if="c.tipo === 'coordinacion'"
            :id
            v-model="form[c.nombre]"
            class="campo"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          >
            <option value="" disabled>Elige una coordinación</option>
            <option v-for="o in listas?.coordinaciones" :key="o.id" :value="o.id">
              {{ o.clave }} · {{ o.nombre }}
            </option>
          </select>
          <select
            v-else-if="c.tipo === 'nivel'"
            :id
            v-model="form[c.nombre]"
            class="campo"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          >
            <option value="" disabled>Elige un nivel</option>
            <option v-for="o in listas?.niveles" :key="o.id" :value="o.id">{{ o.nombre }}</option>
          </select>
          <select
            v-else-if="c.tipo === 'aplica_a'"
            :id
            v-model="form[c.nombre]"
            class="campo"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          >
            <option value="EXAMEN_FINAL">Examen final</option>
            <option value="FORMATIVA">Evaluación formativa</option>
          </select>
          <input
            v-else
            :id
            v-model.trim="form[c.nombre]"
            type="text"
            class="campo"
            :class="{ 'font-mono': c.mono }"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          />
        </CampoFormulario>

        <label class="flex items-start gap-3 rounded-[var(--radius-campo)] border border-borde p-4">
          <input
            v-model="form.activo"
            type="checkbox"
            class="mt-1 size-4 accent-[var(--color-jade-700)]"
          />
          <span>
            <span class="font-medium">Activo</span>
            <span class="block text-sm text-texto-suave"
              >Si lo desactivas, deja de aparecer en las listas para nuevos registros.</span
            >
          </span>
        </label>
      </form>
      <template #pie>
        <BotonAccion variante="fantasma" @click="panelAbierto = false">Cancelar</BotonAccion>
        <BotonAccion tipo="submit" form="form-catalogo" :cargando="guardando">
          {{ editando ? 'Guardar cambios' : `Agregar ${config.singular}` }}
        </BotonAccion>
      </template>
    </PanelLateral>
  </div>
</template>
