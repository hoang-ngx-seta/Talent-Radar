import { render } from '@testing-library/react';
import React from 'react';
import { expect, it } from 'vitest';
import { App } from './v2/main.jsx';

it('TC1 work queue items show only their title', () => {
  for (const role of ['recruiter', 'ta_manager']) {
    history.replaceState({}, '', '/overview?' + new URLSearchParams({ role, lang: 'en' }));
    const view = render(<App />);
    const items = view.container.querySelectorAll('.workItem');
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(item.querySelector('small')).toBeNull();
    view.unmount();
  }
});

it('TC2 notifications show no title / client context line', () => {
  history.replaceState(
    {},
    '',
    '/overview?' + new URLSearchParams({ role: 'ta_manager', lang: 'en', modal: 'notifications' }),
  );
  const view = render(<App />);
  const copies = view.container.querySelectorAll('.bellCopy small');
  for (const small of copies) expect(small.textContent).not.toContain(' / ');
  view.unmount();
});
