import { describe, expect, test } from 'vitest';
import { estadoNuevo, progresoDe, sanear, type Estado } from '../../src/nucleo/estado.ts';
import { fusionar, huella } from '../../src/nucleo/fusion.ts';
import { perderVida, vidasAlDia } from '../../src/nucleo/vidas.ts';
import { generador } from '../../src/nucleo/azar.ts';
import { porSubir, ronda, type Puertos } from '../../src/nube/ronda.ts';

const T0 = Date.UTC(2027, 0, 10, 15);

/** Una cuenta de mentira que se comporta como la de verdad: solo acepta si nadie escribió antes. */
class Cuenta {
  doc: { texto: string; version: string } | null = null;
  escrituras = 0;
  existe = true;
  guardar(texto: string, version: string | null): boolean {
    if ((this.doc?.version ?? null) !== version) return false;
    this.doc = { texto, version: `v${++this.escrituras}` };
    return true;
  }
  get puntos() {
    return (JSON.parse(this.doc!.texto) as Estado).puntos;
  }
}
type Falla = '' | 'no-sale' | 'sin-respuesta' | 'llega-tarde';

class Equipo {
  estado: Estado;
  falla: Falla = '';
  atrasados: (() => void)[] = [];
  /** Algo que ocurre mientras la red responde. */
  mientras: (() => void) | null = null;
  readonly cuenta: Cuenta;
  readonly nombre: string;
  readonly reloj: { t: number };
  constructor(cuenta: Cuenta, nombre: string, reloj: { t: number }) {
    this.cuenta = cuenta;
    this.nombre = nombre;
    this.reloj = reloj;
    this.estado = estadoNuevo();
    this.entrar();
  }
  entrar(uid = 'u1') {
    this.estado = { ...this.estado, nube: { uid, correo: 'a@b.co', renovar: 'r', equipo: this.nombre, n: 0, visto: 0, base: null, pendiente: null, cuando: 0 } };
  }
  puertos: Puertos = {
    ver: () => this.estado,
    // Como en la app: todo lo que se guarda se vuelve a leer sin confiar en ello.
    cambiar: (f) => (this.estado = sanear(JSON.parse(JSON.stringify(f(this.estado))))!),
    leer: async () => {
      this.mientras?.();
      this.mientras = null;
      return this.cuenta.doc && { ...this.cuenta.doc };
    },
    escribir: async (texto, version) => {
      const f = this.falla;
      this.falla = '';
      if (f === 'no-sale') throw new Error('sin red');
      if (f === 'llega-tarde') {
        this.atrasados.push(() => this.cuenta.guardar(texto, version));
        throw new Error('sin red');
      }
      const ok = this.cuenta.guardar(texto, version);
      if (f === 'sin-respuesta') throw new Error('sin red');
      return ok;
    },
    comprobar: async () => {
      if (!this.cuenta.existe) throw new Error('sin cuenta');
    },
    ahora: () => this.reloj.t,
  };
  sincronizar = () => ronda(this.puertos).catch((e: Error) => {
    if (e.message !== 'sin red') throw e;
  });
  gana(puntos: number, pregunta: string, bien: boolean) {
    const e = this.estado;
    const m = e.preguntas[pregunta] ?? { a: 0, f: 0, caja: 0, toca: 0, u: 0 };
    const d = e.dias[20000] ?? { p: 0, a: 0, f: 0 };
    this.estado = {
      ...e,
      puntos: e.puntos + puntos,
      preguntas: { ...e.preguntas, [pregunta]: { ...m, a: m.a + Number(bien), f: m.f + Number(!bien), u: ++this.reloj.t } },
      dias: { ...e.dias, 20000: { p: d.p + puntos, a: d.a + Number(bien), f: d.f + Number(!bien) } },
    };
  }
  lee(leccion: string) {
    this.estado = { ...this.estado, lecciones: { ...this.estado.lecciones, [leccion]: { leida: ++this.reloj.t, hecha: 0, mejor: 0 } } };
  }
  examina(id: string, pct: number) {
    const x = this.estado.examenes[id] ?? { mejor: 0, intentos: 0, ultimo: 0, aprobado: 0 };
    this.estado = { ...this.estado, examenes: { ...this.estado.examenes, [id]: { mejor: Math.max(x.mejor, pct), intentos: x.intentos + 1, ultimo: pct, aprobado: x.aprobado || (pct >= 60 ? ++this.reloj.t : 0) } } };
  }
  llama(nombre: string) {
    this.estado = { ...this.estado, perfil: { ...this.estado.perfil, nombre } };
  }
}
function mundo(...nombres: string[]) {
  const cuenta = new Cuenta();
  const reloj = { t: T0 };
  return { cuenta, reloj, equipos: nombres.map((n) => new Equipo(cuenta, n, reloj)) as [Equipo, Equipo, ...Equipo[]] };
}
const iguales = (a: Equipo, b: Equipo) => expect(huella(progresoDe(a.estado), a.reloj.t)).toBe(huella(progresoDe(b.estado), b.reloj.t));

