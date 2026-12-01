import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { destinoSeguro } from '@/router/destino'
import { useAuthStore } from '@/stores/auth'
import type { Cuenta } from '@/types/api'

const cuenta = (rol: Cuenta['rol'], permisos: string[]): Cuenta => ({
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

describe('destino después del login', () => {
  it.each([
    ['/rubricas', '/rubricas'],
    ['//sitio-falso.com', '/'],
    ['/\\sitio-falso.com', '/'],
    ['https://sitio-falso.com', '/'],
    [undefined, '/'],
    [['/a', '/b'], '/'],
  ])('%s → %s', (desde, esperado) => {
    expect(destinoSeguro(desde)).toBe(esperado)
  })
})

describe('guardas del router', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    // la sesión ya se revisó: el guard no llama a la API
    useAuthStore().verificada = true
  })

  it('sin sesión manda al login y recuerda a dónde iba', async () => {
    await router.push('/rubricas')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.desde).toBe('/rubricas')
  })

  it('una ruta sin permiso regresa al inicio', async () => {
    useAuthStore().cuenta = cuenta('coordinador_zona', ['revisar_verificaciones'])
    await router.push('/usuarios')
    expect(router.currentRoute.value.name).toBe('inicio')
  })

  it('con el permiso sí entra', async () => {
    useAuthStore().cuenta = cuenta('coordinador_zona', ['revisar_verificaciones'])
    await router.push('/revision')
    expect(router.currentRoute.value.name).toBe('revision')
  })

  it('con sesión, /login lleva al inicio', async () => {
    useAuthStore().cuenta = cuenta('admin', [])
    await router.push('/login')
    expect(router.currentRoute.value.name).toBe('inicio')
  })
})
