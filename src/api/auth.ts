import { http, prepararCsrf } from './http'
import type { Cuenta } from '@/types/api'

export async function iniciarSesion(username: string, password: string): Promise<Cuenta> {
  await prepararCsrf()
  const { data } = await http.post<{ cuenta: Cuenta }>('/auth/login', { username, password })
  return data.cuenta
}

export async function cerrarSesion(): Promise<void> {
  await http.post('/auth/logout')
}

export async function obtenerCuenta(): Promise<Cuenta> {
  const { data } = await http.get<{ data: Cuenta }>('/me')
  return data.data
}
