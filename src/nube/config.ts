import { modo } from '../plataforma/modo.ts';

/** Esta copia de EduLoop tiene cuentas. En un aula virtual el avance ya lo lleva el aula. */
export const hayNube = __NUBE__ !== null && modo !== 'aula';
