import { describe, expect, it } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { calcularResultado } from '@/utils/rubrica'
import VisorEvidencias from '@/components/VisorEvidencias.vue'
import type { CriterioRubrica, EvidenciaDetalle } from '@/types/api'

const criterio = (obligatorio = true): CriterioRubrica => ({
  texto: 'Criterio',
  ayuda: null,
  obligatorio,
  niveles: [
    { etiqueta: 'Cumple', puntos: 2 },
    { etiqueta: 'Parcial', puntos: 1 },
    { etiqueta: 'No cumple', puntos: 0 },
  ],
})

describe('vista previa de la rúbrica (mismo cálculo que el servidor)', () => {
  const todos = {
    tipo: 'todos_cumplen',
    nivel_cumple: 'cumple',
    si: 'Cumple',
    no: 'No cumple',
  } as const

  it('cumple solo si todos los obligatorios quedan en el nivel de cumplido', () => {
    const criterios = [criterio(), criterio(), criterio(false)]
    expect(calcularResultado(todos, criterios, { 0: 0, 1: 0 })).toEqual({
      puntaje: 4,
      resultado: 'Cumple',
      faltan: 0,
    })
    expect(calcularResultado(todos, criterios, { 0: 0, 1: 1, 2: 2 }).resultado).toBe('No cumple')
    expect(calcularResultado(todos, criterios, { 0: 0 }).faltan).toBe(1)
  })

  it('por suma gana el umbral más alto alcanzado', () => {
    const suma = {
      tipo: 'suma',
      umbrales: [
        { min: 3, etiqueta: 'Suficiente' },
        { min: 0, etiqueta: 'Insuficiente' },
      ],
    } as const
    const criterios = [criterio(), criterio()]
    expect(
      calcularResultado({ ...suma, umbrales: [...suma.umbrales] }, criterios, { 0: 0, 1: 1 }),
    ).toMatchObject({ puntaje: 3, resultado: 'Suficiente' })
    expect(
      calcularResultado({ ...suma, umbrales: [...suma.umbrales] }, criterios, { 0: 1, 1: 1 })
        .resultado,
    ).toBe('Insuficiente')
  })
})

const hoja = (pagina: number, extra: Partial<EvidenciaDetalle> = {}): EvidenciaDetalle => ({
  id: `e${pagina}`,
  tipo: 'captura_examen',
  origen: 'camara',
  pagina,
  mime: 'image/jpeg',
  ancho: 1600,
  alto: 1200,
  bytes: 300000,
  tomada_en: null,
  subida_completa: true,
  url: `https://s3.test/${pagina}.jpg`,
  repetida_en: [],
  ...extra,
})

describe('visor de evidencias', () => {
  const montar = (evidencias: EvidenciaDetalle[]) =>
    mount(VisorEvidencias, {
      props: { evidencias, examen: true },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })

  it('muestra una hoja a la vez y cambia con las flechas', async () => {
    const w = montar([hoja(1), hoja(2), hoja(3)])
    expect(w.findAll('[role="tab"]').map((t) => t.text())).toEqual(['Hoja 1', 'Hoja 2', 'Hoja 3'])
    expect(w.find('img').attributes('src')).toBe('https://s3.test/1.jpg')

    await w.find('.lienzo').trigger('keydown', { key: 'ArrowLeft' })
    expect(w.find('img').attributes('src')).toBe('https://s3.test/3.jpg')
  })

  it('avisa cuando la imagen se repite en otro registro', async () => {
    const w = montar([hoja(1), hoja(2, { repetida_en: [{ id: 'x', folio: 'KJSA-42-000007' }] })])
    expect(w.find('[role="alert"]').exists()).toBe(false)
    await w.findAll('[role="tab"]')[1]!.trigger('click')
    expect(w.find('[role="alert"]').text()).toContain('KJSA-42-000007')
  })

  it('de otra zona solo dice que existe, sin folio', async () => {
    const w = montar([hoja(1, { repetida_en: [{ id: null, folio: null }] })])
    expect(w.find('[role="alert"]').text()).toContain('1 registro de otra zona')
  })

  it('gira y acerca la imagen', async () => {
    const w = montar([hoja(1)])
    await w.find('.lienzo').trigger('keydown', { key: 'r' })
    expect(w.find('img').attributes('style')).toContain('rotate(90deg)')
    await w.find('.lienzo').trigger('keydown', { key: '+' })
    expect(w.text()).toContain('150%')
  })
})
