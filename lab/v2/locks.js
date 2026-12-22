// Screens switched off for now. They stay in the menu with a lock, so people know they exist,
// and a direct link lands on the first screen that is open.
export const defaultLocks = Object.freeze(['bench', 'allocation']);
export const lockedPages = new Set(defaultLocks);
