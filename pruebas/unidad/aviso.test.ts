import { expect, test, vi } from 'vitest';
import { Aviso, explicar } from '../../src/nucleo/aviso.ts';

test('un error previsto se muestra tal cual y uno técnico se cambia por uno que diga qué hacer', () => {
  const consola = vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(explicar(new Aviso('Prueba con una foto JPG o PNG.'))).toBe('Prueba con una foto JPG o PNG.');
  const m = explicar(new TypeError('Failed to fetch dynamically imported module'));
  expect(m).toContain('inténtalo de nuevo');
  expect(m).not.toContain('Failed');
  expect(consola).toHaveBeenCalledOnce();
  consola.mockRestore();
});