describe('sincronizar equipos', () => {
  test('lo del celular aparece en el computador', async () => {
    const { equipos: [cel, pc] } = mundo('cel', 'pc');
    cel.gana(10, 'p.1', true);
    cel.lee('proceso-b');
    cel.examina('proceso', 80);
    cel.llama('Ana');
    await cel.sincronizar();
    await pc.sincronizar();
    iguales(cel, pc);
    expect(pc.estado).toMatchObject({ puntos: 10, perfil: { nombre: 'Ana' }, examenes: { proceso: { mejor: 80, intentos: 1 } } });
    expect(porSubir(pc.estado, T0)).toBe(false);
  });

  test('lo hecho sin conexión en los dos se suma', async () => {
    const { equipos: [cel, pc] } = mundo('cel', 'pc');
    cel.gana(100, 'p.1', true);
    await cel.sincronizar();
    await pc.sincronizar();
    cel.gana(10, 'p.1', true);
    pc.gana(5, 'p.1', false);
    pc.examina('proceso', 40);
    cel.examina('proceso', 90);
    await cel.sincronizar();
    await pc.sincronizar();
    await cel.sincronizar();
    iguales(cel, pc);
    expect(cel.estado).toMatchObject({ puntos: 115, preguntas: { 'p.1': { a: 2, f: 1 } }, examenes: { proceso: { mejor: 90, intentos: 2 } }, dias: { 20000: { p: 115, a: 2, f: 1 } } });
  });

  test('dos equipos que ya tenían avance propio lo juntan al entrar', async () => {
    const { equipos: [cel, pc] } = mundo('cel', 'pc');
    cel.gana(30, 'p.1', true);
    cel.lee('a-b');
    pc.gana(20, 'p.2', true);
    pc.lee('a-b');
    await cel.sincronizar();
    await pc.sincronizar();
    expect(pc.estado.puntos).toBe(50);
  });

  test('entrar con una copia del mismo avance no lo cuenta doble', async () => {
    const { equipos: [cel, pc] } = mundo('cel', 'pc');
    cel.gana(30, 'p.1', true);
    pc.estado = { ...cel.estado, nube: pc.estado.nube };
    pc.gana(10, 'p.2', true);
    await cel.sincronizar();
    await pc.sincronizar();
    expect(pc.estado.puntos).toBe(40);
  });

  test('lo que se hace mientras la red responde no se pierde ni se repite', async () => {
    const { equipos: [cel, pc], cuenta } = mundo('cel', 'pc');
    cel.gana(10, 'p.1', true);
    cel.mientras = () => cel.gana(7, 'p.2', true);
    await cel.sincronizar();
    const guardar = cuenta.guardar.bind(cuenta);
    cuenta.guardar = (t, v) => (cel.gana(3, 'p.3', true), (cuenta.guardar = guardar)(t, v));
    cel.gana(1, 'p.1', true);
    await cel.sincronizar();
    expect(cel.estado.puntos).toBe(21);
    expect(porSubir(cel.estado, cel.reloj.t)).toBe(true);
    await cel.sincronizar();
    await pc.sincronizar();
    expect(pc.estado.puntos).toBe(21);
  });

  test('si se corta la respuesta, el envío que sí llegó no se cuenta otra vez', async () => {
    const { equipos: [cel, pc] } = mundo('cel', 'pc');
    cel.gana(10, 'p.1', true);
    cel.falla = 'sin-respuesta';
    await cel.sincronizar();
    await pc.sincronizar();
    pc.gana(5, 'p.2', true);
    await pc.sincronizar();
    cel.gana(1, 'p.1', true);
    await cel.sincronizar();
    expect(cel.estado.puntos).toBe(16);
  });

  test('sin cambios no se escribe nada', async () => {
    const { equipos: [cel, pc], cuenta, reloj } = mundo('cel', 'pc');
    cel.gana(10, 'p.1', true);
    cel.estado = { ...cel.estado, vidas: perderVida(cel.estado.vidas, reloj.t) };
    await cel.sincronizar();
    await pc.sincronizar();
    const { escrituras } = cuenta;
    const antes = cel.estado;
    // Las vidas que vuelven solas con el tiempo no son un cambio.
    reloj.t += 25 * 60_000;
    await cel.sincronizar();
    await pc.sincronizar();
    expect(cuenta.escrituras).toBe(escrituras);
    expect(cel.estado).toEqual(antes);
  });

  test('empezar de cero borra en todos los equipos, y no revive', async () => {
    const { equipos: [cel, pc] } = mundo('cel', 'pc');
    cel.gana(100, 'p.1', true);
    await cel.sincronizar();
    await pc.sincronizar();
    pc.gana(9, 'p.2', true);
    cel.estado = { ...estadoNuevo(), cero: cel.estado.cero + 1, nube: cel.estado.nube };
    await cel.sincronizar();
    await pc.sincronizar();
    await cel.sincronizar();
    expect(pc.estado.puntos).toBe(0);
    iguales(cel, pc);
    pc.gana(4, 'p.1', true);
    await pc.sincronizar();
    await cel.sincronizar();
    expect(cel.estado.puntos).toBe(4);
  });

  test('un equipo que se borró antes de entrar no borra la cuenta', async () => {
    const { equipos: [cel, pc] } = mundo('cel', 'pc');
    cel.gana(100, 'p.1', true);
    await cel.sincronizar();
    pc.estado = { ...pc.estado, cero: 3 };
    pc.gana(1, 'p.2', true);
    await pc.sincronizar();
    expect(pc.estado.puntos).toBe(101);
  });

  test('perder los datos del equipo no resta en la cuenta', async () => {
    const { equipos: [cel], cuenta } = mundo('cel', 'pc');
    cel.gana(100, 'p.1', true);
    cel.lee('a-b');
    await cel.sincronizar();
    cel.estado = { ...estadoNuevo(), nube: cel.estado.nube };
    await cel.sincronizar();
    expect(cel.estado).toMatchObject({ puntos: 100, lecciones: { 'a-b': {} } });
    expect(cuenta.puntos).toBe(100);
  });

  test('nunca escribe encima de datos de una versión más nueva ni de algo que no entiende', async () => {
    const { equipos: [cel], cuenta } = mundo('cel', 'pc');
    cel.gana(1, 'p.1', true);
    cuenta.guardar(JSON.stringify({ v: 99 }), null);
    await expect(ronda(cel.puertos)).rejects.toThrow('Actualiza');
    cuenta.guardar('{roto', 'v1');
    await expect(ronda(cel.puertos)).rejects.toThrow('No se entiende');
    expect(cuenta.escrituras).toBe(2);
    expect(cel.estado.puntos).toBe(1);
  });

  test('si la cuenta se borró en otro equipo, este no la vuelve a llenar', async () => {
    const { equipos: [cel], cuenta } = mundo('cel', 'pc');
    cel.gana(10, 'p.1', true);
    await cel.sincronizar();
    cuenta.doc = null;
    cuenta.existe = false;
    await expect(ronda(cel.puertos)).rejects.toThrow('sin cuenta');
    expect(cuenta.doc).toBe(null);
    expect(cel.estado.puntos).toBe(10);
  });

  test('cambiar el nombre en un equipo llega al otro, y quitarlo también', async () => {
    const { equipos: [cel, pc] } = mundo('cel', 'pc');
    cel.llama('Ana');
    pc.llama('Otra');
    await cel.sincronizar();
    await pc.sincronizar();
    expect(pc.estado.perfil.nombre).toBe('Ana');
    pc.llama('');
    await pc.sincronizar();
    await cel.sincronizar();
    expect(cel.estado.perfil.nombre).toBe('');
  });

  test('las vidas gastadas en un equipo faltan en el otro', async () => {
    const { equipos: [cel, pc], reloj } = mundo('cel', 'pc');
    await cel.sincronizar();
    await pc.sincronizar();
    cel.estado = { ...cel.estado, vidas: perderVida(perderVida(cel.estado.vidas, reloj.t), reloj.t) };
    await cel.sincronizar();
    await pc.sincronizar();
    expect(vidasAlDia(pc.estado.vidas, reloj.t).n).toBe(3);
  });
});

