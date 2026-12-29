import { KEY, type Storage } from '../state/store.ts';
import { newState } from '../core/state.ts';
import { deserialize, serialize, serializeLms } from '../core/saved.ts';
import { deviceLanguage, type lmsApi } from './mode.ts';

type Api = NonNullable<typeof lmsApi>;

/** Saves in the learning platform (SCORM 1.2) instead of the browser, and hands in the exam grade. */
export function connectLms(api: Api | null, module: string): Storage {
  if (!api || api.LMSInitialize('') === 'false') {
    // It was opened outside a platform: it works, but without saving.
    return { read: () => null, write: () => { throw new Error('There is no learning platform'); } };
  }
  const name = api.LMSGetValue('cmi.core.student_name').split(',').reverse().join(' ').trim();
  if (['', 'not attempted'].includes(api.LMSGetValue('cmi.core.lesson_status'))) api.LMSSetValue('cmi.core.lesson_status', 'incomplete');
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    // That way, on coming back, the platform hands over what was saved instead of starting again.
    api.LMSSetValue('cmi.core.exit', 'suspend');
    api.LMSCommit('');
    api.LMSFinish('');
  };
  addEventListener('pagehide', close);
  return {
    read(key) {
      if (key !== KEY) return null;
      const text = api.LMSGetValue('cmi.suspend_data');
      const s = text ? deserialize(text) : newState(deviceLanguage());
      // If it is damaged, the store sorts it out and tells the person.
      return s ? serialize({ ...s, profile: { name, photo: '' } }) : text;
    },
    write(key, value) {
      if (key !== KEY || closed) return;
      const s = deserialize(value)!;
      if (api.LMSSetValue('cmi.suspend_data', serializeLms(s)) === 'false') throw new Error('The learning platform did not save');
      const exam = s.exams[module];
      if (exam) {
        api.LMSSetValue('cmi.core.score.min', '0');
        api.LMSSetValue('cmi.core.score.max', '100');
        api.LMSSetValue('cmi.core.score.raw', String(exam.best));
        if (exam.passed) api.LMSSetValue('cmi.core.lesson_status', 'passed');
      }
      api.LMSCommit('');
    },
  };
}
