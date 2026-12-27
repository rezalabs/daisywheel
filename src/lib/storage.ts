import { APP_SLUG } from './site';

/** Every key the app writes to localStorage, prefixed with the product name. */

/** The CV that is open. */
export const RESUME_KEY = `${APP_SLUG}:resume`;
/** Interface language and theme. */
export const UI_KEY = `${APP_SLUG}:ui`;
/** Index of all CVs. */
export const LIBRARY_KEY = `${APP_SLUG}:library`;
/** Followed by an id: the CVs that are not open. */
export const DOC_PREFIX = `${APP_SLUG}:doc:`;
