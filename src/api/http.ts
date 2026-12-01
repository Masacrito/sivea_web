import axios, { AxiosError } from 'axios'
import type { ErrorApi } from '@/types/api'

/**
 * Cliente de la API. El panel usa la sesión por cookie de Sanctum:
 * withCredentials manda la cookie y withXSRFToken copia XSRF-TOKEN al encabezado X-XSRF-TOKEN.
 */
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
})

/** Pide la cookie CSRF de Sanctum (va fuera de /api/v1). */
export function prepararCsrf() {
  return axios.get('/sanctum/csrf-cookie', { withCredentials: true })
}

type AlSalir = (motivo: 'sesion_expirada' | 'cuenta_inactiva') => void
let alSalir: AlSalir = () => {}

/** El store de sesión registra aquí qué hacer cuando la API dice que ya no hay sesión. */
export function registrarSalida(fn: AlSalir) {
  alSalir = fn
}

http.interceptors.response.use(undefined, async (error: AxiosError<ErrorApi>) => {
  const estado = error.response?.status
  const config = error.config as (typeof error.config & { _reintento?: boolean }) | undefined

  // 419: el token CSRF caducó → se renueva y se reintenta una vez
  if (estado === 419 && config && !config._reintento) {
    config._reintento = true
    await prepararCsrf()
    return http(config)
  }

  if (estado === 401 && !config?.url?.includes('/auth/login')) {
    alSalir('sesion_expirada')
  }

  if (estado === 403 && error.response?.data?.codigo === 'cuenta_inactiva') {
    alSalir('cuenta_inactiva')
  }

  return Promise.reject(error)
})

/** Mensaje legible de cualquier error de la API, para mostrarlo tal cual. */
export function mensajeDeError(
  error: unknown,
  porDefecto = 'No se pudo completar la acción. Intenta de nuevo.',
) {
  if (axios.isAxiosError<ErrorApi>(error)) {
    if (!error.response)
      return 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.'
    if (error.response.status === 429)
      return 'Demasiados intentos. Espera un minuto e intenta de nuevo.'
    // Nunca se muestra el detalle técnico de un error del servidor
    if (error.response.status >= 500)
      return 'El servidor tuvo un problema. Intenta de nuevo en unos minutos.'
    const datos = error.response.data
    const primero = datos?.errors ? Object.values(datos.errors)[0]?.[0] : undefined
    return primero ?? datos?.message ?? porDefecto
  }
  return porDefecto
}
