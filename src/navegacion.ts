import type { Component } from 'vue'
import {
  PhChartBar,
  PhFileArrowUp,
  PhFolders,
  PhHouse,
  PhListChecks,
  PhSealCheck,
  PhUserGear,
  PhUsersThree,
} from '@phosphor-icons/vue'

export interface Modulo {
  ruta: string
  nombre: string
  titulo: string
  descripcion: string
  icono: Component
  /** Basta con uno (el rol admin pasa siempre). Vacío = cualquier cuenta. */
  permisos: string[]
  /** Etapa del plan de desarrollo en que se construye */
  etapa: number
}

/** Módulos del panel. El menú y las rutas se arman desde aquí. */
export const MODULOS: Modulo[] = [
  {
    ruta: '/',
    nombre: 'inicio',
    titulo: 'Inicio',
    icono: PhHouse,
    permisos: [],
    etapa: 1,
    descripcion: 'Resumen de tu cuenta y accesos.',
  },
  {
    ruta: '/revision',
    nombre: 'revision',
    titulo: 'Revisión',
    icono: PhSealCheck,
    permisos: ['revisar_verificaciones'],
    etapa: 4,
    descripcion: 'Bandeja de evaluaciones formativas y exámenes por revisar, con sus evidencias.',
  },
  {
    ruta: '/educandos',
    nombre: 'educandos',
    titulo: 'Educandos y asignaciones',
    icono: PhUsersThree,
    // La Coordinación consulta su zona; asignar y programar es solo de la administración
    permisos: ['gestionar_asignaciones', 'revisar_verificaciones'],
    etapa: 2,
    descripcion: 'Asignación de asesores y programación de exámenes finales.',
  },
  {
    ruta: '/rubricas',
    nombre: 'rubricas',
    titulo: 'Rúbricas',
    icono: PhListChecks,
    permisos: ['gestionar_rubricas'],
    etapa: 3,
    descripcion: 'Criterios y niveles de las rúbricas A y B, con versiones publicadas.',
  },
  {
    ruta: '/catalogos',
    nombre: 'catalogos',
    titulo: 'Catálogos',
    icono: PhFolders,
    permisos: ['gestionar_catalogos'],
    etapa: 2,
    descripcion: 'Coordinaciones de Zona, localidades, módulos e incidencias.',
  },
  {
    ruta: '/usuarios',
    nombre: 'usuarios',
    titulo: 'Usuarios',
    icono: PhUserGear,
    permisos: ['gestion_usuarios', 'crear_usuarios', 'editar_usuarios'],
    etapa: 2,
    descripcion: 'Cuentas de PVS, coordinaciones y administración; roles y permisos.',
  },
  {
    ruta: '/importaciones',
    nombre: 'importaciones',
    titulo: 'Importaciones',
    icono: PhFileArrowUp,
    permisos: ['ejecutar_importaciones'],
    etapa: 2,
    descripcion: 'Carga del padrón de educandos, asignaciones y exámenes desde Excel.',
  },
  {
    ruta: '/reportes',
    nombre: 'reportes',
    titulo: 'Reportes',
    icono: PhChartBar,
    permisos: ['reportes_zona', 'reportes_estatal'],
    etapa: 7,
    descripcion: 'Actividad por PVS y avance por Coordinación de Zona.',
  },
]
