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
  /** Solo en la lista de usuarios: tiene la app abierta en un teléfono */
  sesion_app?: boolean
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

// Rúbricas (etapa 3)
export type EstadoVersion = 'borrador' | 'publicada' | 'archivada'

export type ConfigResultado =
  | { tipo: 'todos_cumplen'; nivel_cumple: string; si: string; no: string }
  | { tipo: 'suma'; umbrales: { min: number; etiqueta: string }[] }

export interface VersionResumen {
  id: number
  version: number
  estado: EstadoVersion
  criterios_count: number
  publicada_en: string | null
  publicada_por: string | null
  actualizada_en: string | null
}

export interface RubricaResumen {
  id: number
  codigo: string
  nombre: string
  aplica_a: 'FORMATIVA' | 'EXAMEN_FINAL'
  activo: boolean
  versiones: VersionResumen[]
}

export interface NivelRubrica {
  id?: number
  etiqueta: string
  puntos: number
}

export interface CriterioRubrica {
  id?: number
  texto: string
  ayuda: string | null
  obligatorio: boolean
  niveles: NivelRubrica[]
}

export interface VersionDetalle extends VersionResumen {
  rubrica: Pick<RubricaResumen, 'id' | 'codigo' | 'nombre' | 'aplica_a'>
  config_resultado: ConfigResultado
  registros_count: number
  criterios: CriterioRubrica[]
}

// Verificaciones y revisión (etapas 4 y 5)
export type TipoVerificacion = 'FORMATIVA_1' | 'FORMATIVA_2' | 'EXAMEN_FINAL'
export type EstadoVerificacion =
  'borrador' | 'registrada' | 'observada' | 'en_correccion' | 'aceptada' | 'anulada'

export interface VerificacionFila {
  id: string
  folio: string
  tipo: TipoVerificacion
  estado: EstadoVerificacion
  resultado: string | null
  capturada_en: string
  educando: { id: number; clave_externa: string; nombre_completo: string }
  modulo: { id: number; clave: string; nombre: string }
  coordinacion: Coordinacion
  registrado_por: PersonaBreve
  evidencias_count: number
  imagen_repetida: boolean
}

export interface PaginaRevision extends Pagina<VerificacionFila> {
  totales: Partial<Record<EstadoVerificacion, number>>
}

export interface EvidenciaDetalle {
  id: string
  tipo: 'foto_formativa' | 'captura_examen' | 'otro'
  origen: 'camara' | 'galeria' | 'escaner'
  pagina: number
  mime: string | null
  ancho: number | null
  alto: number | null
  bytes: number | null
  tomada_en: string | null
  subida_completa: boolean
  url: string | null
  /** id y folio en null: el otro registro es de otra Coordinación de Zona */
  repetida_en: { id: string | null; folio: string | null }[]
}

export interface EventoVerificacion {
  id: number
  accion: string
  estado_anterior: EstadoVerificacion | null
  estado_nuevo: EstadoVerificacion | null
  cambios: Record<string, unknown> | null
  revision: number
  usuario: string | null
  fecha: string | null
}

export interface VerificacionDetalle {
  id: string
  folio: string
  tipo: TipoVerificacion
  estado: EstadoVerificacion
  revision: number
  puntaje: number | null
  resultado: string | null
  observaciones: string | null
  capturada_en: string
  recibida_en: string | null
  registrada_en: string | null
  aceptada_en: string | null
  ubicacion: { latitud: number; longitud: number } | null
  educando: { id: number; clave_externa: string; nombre_completo: string; curp: string | null }
  modulo: { id: number; clave: string; nombre: string }
  coordinacion: Coordinacion
  localidad: { id: number; municipio: string; nombre: string } | null
  asesor: PersonaBreve | null
  aplicador: PersonaBreve | null
  registrado_por: PersonaBreve
  examen: { id: number; fecha_programada: string; estado: EstadoExamen } | null
  rubrica: {
    version_id: number
    codigo: string
    nombre: string
    version: number
    criterios: {
      id: number
      orden: number
      texto: string
      obligatorio: boolean
      niveles: { id: number; etiqueta: string; puntos: number }[]
      respuesta: {
        nivel_id: number
        etiqueta: string | null
        puntos: number
        comentario: string | null
      } | null
    }[]
  }
  incidencias: { id: number; clave: string; descripcion: string; detalle: string | null }[]
  evidencias: EvidenciaDetalle[]
  historial: EventoVerificacion[]
  observaciones_revision: {
    id: number
    texto: string
    estado: 'abierta' | 'atendida'
    autor: string | null
    creada_en: string | null
    atendida_en: string | null
  }[]
}
