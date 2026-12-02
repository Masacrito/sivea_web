<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef } from 'vue'
import { PhDeviceMobile, PhPencilSimple, PhPlus } from '@phosphor-icons/vue'
import { mensajeDeError } from '@/api/http'
import { obtenerCatalogos, usuarios } from '@/api/panel'
import { useListado } from '@/composables/useListado'
import { useAvisos } from '@/composables/useAvisos'
import { useAuthStore } from '@/stores/auth'
import { NOMBRE_ROL, type Catalogos, type Cuenta, type Rol } from '@/types/api'
import BotonAccion from '@/components/ui/BotonAccion.vue'
import CampoFormulario from '@/components/ui/CampoFormulario.vue'
import CampoBusqueda from '@/components/ui/CampoBusqueda.vue'
import DialogoConfirmacion from '@/components/ui/DialogoConfirmacion.vue'
import InsigniaEstado from '@/components/ui/InsigniaEstado.vue'
import PaginacionTabla from '@/components/ui/PaginacionTabla.vue'
import PanelLateral from '@/components/ui/PanelLateral.vue'
import TablaDatos from '@/components/ui/TablaDatos.vue'

const auth = useAuthStore()
const { avisar } = useAvisos()
const listas = shallowRef<Catalogos | null>(null)
onMounted(async () => {
  listas.value = await obtenerCatalogos().catch(() => null)
})

const { filtros, pagina, datos, cargando, error, recargar } = useListado(usuarios.listar, {
  buscar: '',
  rol: '' as Rol | '',
  coordinacion_id: '' as number | '',
  estado: '' as '' | 'activo' | 'inactivo',
})

const TONO_ROL: Record<Rol, 'jade' | 'magenta' | 'ambar' | 'neutro'> = {
  admin: 'magenta',
  coordinador_zona: 'ambar',
  pvs_asesor: 'jade',
  pvs_aplicador: 'jade',
}

const fecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' })
const ultimoAcceso = (c: Cuenta) =>
  c.ultimo_acceso_en ? fecha.format(new Date(c.ultimo_acceso_en)) : 'Nunca'

// Qué puede hacer quien está viendo, sobre cada cuenta (mismas reglas que el servidor)
const esYo = (c: Cuenta) => c.id_cuenta === auth.cuenta?.id_cuenta
const protegida = (c: Cuenta) => esYo(c) || (c.rol === 'admin' && !auth.cuenta?.es_super_admin)
const rolesAsignables = computed(
  () =>
    listas.value?.roles.filter((r) => r.nombre !== 'admin' || auth.cuenta?.es_super_admin) ?? [],
)

// Alta y edición
const panelAbierto = ref(false)
const editando = ref<Cuenta | null>(null)
const form = reactive({
  nombre: '',
  username: '',
  password: '',
  id_rol: '' as number | '',
  coordinacion_id: '' as number | '',
  clave_pvs: '',
  telefono: '',
  email: '',
  puesto: '',
})
const errores = ref<Record<string, string>>({})
const errorGeneral = ref<string | null>(null)
const guardando = ref(false)

const rolElegido = computed(
  () => listas.value?.roles.find((r) => r.id_rol === form.id_rol)?.nombre ?? editando.value?.rol,
)
const pideCoordinacion = computed(() => rolElegido.value && rolElegido.value !== 'admin')
const esPvs = computed(
  () => rolElegido.value === 'pvs_asesor' || rolElegido.value === 'pvs_aplicador',
)

function abrir(c: Cuenta | null) {
  editando.value = c
  errores.value = {}
  errorGeneral.value = null
  Object.assign(form, {
    nombre: c?.usuario.nombre ?? '',
    username: c?.username ?? '',
    password: '',
    id_rol: listas.value?.roles.find((r) => r.nombre === c?.rol)?.id_rol ?? '',
    coordinacion_id: c?.usuario.coordinacion?.id ?? '',
    clave_pvs: c?.usuario.clave_pvs ?? '',
    telefono: c?.usuario.telefono ?? '',
    email: c?.usuario.email ?? '',
    puesto: c?.usuario.puesto ?? '',
  })
  panelAbierto.value = true
}

function leerErrores(e: unknown) {
  const r = (e as { response?: { data?: { errors?: Record<string, string[]> } } }).response?.data
  if (r?.errors) {
    errores.value = Object.fromEntries(Object.entries(r.errors).map(([k, v]) => [k, v[0] ?? '']))
  } else errorGeneral.value = mensajeDeError(e)
}

