declare module 'virtual:indice' {
  const indice: import('./nucleo/tipos.ts').ModuloIndice[];
  export default indice;
}
declare module 'virtual:glosario' {
  const glosario: import('./nucleo/tipos.ts').Termino[];
  export default glosario;
}
declare module 'virtual:modulos' {
  const cargar: Record<string, () => Promise<{ default: import('./nucleo/tipos.ts').ModuloCompleto }>>;
  export default cargar;
}
declare const __APP_VERSION__: string;
/** Para qué se compila: '' la web, '1' el APK, 'expo' la app de iPhone. */
declare const __APP__: '' | '1' | 'expo';
/** Proyecto de Firebase para las cuentas, o null si esta copia de EduLoop no las tiene. */
declare const __NUBE__: { apiKey: string; projectId: string } | null;
declare module '*.css';
declare module '*.woff2' {
  const url: string;
  export default url;
}