/** Para una tanda más grande: SEMILLA=1000 MUNDOS=3000 npx vitest run nube --testTimeout 100000 */
const DESDE = Number(process.env.SEMILLA ?? 1);
const CUANTOS = Number(process.env.MUNDOS ?? 400);

describe('cientos de cortes al azar', () => {
  /** Tres equipos hacen cosas al azar con la red fallando. Al final todos deben tener lo mismo y completo. */
  async function simular(semilla: number, fallas: Falla[]) {
    const azar = generador(semilla);
    const { cuenta, equipos } = mundo('cel', 'pc', 'tab');
    const suma = { puntos: 0, a: 0, f: 0, intentos: 0 };
    const lecciones = new Set<string>();
    const elegir = <T,>(l: readonly T[]) => l[Math.floor(azar() * l.length)]!;
    for (let i = 0; i < 60; i++) {
      const q = elegir(equipos);
      const que = azar();
      if (que < 0.35) {
        const bien = azar() < 0.6;
        const puntos = elegir([0, 5, 10]);
        q.gana(puntos, `p.${elegir([1, 2, 3])}`, bien);
        suma.puntos += puntos;
        if (bien) suma.a++;
        else suma.f++;
      } else if (que < 0.45) {
        const l = `l${elegir([1, 2, 3, 4])}`;
        if (!q.estado.lecciones[l]) q.lee(l);
        lecciones.add(l);
      } else if (que < 0.55) {
        q.examina('x', elegir([20, 60, 100]));
        suma.intentos++;
      } else if (que < 0.6) q.atrasados.splice(0).forEach((f) => f());
      else {
        q.falla = elegir(['', ...fallas]);
        await q.sincronizar();
      }
    }
    for (let v = 0; v < 2; v++) for (const q of equipos) await ((q.falla = ''), q.sincronizar());
    iguales(equipos[0], equipos[1]);
    iguales(equipos[0], equipos[2]!);
    const { puntos, preguntas, examenes, lecciones: leidas } = equipos[0].estado;
    const de = (k: 'a' | 'f') => Object.values(preguntas).reduce((s, m) => s + m[k], 0);
    expect(cuenta.puntos).toBe(puntos);
    expect(Object.keys(leidas).sort()).toEqual([...lecciones].sort());
    return { hay: { puntos, a: de('a'), f: de('f'), intentos: examenes.x?.intentos ?? 0 }, suma };
  }

  test('con envíos que no salen o respuestas que no vuelven, las cuentas son exactas', async () => {
    for (let s = DESDE; s < DESDE + CUANTOS; s++) {
      const { hay, suma } = await simular(s, ['no-sale', 'sin-respuesta']);
      expect(hay, `semilla ${s}`).toEqual(suma);
    }
  });

  test('con envíos que llegan tarde, nada se cuenta doble', async () => {
    for (let s = DESDE; s < DESDE + CUANTOS; s++) {
      const { hay, suma } = await simular(s, ['no-sale', 'sin-respuesta', 'llega-tarde']);
      for (const k of ['puntos', 'a', 'f', 'intentos'] as const) expect(hay[k], `semilla ${s}, ${k}`).toBeLessThanOrEqual(suma[k]);
    }
  });
});

test('unir es estable: repetirlo no cambia nada', () => {
  const { equipos: [a, b] } = mundo('cel', 'pc');
  a.gana(10, 'p.1', true);
  b.gana(20, 'p.1', false);
  const u = fusionar(progresoDe(a.estado), progresoDe(b.estado), null, T0);
  expect(huella(fusionar(u, u, u, T0), T0)).toBe(huella(u, T0));
  expect(huella(fusionar(progresoDe(a.estado), u, progresoDe(a.estado), T0), T0)).toBe(huella(u, T0));
});