async function guardar() {
  guardando.value = true
  errores.value = {}
  errorGeneral.value = null
  const nulo = (v: string | number) => (v === '' ? null : v)
  const persona = {
    nombre: form.nombre,
    coordinacion_id: pideCoordinacion.value ? nulo(form.coordinacion_id) : null,
    clave_pvs: esPvs.value ? nulo(form.clave_pvs) : null,
    telefono: nulo(form.telefono),
    email: nulo(form.email),
    puesto: nulo(form.puesto),
  }
  try {
    if (editando.value) {
      const cuenta = editando.value
      await usuarios.actualizar(cuenta.id_cuenta, {
        ...persona,
        ...(form.password ? { password: form.password } : {}),
      })
      const idRolActual = listas.value?.roles.find((r) => r.nombre === cuenta.rol)?.id_rol
      if (form.id_rol && form.id_rol !== idRolActual && auth.puede('cambiar_roles')) {
        await usuarios.cambiarRol(cuenta.id_cuenta, form.id_rol)
      }
      avisar(
        form.password
          ? 'Se guardaron los cambios. La app en su teléfono le pedirá entrar de nuevo.'
          : 'Se guardaron los cambios.',
      )
    } else {
      await usuarios.crear({
        ...persona,
        username: form.username,
        password: form.password,
        id_rol: form.id_rol,
      })
      avisar(`Se creó la cuenta ${form.username}.`)
    }
    panelAbierto.value = false
    recargar()
  } catch (e) {
    leerErrores(e)
  } finally {
    guardando.value = false
  }
}

// Liberar el teléfono (lo perdió o lo cambió): solo una sesión de app por persona
const porLiberar = ref<Cuenta | null>(null)
const liberando = ref(false)
async function confirmarLiberar() {
  const c = porLiberar.value
  if (!c) return
  liberando.value = true
  try {
    await usuarios.liberarTelefono(c.id_cuenta)
    avisar(`${c.usuario.nombre} ya puede entrar a la app desde otro teléfono.`)
    recargar()
  } catch (e) {
    avisar(mensajeDeError(e), 'error')
  } finally {
    liberando.value = false
    porLiberar.value = null
  }
}

