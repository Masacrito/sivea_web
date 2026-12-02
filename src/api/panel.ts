import { http } from '@/api/http'
import type {
  AplicacionExamen,
  ConfigResultado,
  CriterioRubrica,
  PaginaRevision,
  RubricaResumen,
  VerificacionDetalle,
  VersionDetalle,
  Catalogos,
  Cuenta,
  Educando,
  Importacion,
  Pagina,
  Pvs,
  TipoImportacion,
} from '@/types/api'

export type Filtros = Record<string, string | number | boolean | null | undefined>

/** Quita filtros vacíos para no mandar ?buscar=&rol= */
function limpiar(filtros: Filtros) {
  return Object.fromEntries(
    Object.entries(filtros).filter(([, v]) => v !== '' && v !== null && v !== undefined),
  )
}

type RespuestaLista<T> = Pagina<T> | { data: T[]; meta: Omit<Pagina<T>, 'data'> }

/** Laravel pagina distinto con y sin API Resources ({data, meta} vs plano): se unifica aquí. */
async function listar<T>(url: string, filtros: Filtros): Promise<Pagina<T>> {
  const r = (await http.get<RespuestaLista<T>>(url, { params: limpiar(filtros) })).data
  return 'meta' in r ? { ...r.meta, data: r.data } : r
}

// Catálogos de solo lectura (listas de los formularios)
export async function obtenerCatalogos(coordinacionId?: number) {
  const params = coordinacionId ? { coordinacion_id: coordinacionId } : {}
  return (await http.get<Catalogos>('/catalogos', { params })).data
}

// Administración de catálogos
export type NombreCatalogo = 'coordinaciones' | 'localidades' | 'modulos' | 'incidencias'
export type RegistroCatalogo = Record<string, unknown> & { id: number; activo: boolean }

export const catalogos = {
  listar: (catalogo: NombreCatalogo, filtros: Filtros) =>
    listar<RegistroCatalogo>(`/admin/catalogos/${catalogo}`, filtros),
  crear: async (catalogo: NombreCatalogo, datos: Record<string, unknown>) =>
    (await http.post<{ data: RegistroCatalogo }>(`/admin/catalogos/${catalogo}`, datos)).data.data,
  actualizar: async (catalogo: NombreCatalogo, id: number, datos: Record<string, unknown>) =>
    (await http.patch<{ data: RegistroCatalogo }>(`/admin/catalogos/${catalogo}/${id}`, datos)).data
      .data,
}

// Usuarios
export const usuarios = {
  listar: (filtros: Filtros) => listar<Cuenta>('/admin/usuarios', filtros),
  crear: async (datos: Record<string, unknown>) =>
    (await http.post<{ data: Cuenta }>('/admin/usuarios', datos)).data.data,
  actualizar: async (id: number, datos: Record<string, unknown>) =>
    (await http.patch<{ data: Cuenta }>(`/admin/usuarios/${id}`, datos)).data.data,
  cambiarRol: async (id: number, idRol: number) =>
    (await http.patch<{ data: Cuenta }>(`/admin/usuarios/${id}/rol`, { id_rol: idRol })).data.data,
  cambiarEstado: async (id: number, estado: 'activo' | 'inactivo') =>
    (await http.patch<{ data: Cuenta }>(`/admin/usuarios/${id}/estado`, { estado })).data.data,
  liberarTelefono: async (id: number) =>
    (await http.patch<{ data: Cuenta }>(`/admin/usuarios/${id}/liberar-telefono`)).data.data,
}

// Educandos, asignaciones y exámenes
export const educandos = {
  listar: (filtros: Filtros) => listar<Educando>('/educandos', filtros),
  pvs: async (rol: 'pvs_asesor' | 'pvs_aplicador', coordinacionId?: number) =>
    (
      await http.get<{ data: Pvs[] }>('/pvs', {
        params: limpiar({ rol, coordinacion_id: coordinacionId }),
      })
    ).data.data,
  asignar: async (educandoIds: number[], asesorId: number) =>
    (
      await http.post<{ message: string; asignados: number }>('/asignaciones-asesor', {
        educando_ids: educandoIds,
        asesor_id: asesorId,
      })
    ).data,
  examenes: (filtros: Filtros) => listar<AplicacionExamen>('/aplicaciones-examen', filtros),
  programarExamen: async (datos: Record<string, unknown>) =>
    (await http.post('/aplicaciones-examen', datos)).data,
  cancelarExamen: async (id: number) =>
    (await http.post(`/aplicaciones-examen/${id}/cancelar`)).data,
}

// Importaciones
export const importaciones = {
  listar: (filtros: Filtros) => listar<Importacion>('/admin/importaciones', filtros),
  ver: async (id: number) =>
    (await http.get<{ data: Importacion }>(`/admin/importaciones/${id}`)).data.data,
  subir: async (tipo: TipoImportacion, archivo: File) => {
    const datos = new FormData()
    datos.append('tipo', tipo)
    datos.append('archivo', archivo)
    return (await http.post<{ data: Importacion }>('/admin/importaciones', datos)).data.data
  },
  urlPlantilla: (tipo: TipoImportacion) =>
    `${import.meta.env.VITE_API_URL || '/api/v1'}/admin/importaciones/plantilla/${tipo}`,
}

// Rúbricas (etapa 3)
export const rubricas = {
  listar: async () => (await http.get<{ data: RubricaResumen[] }>('/admin/rubricas')).data.data,
  version: async (id: number) =>
    (await http.get<{ data: VersionDetalle }>(`/admin/rubricas/versiones/${id}`)).data.data,
  nuevaVersion: async (rubricaId: number) =>
    (await http.post<{ data: VersionDetalle }>(`/admin/rubricas/${rubricaId}/versiones`)).data.data,
  guardar: async (
    id: number,
    datos: { config_resultado: ConfigResultado; criterios: CriterioRubrica[] },
  ) =>
    (await http.put<{ data: VersionDetalle }>(`/admin/rubricas/versiones/${id}`, datos)).data.data,
  publicar: async (id: number) =>
    (
      await http.post<{ data: VersionDetalle; message: string }>(
        `/admin/rubricas/versiones/${id}/publicar`,
      )
    ).data,
  descartar: async (id: number) => (await http.delete(`/admin/rubricas/versiones/${id}`)).data,
}

// Revisión (etapas 4 y 5)
export const revision = {
  listar: async (filtros: Filtros) =>
    (await http.get<PaginaRevision>('/revision/verificaciones', { params: limpiar(filtros) })).data,
  ver: async (id: string) =>
    (await http.get<{ data: VerificacionDetalle }>(`/revision/verificaciones/${id}`)).data.data,
}
