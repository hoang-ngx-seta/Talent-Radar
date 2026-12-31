// People screens stay available for the standalone workforce tests.
export const peoplePages = Object.freeze(['bench', 'allocation', 'skills', 'mobility']);
export const defaultLocks = peoplePages;
export const lockedPages = new Set(defaultLocks);
