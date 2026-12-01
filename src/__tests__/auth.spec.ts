import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { AxiosError, AxiosHeaders } from 'axios'
import { useAuthStore } from '@/stores/auth'
import { mensajeDeError } from '@/api/http'
import type { Cuenta } from '@/types/api'

const cuenta = (rol: Cuenta['rol'], permisos: string[] = []): Cuenta => ({
  id_cuenta: 1,
  username: 'prueba',
  estado: 'activo',
  rol,
  permisos,
  es_super_admin: false,
  usuario: {
    id_usuario: 1,
    nombre: 'Persona Prueba',
    puesto: null,
    email: null,
    clave_pvs: null,
    coordinacion: null,
  },
  ultimo_acceso_en: null,
})

vi.mock('@/api/auth', () => ({
  iniciarSesion: vi.fn<() => Promise<Cuenta>>(async () =>
    cuenta('coordinador_zona', ['revisar_verificaciones']),
  ),
  cerrarSesion: vi.fn<() => Promise<void>>(async () => {}),
  obtenerCuenta: vi.fn<() => Promise<Cuenta>>(async () => {
    throw new Error('sin sesión')
  }),
}))

describe('store de sesión', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('sin sesión no tiene permisos', async () => {
    const auth = useAuthStore()
    await auth.verificarSesion()
    expect(auth.verificada).toBe(true)
    expect(auth.autenticada).toBe(false)
    expect(auth.puede()).toBe(false)
  })

  it('aplica los permisos del rol al entrar', async () => {
    const auth = useAuthStore()
    await auth.entrar('coord', 'secreta')
    expect(auth.puede('revisar_verificaciones')).toBe(true)
    expect(auth.puede('gestionar_rubricas')).toBe(false)
    expect(auth.puede('gestionar_rubricas', 'revisar_verificaciones')).toBe(true)
  })

  it('el admin puede todo', () => {
    const auth = useAuthStore()
    auth.cuenta = cuenta('admin')
    expect(auth.puede('cualquier_permiso')).toBe(true)
  })

  it('al desactivar la cuenta se limpia la sesión y queda el aviso', () => {
    const auth = useAuthStore()
    auth.cuenta = cuenta('coordinador_zona')
    auth.sesionTerminada('cuenta_inactiva')
    expect(auth.autenticada).toBe(false)
    expect(auth.avisoSalida).toContain('desactivada')
  })
  it('sin sesión previa no muestra aviso de sesión terminada', () => {
    const auth = useAuthStore()
    auth.sesionTerminada('sesion_expirada')
    expect(auth.avisoSalida).toBeNull()
  })
  it('un error 500 nunca muestra el detalle técnico', () => {
    const e = new AxiosError('fallo', 'ERR', undefined, undefined, {
      status: 500,
      statusText: '',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { message: 'SQLSTATE[08006] connection refused' },
    })
    expect(mensajeDeError(e)).toBe(
      'El servidor tuvo un problema. Intenta de nuevo en unos minutos.',
    )
  })
})
