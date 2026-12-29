import type { State } from '../core/state.ts';
import type { ModuleIndex } from '../core/types.ts';
import { GENERAL, hasPassed, moduleProgress, opensGeneral } from '../core/progress.ts';
import { t } from '../i18n/language.ts';

interface Size {
  w: number;
  h: number;
  /** Half the width of the track. */
  half: number;
  marginX: number;
  marginY: number;
}
const WIDE: Size = { w: 1100, h: 440, half: 34, marginX: 150, marginY: 66 };
const TALL: Size = { w: 360, h: 560, half: 27, marginX: 34, marginY: 34 };

/** A point of the lap (0 to 1), clockwise, and the direction that leads out of the track. */
export function point(s: number, m: Size): { x: number; y: number; nx: number; ny: number } {
  const tall = m.h > m.w;
  // It is worked out lying down, starting halfway round the left bend, and turned if the track stands up.
  const L = (tall ? m.h : m.w) - 2 * (tall ? m.marginY : m.marginX);
  const D = (tall ? m.w : m.h) - 2 * (tall ? m.marginX : m.marginY);
  const r = D / 2;
  const straight = L - D;
  const bend = Math.PI * r;
  let d = (((s % 1) + 1) % 1) * (2 * straight + 2 * bend);
  let x: number, y: number, nx: number, ny: number;
  const onBend = (cx: number, angle: number) => [(nx = Math.cos(angle)), (ny = Math.sin(angle)), (x = cx + r * nx), (y = r * ny)];
  if (d < bend / 2) onBend(-straight / 2, Math.PI + d / r);
  else if ((d -= bend / 2) < straight) [x, y, nx, ny] = [-straight / 2 + d, -r, 0, -1];
  else if ((d -= straight) < bend) onBend(straight / 2, -Math.PI / 2 + d / r);
  else if ((d -= bend) < straight) [x, y, nx, ny] = [straight / 2 - d, r, 0, 1];
  else onBend(-straight / 2, Math.PI / 2 + (d - straight) / r);
  return tall ? { x: m.w / 2 - y!, y: m.h / 2 + x!, nx: -ny!, ny: nx! } : { x: m.w / 2 + x!, y: m.h / 2 + y!, nx: nx!, ny: ny! };
}

/** Joins modules in a row into a single stretch, so that the line has no gaps. */
function stretches(done: boolean[]): [number, number][] {
  const r: [number, number][] = [];
  done.forEach((yes, i) => {
    const last = r[r.length - 1];
    if (yes && last?.[1] === i) last[1] = i + 1;
    else if (yes) r.push([i, i + 1]);
  });
  return r;
}

/** A stretch of a lane, moved `out` away from the middle of the track. */
function lane(from: number, to: number, out: number, m: Size): string {
  const steps = Math.ceil((to - from) * 160);
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const p = point(from + ((to - from) * i) / steps, m);
    d += `${i ? 'L' : 'M'}${(p.x + p.nx * out).toFixed(1)} ${(p.y + p.ny * out).toFixed(1)}`;
  }
  return d;
}

function Drawing({ m, shape, progress }: { m: Size; shape: string; progress: { basic: boolean; advanced: boolean }[] }) {
  const n = progress.length;
  const finish = point(0, m);
  const side = m.half / 3;
  return (
    <svg class={`track-drawing ${shape}`} viewBox={`0 0 ${m.w} ${m.h}`} aria-hidden="true" focusable="false">
      <path class="track-floor" d={`${lane(0, 1, 0, m)}Z`} style={{ strokeWidth: m.half * 2 }} />
      <path class="track-line" d={`${lane(0, 1, 0, m)}Z`} />
      {(['basic', 'advanced'] as const).map((level) =>
        stretches(progress.map((p) => p[level])).map(([i, j]) => (
          <path key={`${level}${i}`} class={`track-${level}`} d={lane(i / n, j / n, level === 'basic' ? -m.half / 2 : m.half / 2, m)} style={{ strokeWidth: m.half - 5 }} />
        )),
      )}
      <g transform={`translate(${finish.x} ${finish.y}) rotate(${m.h > m.w ? 90 : 0})`}>
        {Array.from({ length: 12 }, (_, i) => (
          <rect class={(i + Math.floor(i / 6)) % 2 ? 'finish-a' : 'finish-b'} x={-m.half + (i % 6) * side} y={i < 6 ? -side : 0} width={side} height={side} />
        ))}
      </g>
    </svg>
  );
}

/** The map of the course. Inner lane: basic level. Outer lane: advanced level. */
export function Track({ s, modules, current }: { s: State; modules: ModuleIndex[]; current: string }) {
  const progress = modules.map((m) => moduleProgress(s, m));
  const n = modules.length;
  const general = hasPassed(s, GENERAL) ? 'passed' : opensGeneral(s, modules) ? 'open' : 'locked';
  const where = (at: number) => {
    const w = point(at, WIDE);
    const c = point(at, TALL);
    return {
      '--wx': `${(w.x / WIDE.w) * 100}%`, '--wy': `${(w.y / WIDE.h) * 100}%`,
      '--tx': `${(c.x / TALL.w) * 100}%`, '--ty': `${(c.y / TALL.h) * 100}%`,
    };
  };
  return (
    <>
      <Drawing m={WIDE} shape="wide" progress={progress} />
      <Drawing m={TALL} shape="tall" progress={progress} />
      <ol class="bibs" aria-label={t.track.label}>
        {modules.map((m, i) => {
          const p = progress[i]!;
          const at = (i + 0.5) / n;
          const { nx, ny } = point(at, WIDE);
          const side = Math.abs(ny) > 0.95 ? (ny < 0 ? 'top' : 'bottom') : nx < 0 ? 'left' : 'right';
          const status = p.exam ? 'passed' : p.steps ? 'started' : 'new';
          const text = p.exam ? t.track.examPassed : p.advanced && p.basic ? t.track.lessonsDone : p.basic ? t.track.basicDone : t.track.notStarted;
          return (
            <li key={m.id} style={where(at)}>
              <a class={`bib ${status}`} href={`#/m/${m.id}`} aria-current={m.id === current ? 'step' : undefined} aria-label={`${m.number}. ${m.title}, ${text}`}>
                {m.number}
              </a>
              <span class={`bib-name ${side}`} aria-hidden="true">
                {m.short}
              </span>
            </li>
          );
        })}
        <li class="finish" style={where(0)}>
          <a href={`#/exam/${GENERAL}`} aria-label={t.track.finishLabel(general)}>
            {t.track.finish}
          </a>
        </li>
      </ol>
    </>
  );
}
