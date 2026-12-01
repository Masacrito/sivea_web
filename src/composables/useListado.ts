import { reactive, ref, shallowRef, watch } from 'vue'
import { mensajeDeError } from '@/api/http'
import type { Filtros } from '@/api/panel'
import type { Pagina } from '@/types/api'

/**
 * Estado de una tabla paginada: filtros reactivos, carga, error y página.
 * Al cambiar un filtro vuelve a la página 1; la búsqueda de texto espera 300 ms.
 */
export function useListado<T, F extends Filtros>(
  cargar: (filtros: F & { page: number }) => Promise<Pagina<T>>,
  filtrosIniciales: F,
) {
  const filtros = reactive({ ...filtrosIniciales }) as F
  const pagina = ref(1)
  const datos = shallowRef<Pagina<T> | null>(null)
  const cargando = ref(false)
  const error = ref<string | null>(null)
  let turno = 0

  async function recargar() {
    const mio = ++turno
    cargando.value = true
    error.value = null
    try {
      const r = await cargar({ ...filtros, page: pagina.value })
      if (mio === turno) datos.value = r
    } catch (e) {
      if (mio === turno) error.value = mensajeDeError(e, 'No se pudo cargar la lista.')
    } finally {
      if (mio === turno) cargando.value = false
    }
  }

  let espera: ReturnType<typeof setTimeout> | undefined
  watch(
    () => ({ ...filtros }),
    (nuevo, viejo) => {
      clearTimeout(espera)
      const soloTexto = Object.keys(nuevo).every((k) => k === 'buscar' || nuevo[k] === viejo[k])
      const aplicar = () => {
        if (pagina.value !== 1) pagina.value = 1
        else recargar()
      }
      if (soloTexto) espera = setTimeout(aplicar, 300)
      else aplicar()
    },
  )
  watch(pagina, recargar)

  recargar()

  return { filtros, pagina, datos, cargando, error, recargar }
}
