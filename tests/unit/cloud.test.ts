import { beforeAll, describe, expect, test } from 'vitest';
import { newState, progressOf, type State } from '../../src/core/state.ts';
import { deserialize, serialize } from '../../src/core/saved.ts';
import { fingerprint, merge } from '../../src/core/merge.ts';
import { livesNow, loseLife } from '../../src/core/lives.ts';
import { generator } from '../../src/core/random.ts';
import { needsUpload, round, type Ports } from '../../src/cloud/round.ts';
import { switchLanguage } from '../../src/i18n/language.ts';

const T0 = Date.UTC(2027, 0, 10, 15);
beforeAll(() => switchLanguage('en'));

/** A pretend account that behaves like the real one: it only accepts if nobody wrote before. */
class Account {
  doc: { text: string; version: string } | null = null;
  writes = 0;
  exists = true;
  save(text: string, version: string | null): boolean {
    if ((this.doc?.version ?? null) !== version) return false;
    this.doc = { text, version: `v${++this.writes}` };
    return true;
  }
  get points() {
    return deserialize(this.doc!.text)!.points;
  }
}
type Failure = '' | 'never-leaves' | 'no-reply' | 'arrives-late';

class Device {
  state: State;
  failure: Failure = '';
  late: (() => void)[] = [];
  /** Something that happens while the network replies. */
  meanwhile: (() => void) | null = null;
  readonly account: Account;
  readonly name: string;
  readonly clock: { t: number };
  constructor(account: Account, name: string, clock: { t: number }) {
    this.account = account;
    this.name = name;
    this.clock = clock;
    this.state = newState();
    this.signIn();
  }
  signIn(uid = 'u1') {
    this.state = { ...this.state, link: { uid, email: 'a@b.co', refresh: 'r', device: this.name, n: 0, seen: 0, base: null, pending: null, when: 0 } };
  }
  ports: Ports = {
    state: () => this.state,
    // As in the app: everything that is saved is read again without trusting it.
    change: (f) => (this.state = deserialize(serialize(f(this.state)))!),
    read: async () => {
      this.meanwhile?.();
      this.meanwhile = null;
      return this.account.doc && { ...this.account.doc };
    },
    write: async (text, version) => {
      const f = this.failure;
      this.failure = '';
      if (f === 'never-leaves') throw new Error('no network');
      if (f === 'arrives-late') {
        this.late.push(() => this.account.save(text, version));
        throw new Error('no network');
      }
      const ok = this.account.save(text, version);
      if (f === 'no-reply') throw new Error('no network');
      return ok;
    },
    verify: async () => {
      if (!this.account.exists) throw new Error('no account');
    },
    now: () => this.clock.t,
  };
  sync = () => round(this.ports).catch((e: Error) => {
    if (e.message !== 'no network') throw e;
  });
  earn(points: number, question: string, right: boolean) {
    const s = this.state;
    const m = s.questions[question] ?? { right: 0, wrong: 0, box: 0, due: 0, last: 0 };
    const d = s.days[20000] ?? { points: 0, right: 0, wrong: 0 };
    this.state = {
      ...s,
      points: s.points + points,
      questions: { ...s.questions, [question]: { ...m, right: m.right + Number(right), wrong: m.wrong + Number(!right), last: ++this.clock.t } },
      days: { ...s.days, 20000: { points: d.points + points, right: d.right + Number(right), wrong: d.wrong + Number(!right) } },
    };
  }
  reads(lesson: string) {
    this.state = { ...this.state, lessons: { ...this.state.lessons, [lesson]: { read: ++this.clock.t, done: 0, best: 0 } } };
  }
  takesExam(id: string, pct: number) {
    const x = this.state.exams[id] ?? { best: 0, attempts: 0, last: 0, passed: 0 };
    this.state = { ...this.state, exams: { ...this.state.exams, [id]: { best: Math.max(x.best, pct), attempts: x.attempts + 1, last: pct, passed: x.passed || (pct >= 60 ? ++this.clock.t : 0) } } };
  }
  rename(name: string) {
    this.state = { ...this.state, profile: { ...this.state.profile, name } };
  }
}
function world(...names: string[]) {
  const account = new Account();
  const clock = { t: T0 };
  return { account, clock, devices: names.map((n) => new Device(account, n, clock)) as [Device, Device, ...Device[]] };
}
const equal = (a: Device, b: Device) => expect(fingerprint(progressOf(a.state), a.clock.t)).toBe(fingerprint(progressOf(b.state), b.clock.t));

