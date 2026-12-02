import type { ConfigResultado, CriterioRubrica } from '@/types/api'

/**
 * Mismo cálculo que el servidor (App\Support\Rubricas\ResultadoRubrica), para la vista previa
 * del constructor: responde al instante aunque el borrador no esté guardado.
 */
export function calcularResultado(
  config: ConfigResultado,
  criterios: CriterioRubrica[],
  elegidos: Record<number, number>,
): { puntaje: number; resultado: string; faltan: number } {
  let puntaje = 0
  let faltan = 0
  let cumplidos = 0
  const obligatorios = criterios.filter((c) => c.obligatorio).length

  criterios.forEach((c, i) => {
    const nivel = elegidos[i] !== undefined ? c.niveles[elegidos[i]] : undefined
    if (!nivel) {
      if (c.obligatorio) faltan++
      return
    }
    puntaje += Number(nivel.puntos) || 0
    if (
      config.tipo === 'todos_cumplen' &&
      c.obligatorio &&
      nivel.etiqueta.trim().toLowerCase() === config.nivel_cumple.trim().toLowerCase()
    )
      cumplidos++
  })
  puntaje = Math.round(puntaje * 100) / 100

  if (config.tipo === 'suma') {
    const umbral = [...config.umbrales]
      .sort((a, b) => b.min - a.min)
      .find((u) => puntaje >= Number(u.min))
    return { puntaje, resultado: umbral?.etiqueta ?? 'Sin resultado', faltan }
  }
  return { puntaje, resultado: cumplidos >= obligatorios ? config.si : config.no, faltan }
}
