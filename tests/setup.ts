import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { lockedPages } from '../lab/v2/locks.js';

Element.prototype.scrollIntoView ??= () => {};
Object.assign(globalThis, { jest: vi });
afterEach(cleanup);
// The locked screens are still built and tested; a test that checks the lock adds them back.
beforeEach(() => lockedPages.clear());