describe('syncing devices', () => {
  test('what is done on the phone appears on the computer', async () => {
    const { devices: [phone, pc] } = world('phone', 'pc');
    phone.earn(10, 'p.1', true);
    phone.reads('process-b');
    phone.takesExam('process', 80);
    phone.rename('Ana');
    await phone.sync();
    await pc.sync();
    equal(phone, pc);
    expect(pc.state).toMatchObject({ points: 10, profile: { name: 'Ana' }, exams: { process: { best: 80, attempts: 1 } } });
    expect(needsUpload(pc.state, T0)).toBe(false);
  });

  test('the language belongs to each device', async () => {
    const { devices: [phone, pc] } = world('phone', 'pc');
    phone.state = { ...phone.state, settings: { ...phone.state.settings, language: 'es' } };
    phone.earn(10, 'p.1', true);
    await phone.sync();
    await pc.sync();
    expect(pc.state).toMatchObject({ points: 10, settings: { language: 'en' } });
    expect(phone.state.settings.language).toBe('es');
  });

  test('what was done offline on both adds up', async () => {
    const { devices: [phone, pc] } = world('phone', 'pc');
    phone.earn(100, 'p.1', true);
    await phone.sync();
    await pc.sync();
    phone.earn(10, 'p.1', true);
    pc.earn(5, 'p.1', false);
    pc.takesExam('process', 40);
    phone.takesExam('process', 90);
    await phone.sync();
    await pc.sync();
    await phone.sync();
    equal(phone, pc);
    expect(phone.state).toMatchObject({ points: 115, questions: { 'p.1': { right: 2, wrong: 1 } }, exams: { process: { best: 90, attempts: 2 } }, days: { 20000: { points: 115, right: 2, wrong: 1 } } });
  });

  test('two devices that already had their own progress join it on signing in', async () => {
    const { devices: [phone, pc] } = world('phone', 'pc');
    phone.earn(30, 'p.1', true);
    phone.reads('a-b');
    pc.earn(20, 'p.2', true);
    pc.reads('a-b');
    await phone.sync();
    await pc.sync();
    expect(pc.state.points).toBe(50);
  });

  test('signing in with a copy of the same progress does not count it twice', async () => {
    const { devices: [phone, pc] } = world('phone', 'pc');
    phone.earn(30, 'p.1', true);
    pc.state = { ...phone.state, link: pc.state.link };
    pc.earn(10, 'p.2', true);
    await phone.sync();
    await pc.sync();
    expect(pc.state.points).toBe(40);
  });

  test('what is done while the network replies is neither lost nor repeated', async () => {
    const { devices: [phone, pc], account } = world('phone', 'pc');
    phone.earn(10, 'p.1', true);
    phone.meanwhile = () => phone.earn(7, 'p.2', true);
    await phone.sync();
    const save = account.save.bind(account);
    account.save = (t, v) => (phone.earn(3, 'p.3', true), (account.save = save)(t, v));
    phone.earn(1, 'p.1', true);
    await phone.sync();
    expect(phone.state.points).toBe(21);
    expect(needsUpload(phone.state, phone.clock.t)).toBe(true);
    await phone.sync();
    await pc.sync();
    expect(pc.state.points).toBe(21);
  });

  test('if the reply is cut, the upload that did arrive is not counted again', async () => {
    const { devices: [phone, pc] } = world('phone', 'pc');
    phone.earn(10, 'p.1', true);
    phone.failure = 'no-reply';
    await phone.sync();
    await pc.sync();
    pc.earn(5, 'p.2', true);
    await pc.sync();
    phone.earn(1, 'p.1', true);
    await phone.sync();
    expect(phone.state.points).toBe(16);
  });

  test('without changes nothing is written', async () => {
    const { devices: [phone, pc], account, clock } = world('phone', 'pc');
    phone.earn(10, 'p.1', true);
    phone.state = { ...phone.state, lives: loseLife(phone.state.lives, clock.t) };
    await phone.sync();
    await pc.sync();
    const { writes } = account;
    const before = phone.state;
    // Lives that come back on their own with time are not a change.
    clock.t += 25 * 60_000;
    await phone.sync();
    await pc.sync();
    expect(account.writes).toBe(writes);
    expect(phone.state).toEqual(before);
  });

  test('starting over erases on every device, and it does not come back', async () => {
    const { devices: [phone, pc] } = world('phone', 'pc');
    phone.earn(100, 'p.1', true);
    await phone.sync();
    await pc.sync();
    pc.earn(9, 'p.2', true);
    phone.state = { ...newState(), resets: phone.state.resets + 1, link: phone.state.link };
    await phone.sync();
    await pc.sync();
    await phone.sync();
    expect(pc.state.points).toBe(0);
    equal(phone, pc);
    pc.earn(4, 'p.1', true);
    await pc.sync();
    await phone.sync();
    expect(phone.state.points).toBe(4);
  });

  test('a device that started over before signing in does not erase the account', async () => {
    const { devices: [phone, pc] } = world('phone', 'pc');
    phone.earn(100, 'p.1', true);
    await phone.sync();
    pc.state = { ...pc.state, resets: 3 };
    pc.earn(1, 'p.2', true);
    await pc.sync();
    expect(pc.state.points).toBe(101);
  });

  test('losing the data of the device does not subtract from the account', async () => {
    const { devices: [phone], account } = world('phone', 'pc');
    phone.earn(100, 'p.1', true);
    phone.reads('a-b');
    await phone.sync();
    phone.state = { ...newState(), link: phone.state.link };
    await phone.sync();
    expect(phone.state).toMatchObject({ points: 100, lessons: { 'a-b': {} } });
    expect(account.points).toBe(100);
  });

  test('never writes over data from a newer version nor over something it does not understand', async () => {
    const { devices: [phone], account } = world('phone', 'pc');
    phone.earn(1, 'p.1', true);
    account.save(JSON.stringify({ v: 99 }), null);
    await expect(round(phone.ports)).rejects.toThrow('Update');
    account.save('{broken', 'v1');
    await expect(round(phone.ports)).rejects.toThrow('doesn’t make sense');
    expect(account.writes).toBe(2);
    expect(phone.state.points).toBe(1);
  });

  test('if the account was deleted on another device, this one does not fill it again', async () => {
    const { devices: [phone], account } = world('phone', 'pc');
    phone.earn(10, 'p.1', true);
    await phone.sync();
    account.doc = null;
    account.exists = false;
    await expect(round(phone.ports)).rejects.toThrow('no account');
    expect(account.doc).toBe(null);
    expect(phone.state.points).toBe(10);
  });

  test('changing the name on one device reaches the other, and removing it too', async () => {
    const { devices: [phone, pc] } = world('phone', 'pc');
    phone.rename('Ana');
    pc.rename('Other');
    await phone.sync();
    await pc.sync();
    expect(pc.state.profile.name).toBe('Ana');
    pc.rename('');
    await pc.sync();
    await phone.sync();
    expect(phone.state.profile.name).toBe('');
  });

  test('the lives spent on one device are missing on the other', async () => {
    const { devices: [phone, pc], clock } = world('phone', 'pc');
    await phone.sync();
    await pc.sync();
    phone.state = { ...phone.state, lives: loseLife(loseLife(phone.state.lives, clock.t), clock.t) };
    await phone.sync();
    await pc.sync();
    expect(livesNow(pc.state.lives, clock.t).n).toBe(3);
  });
});

