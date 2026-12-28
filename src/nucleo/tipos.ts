export type Nivel = 'basico' | 'avanzado';

interface PreguntaBase {
  id: string;
  /** HTML ya escapado al compilar el contenido. */
  enunciado: string;
  explicacion: string;
}
export interface PreguntaOpcion extends PreguntaBase {
  tipo: 'opcion';
  opciones: string[];
  correcta: number;
}
export interface PreguntaOrdenar extends PreguntaBase {
  tipo: 'ordenar';
  /** En el orden correcto. */
  pasos: string[];
}
export interface PreguntaConectar extends PreguntaBase {
  tipo: 'conectar';
  pares: [string, string][];
}
export interface PreguntaCompletar extends PreguntaBase {
  tipo: 'completar';
  respuestas: string[];
  pista: string;
}
export interface PreguntaClasificar extends PreguntaBase {
  tipo: 'clasificar';
  grupos: { nombre: string; items: string[] }[];
}
export interface PreguntaCalcular extends PreguntaBase {
  tipo: 'calcular';
  valor: number;
  unidad: string;
  pista: string;
}
export type Pregunta =
  | PreguntaOpcion
  | PreguntaOrdenar
  | PreguntaConectar
  | PreguntaCompletar
  | PreguntaClasificar
  | PreguntaCalcular;

/**
 * Lo que responde la persona, según el tipo:
 * opción: índice. ordenar: índices de `pasos`. conectar: para cada par, el índice elegido a la derecha.
 * clasificar: para cada elemento (en orden de grupos), el grupo elegido. completar y calcular: texto.
 */
export type Respuesta = number | number[] | string;

export interface LeccionIndice {
  id: string;
  nivel: Nivel;
  titulo: string;
  resumen: string;
  minutos: number;
  preguntas: string[];
}
export interface ModuloIndice {
  id: string;
  numero: number;
  titulo: string;
  /** Nombre breve para la pista. */
  corto: string;
  descripcion: string;
  objetivos: string[];
  lecciones: [LeccionIndice, LeccionIndice];
}
export interface Fuente {
  id: string;
  texto: string;
  url?: string;
}
export interface LeccionCompleta {
  id: string;
  html: string;
  preguntas: Pregunta[];
  fuentes: Fuente[];
}
export interface ModuloCompleto {
  id: string;
  lecciones: LeccionCompleta[];
}
export interface Termino {
  termino: string;
  definicion: string;
  leccion: string;
}
