declare module 'virtual:index/en' {
  const modules: import('./core/types.ts').ModuleIndex[];
  export default modules;
}
declare module 'virtual:index/es' {
  const modules: import('./core/types.ts').ModuleIndex[];
  export default modules;
}
/** How to download each part of the course: every module by its id, and `glossary`. */
declare module 'virtual:course' {
  const parts: Record<import('./core/types.ts').Language, Record<string, () => Promise<{ default: unknown }>>>;
  export default parts;
}
declare const __APP_VERSION__: string;
/** What it is built for: '' the web, '1' the APK, 'expo' the iPhone app. */
declare const __APP__: '' | '1' | 'expo';
/** The Firebase project for the accounts, or null if this copy of EduLoop has none. */
declare const __CLOUD__: { apiKey: string; projectId: string } | null;
declare module '*.css';
declare module '*.woff2' {
  const url: string;
  export default url;
}
