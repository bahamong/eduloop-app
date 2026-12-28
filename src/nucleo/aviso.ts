/** Error con un mensaje escrito para quien usa la app. */
export class Aviso extends Error {}

/** Lo que se muestra cuando algo falla. Los mensajes técnicos, casi siempre en inglés, van solo a la consola. */
export function explicar(e: unknown): string {
  if (e instanceof Aviso) return e.message;
  console.error(e);
  return 'Algo falló y no se pudo terminar. Cierra EduLoop, ábrelo otra vez e inténtalo de nuevo.';
}
