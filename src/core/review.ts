/**
 * Spaced review with boxes (the Leitner method).
 * What you miss comes back tomorrow; what you get right the first time, in a week.
 * Each right answer in a review pushes the next one further away. After the last box the question leaves the review.
 */
export const DAYS_PER_BOX = [0, 1, 3, 7, 16] as const;
export const FINAL_BOX = DAYS_PER_BOX.length;

export interface QuestionMark {
  /** Right and wrong answers so far. */
  right: number;
  wrong: number;
  /** 1 to 4: in review. 5: learned. 0: never answered. */
  box: number;
  /** The day it is due for review. */
  due: number;
  /** Last time it was answered (ms). */
  last: number;
}

export function mark(previous: QuestionMark | undefined, ok: boolean, day: number, now: number): QuestionMark {
  const p = previous ?? { right: 0, wrong: 0, box: 0, due: 0, last: 0 };
  const right = p.right + (ok ? 1 : 0);
  const wrong = p.wrong + (ok ? 0 : 1);
  if (!ok) return { right, wrong, box: 1, due: day + DAYS_PER_BOX[1], last: now };
  // Getting it right again too early doesn't move it on: the gap between reviews is what helps you remember.
  if (p.box > 0 && day < p.due) return { ...p, right, wrong, last: now };
  const box = p.box === 0 ? 3 : Math.min(FINAL_BOX, p.box + 1);
  return { right, wrong, box, due: box === FINAL_BOX ? 0 : day + DAYS_PER_BOX[box]!, last: now };
}

export function isDue(m: QuestionMark, day: number): boolean {
  return m.box > 0 && m.box < FINAL_BOX && m.due <= day;
}
