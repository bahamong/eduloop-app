export type Language = 'en' | 'es';
export type Level = 'basic' | 'advanced';

interface QuestionBase {
  id: string;
  /** HTML, already escaped when the content is compiled. */
  prompt: string;
  explanation: string;
}
export interface ChoiceQuestion extends QuestionBase {
  type: 'choice';
  options: string[];
  correct: number;
}
export interface OrderQuestion extends QuestionBase {
  type: 'order';
  /** In the right order. */
  steps: string[];
}
export interface MatchQuestion extends QuestionBase {
  type: 'match';
  pairs: [string, string][];
}
export interface FillQuestion extends QuestionBase {
  type: 'fill';
  /** The first one is the one shown as the solution. */
  answers: string[];
  hint: string;
}
export interface ClassifyQuestion extends QuestionBase {
  type: 'classify';
  groups: { name: string; items: string[] }[];
}
export interface NumberQuestion extends QuestionBase {
  type: 'number';
  value: number;
  unit: string;
  hint: string;
}
export type Question = ChoiceQuestion | OrderQuestion | MatchQuestion | FillQuestion | ClassifyQuestion | NumberQuestion;

/**
 * What the person answers, depending on the type:
 * choice: an index. order: indexes of `steps`. match: for each pair, the index picked on the right.
 * classify: for each item (in group order), the group picked. fill and number: text.
 */
export type Answer = number | number[] | string;

export interface LessonIndex {
  id: string;
  level: Level;
  title: string;
  summary: string;
  minutes: number;
  questions: string[];
}
export interface ModuleIndex {
  id: string;
  number: number;
  title: string;
  /** Short name for the track. */
  short: string;
  description: string;
  goals: string[];
  lessons: [LessonIndex, LessonIndex];
}
export interface Source {
  id: string;
  text: string;
  url?: string;
}
export interface Lesson {
  id: string;
  html: string;
  questions: Question[];
  sources: Source[];
}
export interface Module {
  id: string;
  lessons: Lesson[];
}
export interface Term {
  term: string;
  definition: string;
  lesson: string;
}
