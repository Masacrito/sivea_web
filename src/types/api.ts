export type Rol = 'admin' | 'coordinador_zona' | 'pvs_asesor' | 'pvs_aplicador'

export interface Coordinacion {
  id: number
  clave: string
  nombre: string
}

export interface Cuenta {
  id_cuenta: number
  username: string
  estado: 'activo' | 'inactivo'
  rol: Rol
  permisos: string[]
  es_super_admin: boolean
  usuario: {
    id_usuario: number
    nombre: string
    puesto: string | null
    email: string | null
    clave_pvs: string | null
    iniciales?: string
    telefono?: string | null
    coordinacion: Coordinacion | null
  }
  ultimo_acceso_en: string | null
}

/** Error que regresa la API: validación (422) o regla de negocio con código */
export interface ErrorApi {
  message: string
  codigo?: string
  errors?: Record<string, string[]>
}

export const NOMBRE_ROL: Record<Rol, string> = {
  admin: 'Administración estatal',
  coordinador_zona: 'Coordinación de Zona',
  pvs_asesor: 'PVS Asesor',
  pvs_aplicador: 'PVS Aplicador',
}

/** Respuesta paginada de Laravel */
export interface Pagina<T> {
  data: T[]
  current_page: number
  last_page: number
  per_page: number
  total: number
  from: number | null
  to: number | null
}

export interface Nivel {
  id: number
  clave: string
  nombre: string
}

export interface ModuloCatalogo {
  id: number
  nivel_id: number
  clave: string
  nombre: string
  eje?: string | null
  activo?: boolean
  nivel?: Nivel
}

export interface RolCatalogo {
  id_rol: number
  nombre: Rol
  descripcion: string | null
}

export interface Catalogos {
  coordinaciones: Coordinacion[]
  niveles: Nivel[]
  modulos: ModuloCatalogo[]
  incidencias: { id: number; clave: string; descripcion: string; aplica_a: string }[]
  roles: RolCatalogo[]
  localidades: { id: number; coordinacion_id: number; municipio: string; nombre: string }[]
}

export interface PersonaBreve {
  id_usuario: number
  nombre: string
  clave_pvs: string | null
}

export interface Educando {
  id: number
  clave_externa: string
  nombre_completo: string
  curp: string | null
  activo: boolean
  coordinacion: Coordinacion
  localidad: { id: number; nombre: string; municipio: string } | null
  nivel: Nivel | null
  asesor: PersonaBreve | null
  asesor_desde: string | null
}

export interface Pvs extends PersonaBreve {
  coordinacion_id: number
  asignaciones_vigentes_count: number
}

export type EstadoExamen = 'programado' | 'aplicado' | 'no_presentado' | 'cancelado'

export interface AplicacionExamen {
  id: number
  educando: { id: number; clave_externa: string; nombre_completo: string }
  modulo: { id: number; clave: string; nombre: string }
  aplicador: PersonaBreve
  asesor: { id_usuario: number; nombre: string } | null
  fecha_programada: string
  estado: EstadoExamen
}

export type TipoImportacion = 'educandos' | 'asignaciones' | 'aplicaciones_examen'

export interface Importacion {
  id: number
  tipo: TipoImportacion
  estado: 'pendiente' | 'procesando' | 'terminada' | 'fallida'
  filas_total: number
  filas_ok: number
  filas_error: number
  subida_por: string | null
  creada_en: string | null
  errores?: { fila: number; mensaje: string }[]
}