// Activar / desactivar
const porCambiar = ref<Cuenta | null>(null)
const cambiandoEstado = ref(false)
async function confirmarEstado() {
  const c = porCambiar.value
  if (!c) return
  cambiandoEstado.value = true
  try {
    const nuevo = c.estado === 'activo' ? 'inactivo' : 'activo'
    await usuarios.cambiarEstado(c.id_cuenta, nuevo)
    avisar(
      nuevo === 'activo' ? `${c.username} puede volver a entrar.` : `Se desactivó ${c.username}.`,
    )
    recargar()
  } catch (e) {
    avisar(mensajeDeError(e), 'error')
  } finally {
    cambiandoEstado.value = false
    porCambiar.value = null
  }
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-end gap-3">
      <CampoBusqueda
        v-model="filtros.buscar"
        etiqueta="Buscar por nombre, usuario o clave PVS"
        marcador="Nombre, usuario o clave PVS"
      />
      <label class="w-full sm:w-auto min-w-[11rem]">
        <span class="sr-only">Rol</span>
        <select v-model="filtros.rol" class="campo">
          <option value="">Todos los roles</option>
          <option v-for="(nombre, rol) in NOMBRE_ROL" :key="rol" :value="rol">{{ nombre }}</option>
        </select>
      </label>
      <label class="w-full sm:w-auto min-w-[11rem]">
        <span class="sr-only">Coordinación de Zona</span>
        <select v-model="filtros.coordinacion_id" class="campo">
          <option value="">Todas las zonas</option>
          <option v-for="c in listas?.coordinaciones" :key="c.id" :value="c.id">
            {{ c.clave }} · {{ c.nombre }}
          </option>
        </select>
      </label>
      <label class="w-full sm:w-auto min-w-[9rem]">
        <span class="sr-only">Estado</span>
        <select v-model="filtros.estado" class="campo">
          <option value="">Cualquier estado</option>
          <option value="activo">Activas</option>
          <option value="inactivo">Desactivadas</option>
        </select>
      </label>
      <BotonAccion v-if="auth.puede('crear_usuarios')" class="ml-auto" @click="abrir(null)">
        <PhPlus :size="18" weight="bold" /> Crear cuenta
      </BotonAccion>
    </div>

    <TablaDatos
      class="mt-5"
      titulo="Cuentas"
      :cargando
      :error
      :vacia="!datos?.data.length"
      @reintentar="recargar"
    >
      <template #vacio>
        <p class="font-medium">Ninguna cuenta coincide.</p>
        <p class="mt-1 text-sm text-texto-suave">Quita algún filtro o revisa la búsqueda.</p>
      </template>
      <table>
        <thead>
          <tr>
            <th scope="col">Persona</th>
            <th scope="col">Rol</th>
            <th scope="col">Coordinación</th>
            <th scope="col">Último acceso</th>
            <th scope="col">Estado</th>
            <th scope="col"><span class="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in datos?.data" :key="c.id_cuenta">
            <td>
              <p class="font-medium">
                {{ c.usuario.nombre }}
                <span v-if="esYo(c)" class="text-sm font-normal text-texto-suave">(tú)</span>
              </p>
              <p class="font-mono text-[13px] text-texto-suave">
                {{ c.username
                }}<template v-if="c.usuario.clave_pvs"> · {{ c.usuario.clave_pvs }}</template>
              </p>
              <p
                v-if="c.rol === 'pvs_asesor' || c.rol === 'pvs_aplicador'"
                class="font-mono text-[12px] text-texto-suave"
              >
                Folio {{ c.usuario.iniciales }}-{{ c.usuario.id_usuario }}-…
              </p>
              <p
                v-if="c.sesion_app"
                class="mt-0.5 flex items-center gap-1 text-[13px] text-jade-800"
              >
                <PhDeviceMobile :size="14" weight="bold" aria-hidden="true" /> App abierta en un
                teléfono
              </p>
            </td>
            <td>
              <InsigniaEstado :tono="TONO_ROL[c.rol]">{{ NOMBRE_ROL[c.rol] }}</InsigniaEstado>
            </td>
            <td class="text-sm">{{ c.usuario.coordinacion?.nombre ?? '—' }}</td>
            <td class="tabular text-sm text-texto-suave">{{ ultimoAcceso(c) }}</td>
            <td>
              <InsigniaEstado :tono="c.estado === 'activo' ? 'jade' : 'cinabrio'">
                {{ c.estado === 'activo' ? 'Activa' : 'Desactivada' }}
              </InsigniaEstado>
            </td>
            <td>
              <div v-if="!protegida(c)" class="flex justify-end gap-1">
                <BotonAccion
                  v-if="auth.puede('editar_usuarios')"
                  variante="fantasma"
                  chico
                  @click="abrir(c)"
                >
                  <PhPencilSimple :size="16" weight="bold" />
                  Editar<span class="sr-only"> {{ c.usuario.nombre }}</span>
                </BotonAccion>
                <BotonAccion
                  v-if="c.sesion_app && auth.puede('activar_cuentas')"
                  variante="fantasma"
                  chico
                  @click="porLiberar = c"
                >
                  Liberar teléfono<span class="sr-only"> de {{ c.usuario.nombre }}</span>
                </BotonAccion>
                <BotonAccion
                  v-if="
                    auth.puede('activar_cuentas') && !(c.es_super_admin && c.estado === 'activo')
                  "
                  variante="fantasma"
                  chico
                  @click="porCambiar = c"
                >
                  {{ c.estado === 'activo' ? 'Desactivar' : 'Activar'
                  }}<span class="sr-only"> {{ c.usuario.nombre }}</span>
                </BotonAccion>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </TablaDatos>
    <PaginacionTabla v-model="pagina" :datos etiqueta="cuentas" />

    <PanelLateral
      :abierto="panelAbierto"
      :titulo="editando ? `Editar a ${editando.usuario.nombre}` : 'Crear cuenta'"
      :descripcion="
        editando
          ? `Usuario ${editando.username}`
          : 'La persona entra con este usuario al panel o a la app.'
      "
      @cerrar="panelAbierto = false"
    >
      <form id="form-usuario" class="space-y-5" novalidate @submit.prevent="guardar">
        <p
          v-if="errorGeneral"
          role="alert"
          class="rounded-[var(--radius-campo)] bg-cinabrio-50 px-4 py-3 text-sm font-medium text-cinabrio"
        >
          {{ errorGeneral }}
        </p>

        <CampoFormulario
          v-slot="{ id, invalido, describe }"
          etiqueta="Nombre completo"
          :error="errores.nombre"
        >
          <input
            :id
            v-model.trim="form.nombre"
            class="campo"
            autocomplete="off"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          />
        </CampoFormulario>

        <CampoFormulario
          v-if="!editando || auth.puede('cambiar_roles')"
          v-slot="{ id, invalido, describe }"
          etiqueta="Rol"
          :error="errores.id_rol"
          :ayuda="
            editando
              ? 'Un asesor con educandos o un aplicador con exámenes pendientes no cambia de rol hasta reasignarlos.'
              : undefined
          "
        >
          <select
            :id
            v-model="form.id_rol"
            class="campo"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          >
            <option value="" disabled>Elige un rol</option>
            <option v-for="r in rolesAsignables" :key="r.id_rol" :value="r.id_rol">
              {{ NOMBRE_ROL[r.nombre] }}
            </option>
          </select>
        </CampoFormulario>

        <CampoFormulario
          v-if="pideCoordinacion"
          v-slot="{ id, invalido, describe }"
          etiqueta="Coordinación de Zona"
          :error="errores.coordinacion_id"
        >
          <select
            :id
            v-model="form.coordinacion_id"
            class="campo"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          >
            <option value="" disabled>Elige una coordinación</option>
            <option v-for="c in listas?.coordinaciones" :key="c.id" :value="c.id">
              {{ c.clave }} · {{ c.nombre }}
            </option>
          </select>
        </CampoFormulario>

        <div class="grid gap-5 sm:grid-cols-2">
          <CampoFormulario
            v-if="!editando"
            v-slot="{ id, invalido, describe }"
            etiqueta="Usuario"
            :error="errores.username"
            ayuda="Letras, números, punto y guion."
          >
            <input
              :id
              v-model.trim="form.username"
              class="campo font-mono"
              autocomplete="off"
              autocapitalize="none"
              spellcheck="false"
              :aria-invalid="invalido"
              :aria-describedby="describe"
            />
          </CampoFormulario>
          <CampoFormulario
            v-if="esPvs"
            v-slot="{ id, invalido, describe }"
            etiqueta="Clave PVS"
            :error="errores.clave_pvs"
            opcional
          >
            <input
              :id
              v-model.trim="form.clave_pvs"
              class="campo font-mono"
              :aria-invalid="invalido"
              :aria-describedby="describe"
            />
          </CampoFormulario>
        </div>

        <CampoFormulario
          v-slot="{ id, invalido, describe }"
          :etiqueta="editando ? 'Nueva contraseña' : 'Contraseña'"
          :error="errores.password"
          :opcional="!!editando"
          :ayuda="
            editando
              ? 'Déjala vacía para no cambiarla. Si la cambias, se cierra su sesión en la app.'
              : 'Mínimo 8 caracteres. Compártela en persona.'
          "
        >
          <input
            :id
            v-model="form.password"
            type="password"
            class="campo"
            autocomplete="new-password"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          />
        </CampoFormulario>

        <div class="grid gap-5 sm:grid-cols-2">
          <CampoFormulario
            v-slot="{ id, invalido, describe }"
            etiqueta="Teléfono"
            :error="errores.telefono"
            opcional
          >
            <input
              :id
              v-model.trim="form.telefono"
              type="tel"
              inputmode="tel"
              class="campo tabular"
              :aria-invalid="invalido"
              :aria-describedby="describe"
            />
          </CampoFormulario>
          <CampoFormulario
            v-slot="{ id, invalido, describe }"
            etiqueta="Correo"
            :error="errores.email"
            opcional
          >
            <input
              :id
              v-model.trim="form.email"
              type="email"
              class="campo"
              :aria-invalid="invalido"
              :aria-describedby="describe"
            />
          </CampoFormulario>
        </div>

        <CampoFormulario
          v-slot="{ id, invalido, describe }"
          etiqueta="Puesto"
          :error="errores.puesto"
          opcional
        >
          <input
            :id
            v-model.trim="form.puesto"
            class="campo"
            :aria-invalid="invalido"
            :aria-describedby="describe"
          />
        </CampoFormulario>
      </form>
      <template #pie>
        <BotonAccion variante="fantasma" @click="panelAbierto = false">Cancelar</BotonAccion>
        <BotonAccion tipo="submit" form="form-usuario" :cargando="guardando">
          {{ editando ? 'Guardar cambios' : 'Crear cuenta' }}
        </BotonAccion>
      </template>
    </PanelLateral>

    <DialogoConfirmacion
      :abierto="!!porCambiar"
      :titulo="
        porCambiar?.estado === 'activo'
          ? `¿Desactivar a ${porCambiar?.usuario.nombre}?`
          : `¿Activar a ${porCambiar?.usuario.nombre}?`
      "
      :accion="porCambiar?.estado === 'activo' ? 'Desactivar cuenta' : 'Activar cuenta'"
      :peligro="porCambiar?.estado === 'activo'"
      :cargando="cambiandoEstado"
      @cancelar="porCambiar = null"
      @confirmar="confirmarEstado"
    >
      <template v-if="porCambiar?.estado === 'activo'">
        Ya no podrá entrar al panel ni a la app, y su sesión en el teléfono se cierra. Sus registros
        se conservan.
      </template>
      <template v-else>Podrá volver a entrar con su usuario y contraseña.</template>
    </DialogoConfirmacion>

    <DialogoConfirmacion
      :abierto="!!porLiberar"
      :titulo="`¿Liberar el teléfono de ${porLiberar?.usuario.nombre}?`"
      accion="Liberar teléfono"
      peligro
      :cargando="liberando"
      @cancelar="porLiberar = null"
      @confirmar="confirmarLiberar"
    >
      Se cierra su sesión en el teléfono actual para que entre desde otro. Úsalo si lo perdió o lo
      cambió: los registros que tenga sin enviar en ese teléfono ya no se podrán mandar.
    </DialogoConfirmacion>
  </div>
</template>
