import { ref } from 'vue'

export interface Aviso {
  id: number
  texto: string
  tipo: 'exito' | 'error'
}

const avisos = ref<Aviso[]>([])
let siguiente = 0

/** Confirmaciones breves ("Usuario creado") en una región aria-live. */
export function useAvisos() {
  function avisar(texto: string, tipo: Aviso['tipo'] = 'exito') {
    const id = ++siguiente
    avisos.value.push({ id, texto, tipo })
    setTimeout(() => cerrar(id), tipo === 'error' ? 7000 : 4000)
  }

  function cerrar(id: number) {
    avisos.value = avisos.value.filter((a) => a.id !== id)
  }

  return { avisos, avisar, cerrar }
}
