import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as api from '@/api/auth'
import type { Cuenta, Rol } from '@/types/api'

export const useAuthStore = defineStore('auth', () => {
  const cuenta = ref<Cuenta | null>(null)
  /** true después de preguntar a la API si hay sesión (al abrir el panel) */
  const verificada = ref(false)
  /** Motivo por el que se cerró la sesión sin que la persona lo pidiera */
  const avisoSalida = ref<string | null>(null)

  const autenticada = computed(() => cuenta.value !== null)
  const esAdmin = computed(() => cuenta.value?.rol === 'admin')

  function puede(...permisos: string[]): boolean {
    if (!cuenta.value) return false
    if (esAdmin.value || permisos.length === 0) return true
    return permisos.some((p) => cuenta.value!.permisos.includes(p))
  }

  function tieneRol(...roles: Rol[]): boolean {
    return !!cuenta.value && roles.includes(cuenta.value.rol)
  }

  async function verificarSesion() {
    if (verificada.value) return
    try {
      cuenta.value = await api.obtenerCuenta()
    } catch {
      cuenta.value = null
    } finally {
      verificada.value = true
    }
  }

  async function entrar(username: string, password: string) {
    cuenta.value = await api.iniciarSesion(username, password)
    avisoSalida.value = null
    verificada.value = true
  }

  async function salir() {
    try {
      await api.cerrarSesion()
    } finally {
      cuenta.value = null
    }
  }

  /** La API avisó que la sesión ya no es válida (expiró o desactivaron la cuenta) */
  function sesionTerminada(motivo: 'sesion_expirada' | 'cuenta_inactiva') {
    // Solo se avisa si había una sesión abierta (no al revisar por primera vez si existe)
    const habiaSesion = cuenta.value !== null
    cuenta.value = null
    if (!habiaSesion && motivo === 'sesion_expirada') return
    avisoSalida.value =
      motivo === 'cuenta_inactiva'
        ? 'Tu cuenta fue desactivada. Si crees que es un error, contacta a la administración estatal.'
        : 'Tu sesión terminó. Vuelve a iniciar sesión para continuar.'
  }

  return {
    cuenta,
    verificada,
    avisoSalida,
    autenticada,
    esAdmin,
    puede,
    tieneRol,
    verificarSesion,
    entrar,
    salir,
    sesionTerminada,
  }
})
