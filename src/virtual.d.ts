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
declare module '*.css';
declare module '*.woff2' {
  const url: string;
  export default url;
}