/** For a larger batch: SEED=1000 WORLDS=3000 npx vitest run cloud --testTimeout 100000 */
const FROM = Number(process.env.SEED ?? 1);
const HOW_MANY = Number(process.env.WORLDS ?? 400);

describe('hundreds of random cuts', () => {
  /** Three devices do things at random while the network fails. In the end they must all have the same, and whole. */
  async function simulate(seed: number, failures: Failure[]) {
    const random = generator(seed);
    const { account, devices } = world('phone', 'pc', 'tablet');
    const sum = { points: 0, right: 0, wrong: 0, attempts: 0 };
    const lessons = new Set<string>();
    const pick = <T,>(l: readonly T[]) => l[Math.floor(random() * l.length)]!;
    for (let i = 0; i < 60; i++) {
      const d = pick(devices);
      const what = random();
      if (what < 0.35) {
        const right = random() < 0.6;
        const points = pick([0, 5, 10]);
        d.earn(points, `p.${pick([1, 2, 3])}`, right);
        sum.points += points;
        if (right) sum.right++;
        else sum.wrong++;
      } else if (what < 0.45) {
        const l = `l${pick([1, 2, 3, 4])}`;
        if (!d.state.lessons[l]) d.reads(l);
        lessons.add(l);
      } else if (what < 0.55) {
        d.takesExam('x', pick([20, 60, 100]));
        sum.attempts++;
      } else if (what < 0.6) d.late.splice(0).forEach((f) => f());
      else {
        d.failure = pick(['', ...failures]);
        await d.sync();
      }
    }
    for (let v = 0; v < 2; v++) for (const d of devices) await ((d.failure = ''), d.sync());
    equal(devices[0], devices[1]);
    equal(devices[0], devices[2]!);
    const { points, questions, exams, lessons: read } = devices[0].state;
    const total = (k: 'right' | 'wrong') => Object.values(questions).reduce((s, m) => s + m[k], 0);
    expect(account.points).toBe(points);
    expect(Object.keys(read).sort()).toEqual([...lessons].sort());
    return { has: { points, right: total('right'), wrong: total('wrong'), attempts: exams.x?.attempts ?? 0 }, sum };
  }

  test('with uploads that never leave or replies that never come back, the counts are exact', async () => {
    for (let s = FROM; s < FROM + HOW_MANY; s++) {
      const { has, sum } = await simulate(s, ['never-leaves', 'no-reply']);
      expect(has, `seed ${s}`).toEqual(sum);
    }
  });

  test('with uploads that arrive late, nothing is counted twice', async () => {
    for (let s = FROM; s < FROM + HOW_MANY; s++) {
      const { has, sum } = await simulate(s, ['never-leaves', 'no-reply', 'arrives-late']);
      for (const k of ['points', 'right', 'wrong', 'attempts'] as const) expect(has[k], `seed ${s}, ${k}`).toBeLessThanOrEqual(sum[k]);
    }
  });
});

test('merging is stable: repeating it changes nothing', () => {
  const { devices: [a, b] } = world('phone', 'pc');
  a.earn(10, 'p.1', true);
  b.earn(20, 'p.1', false);
  const m = merge(progressOf(a.state), progressOf(b.state), null, T0);
  expect(fingerprint(merge(m, m, m, T0), T0)).toBe(fingerprint(m, T0));
  expect(fingerprint(merge(progressOf(a.state), m, progressOf(a.state), T0), T0)).toBe(fingerprint(m, T0));
});
