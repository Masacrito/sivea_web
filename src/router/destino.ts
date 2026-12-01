/** Ruta a la que se regresa después del login. Solo rutas internas: ?desde= nunca manda a otro sitio. */
export function destinoSeguro(desde: unknown): string {
  return typeof desde === 'string' &&
    desde.startsWith('/') &&
    !desde.startsWith('//') &&
    !desde.startsWith('/\\')
    ? desde
    : '/'
}
