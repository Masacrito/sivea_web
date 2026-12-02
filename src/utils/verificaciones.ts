import type { EstadoVerificacion, TipoVerificacion } from '@/types/api'

type Tono = 'jade' | 'magenta' | 'cinabrio' | 'ambar' | 'neutro'

export const NOMBRE_TIPO: Record<TipoVerificacion, string> = {
  FORMATIVA_1: 'Formativa 1',
  FORMATIVA_2: 'Formativa 2',
  EXAMEN_FINAL: 'Examen final',
}

export const ESTADO_VERIFICACION: Record<EstadoVerificacion, { texto: string; tono: Tono }> = {
  borrador: { texto: 'Subiendo fotos', tono: 'neutro' },
  registrada: { texto: 'Por revisar', tono: 'ambar' },
  observada: { texto: 'Observada', tono: 'magenta' },
  en_correccion: { texto: 'En corrección', tono: 'magenta' },
  aceptada: { texto: 'Aceptada', tono: 'jade' },
  anulada: { texto: 'Anulada', tono: 'cinabrio' },
}

/** Lo que pasó en cada evento del historial, en palabras. */
export const ACCION_EVENTO: Record<string, string> = {
  creada: 'Llegó del teléfono',
  registrada: 'Fotos completas: quedó registrada',
  observada: 'Se observó',
  correccion_iniciada: 'Inició la corrección',
  corregida: 'Se corrigió',
  anulada: 'Se anuló',
  evidencia_agregada: 'Se agregó una foto',
  evidencia_reemplazada: 'Se reemplazó una foto',
}

export const fechaHora = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
})
export const fechaCorta = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' })

export const formatoFecha = (iso: string | null | undefined, corta = false) =>
  iso ? (corta ? fechaCorta : fechaHora).format(new Date(iso)) : '—'
