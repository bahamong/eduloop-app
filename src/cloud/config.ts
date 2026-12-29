import { mode } from '../platform/mode.ts';

/** This copy of EduLoop has accounts. In an LMS the progress is already kept by the LMS. */
export const hasCloud = __CLOUD__ !== null && mode !== 'lms';
