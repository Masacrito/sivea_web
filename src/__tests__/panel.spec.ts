import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import { http } from '@/api/http'
import { usuarios, catalogos } from '@/api/panel'
import { useListado } from '@/composables/useListado'
import PestanasVista from '@/components/ui/PestanasVista.vue'
import type { Pagina } from '@/types/api'

const pagina = (): Pagina<never> => ({
  data: [],
  current_page: 1,
  last_page: 1,
  per_page: 25,
  total: 0,
  from: null,
  to: null,
})

describe('cliente del panel', () => {
  afterEach(() => vi.restoreAllMocks())

  it('unifica la paginación con API Resources ({data, meta}) y sin ellos', async () => {
    const meta = { current_page: 2, last_page: 3, per_page: 25, total: 60, from: 26, to: 50 }
    vi.spyOn(http, 'get').mockResolvedValueOnce({
      data: { data: [{ id_cuenta: 1 }], meta, links: {} },
    })
    const r = await usuarios.listar({ buscar: '' })
    expect(r).toMatchObject({ ...meta, data: [{ id_cuenta: 1 }] })

    vi.spyOn(http, 'get').mockResolvedValueOnce({ data: { ...meta, data: [{ id: 9 }] } })
    expect((await catalogos.listar('modulos', {})).data).toEqual([{ id: 9 }])
  })

  it('no manda filtros vacíos', async () => {
    const get = vi.spyOn(http, 'get').mockResolvedValue({ data: { data: [], total: 0 } })
    await catalogos.listar('localidades', { buscar: '', activo: '1', coordinacion_id: null })
    expect(get).toHaveBeenCalledWith('/admin/catalogos/localidades', { params: { activo: '1' } })
  })
})

describe('useListado', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('espera al terminar de escribir y vuelve a la página 1 al filtrar', async () => {
    const cargar = vi.fn<(f: object) => Promise<Pagina<never>>>().mockResolvedValue(pagina())
    const l = useListado(cargar, { buscar: '', rol: '' })
    await vi.runAllTimersAsync()
    expect(cargar).toHaveBeenCalledTimes(1)

    l.pagina.value = 3
    await vi.runAllTimersAsync()
    l.filtros.buscar = 'ma'
    await nextTick()
    l.filtros.buscar = 'mar'
    await nextTick()
    await vi.advanceTimersByTimeAsync(299)
    expect(l.pagina.value).toBe(3)
    await vi.advanceTimersByTimeAsync(1)
    expect(l.pagina.value).toBe(1)
    expect(cargar).toHaveBeenLastCalledWith({ buscar: 'mar', rol: '', page: 1 })
  })
})

describe('PestanasVista', () => {
  it('cambia de pestaña con las flechas', async () => {
    const activa = ref('a')
    const w = mount(PestanasVista, {
      props: {
        etiqueta: 'Vista',
        opciones: [
          { valor: 'a', texto: 'A' },
          { valor: 'b', texto: 'B' },
        ],
        modelValue: activa.value,
        'onUpdate:modelValue': (v: string) => (activa.value = v),
      },
    })
    await w.findAll('[role=tab]')[0]!.trigger('keydown', { key: 'ArrowLeft' })
    expect(activa.value).toBe('b')
  })
})
