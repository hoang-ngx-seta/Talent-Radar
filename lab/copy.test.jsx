import { fireEvent, render } from '@testing-library/react';
import { permitted, roles as accounts } from './ui-audit/catalog.mjs';
import React from 'react';
import { expect, it, vi } from 'vitest';
import { App } from './v2/main.jsx';

const roles = ['ceo', 'cpo', 'ta_manager', 'recruiter', 'hiring_manager', 'super_admin', 'member'];
const pages = [
  'overview',
  'demand',
  'positions',
  'bench',
  'allocation',
  'skills',
  'mobility',
  'candidates',
  'interviews',
  'offers',
  'onboarding',
  'talent',
  'approvals',
  'overview?modal=notifications',
  'settings',
];
const extras = [
  'overview?section=capacity',
  'overview?section=hiring',
  'positions?layout=board',
  'candidates?layout=board',
  'interviews?view=calendar',
  'interviews?view=calendar&span=month',
  'interviews?view=calendar&span=work',
  'interviews?view=calendar&span=day',
  'candidates?filter=consent',
  'candidates?filter=includingRejected&fromReport=hiring',
  'candidates?stage=Rejected',
  'positions?layout=board&q=zzz',
  'bench?q=zzz',
  'skills?q=zzz',
  'demand?modal=create',
  'candidates?modal=add',
  'positions?modal=job&id=j0',
  'positions?modal=job&id=j6',
  'candidates?modal=candidate&id=c0',
  'offers?modal=candidate&id=c2',
  'interviews?modal=schedule',
  'interviews?modal=interview&id=c0&appointment=c0',
  'skills?modal=worker&id=p0',
  'allocation?modal=assign',
  'overview?modal=search',
  'settings?modal=reset',
  'candidates?q=zzzz',
  'interviews?q=zzzz',
  'demand?q=zzzz',
];
it('audits sample navigation, dialogs, empty states and language variants', () => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  for (const role of roles) {
    for (const path of [...pages, ...(role === 'super_admin' ? extras : [])]) {
      for (const lang of ['vi', 'en']) {
        history.replaceState(
          {},
          '',
          `/${path}${path.includes('?') ? '&' : '?'}lang=${lang}&role=${role}`,
        );
        const view = render(React.createElement(App));
        const node = view.container;
        if (path.includes('modal=')) expect(node.querySelector('dialog'), path).toBeTruthy();
        if (role === 'member' && path === 'settings')
          expect(document.title).toBe(lang === 'vi' ? 'Việc của tôi | Talent Radar' : 'My work | Talent Radar');
        const values = new Set();
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const str = walker.currentNode.textContent.trim();
          if (str) values.add(str);
        }
        for (const el of node.querySelectorAll('[placeholder],[aria-label],[title]'))
          for (const a of ['title', 'aria-label', 'placeholder'])
            if (el.getAttribute(a)) values.add(el.getAttribute(a));
        const copy = [...values].join('\n');
        expect(copy, path).not.toMatch(/[·•]|undefined|NaN|\[object Object\]/);
        if (lang === 'vi')
          expect(copy, path).not.toMatch(
            /(?:^|\n)(Owner|Recruiter phụ trách|Undefined)(?:\n|$)|\bmin\)|Tính lũy kế/,
          );
        view.unmount();
      }
    }
  }
}, 60000);

it('TC3 keeps report calculations on demand and respects page access in both languages', () => {
  localStorage.clear();
  for (const role of accounts) {
    for (const lang of ['vi', 'en']) {
      for (const section of ['capacity', 'hiring']) {
        const query = 'section=' + section;
        history.replaceState({}, '', '/overview?' + new URLSearchParams({ role, lang, section }));
        const view = render(<App />);
        const root = view.container;
        const context = [role, lang, section].join('/');
        expect(root.textContent, context).not.toMatch(
          /Nếu chưa điều chuyển nội bộ|positions need staffing before|hires from|Đã tuyển \d+ người từ|nếu điều chuyển được/,
        );
        const help = [...root.querySelectorAll('.metricHelp')].find((el) =>
          /Cách tính dự báo|Forecast calculation|Cách tính theo vòng|How stages are counted/.test(el.querySelector('summary').textContent),
        );
        expect(Boolean(help), context).toBe(permitted(role, query));
        if (help) {
          expect(help.open).toBe(false);
          fireEvent.click(help.querySelector('summary'));
          expect(help.open).toBe(true);
          expect(help.querySelector('p').textContent).toMatch(/full-time|toàn thời gian|Hồ sơ cũ|Stage entry/);
        }
        view.unmount();
      }
      history.replaceState({}, '', '/settings?' + new URLSearchParams({ role, lang, tab: 'rules' }));
      const settings = render(<App />);
      expect(settings.container.textContent).not.toMatch(
        /Cả 7 vai trò mẫu|Changes are shared across|Page access and actions|Cấp quyền xem màn hình/,
      );
      expect(Boolean(settings.container.querySelector('[name="margin"]')), role).toBe(role === 'super_admin');
      settings.unmount();
    }
  }
}, 30000);

it('matches tab counts to the current search and distinguishes empty results', () => {
  history.replaceState({}, '', '/candidates?lang=vi&q=Alex');
  const app = render(React.createElement(App));
  expect(app.container.querySelector('.filterSelect option').textContent).toContain('(1)');
  expect(app.container.querySelector('.result').textContent).toContain('1 hồ sơ');
  app.unmount();
  history.replaceState({}, '', '/candidates?lang=vi&layout=board&q=zzz');
  const empty = render(React.createElement(App));
  expect(empty.container.textContent).toContain('Không tìm thấy hồ sơ');
});
it('shows the appointment once with date and duration, and identifies missing skills', () => {
  history.replaceState({}, '', '/candidates?lang=vi&modal=candidate&id=c0');
  const app = render(React.createElement(App));
  const dialog = app.container.querySelector('dialog');
  expect(dialog.textContent).toContain('Cần xác minh — Kubernetes, Go');
  expect(dialog.textContent).toContain('60 phút');
  expect(dialog.textContent.match(/10:30/g)).toHaveLength(1);
});
it('localizes the recruitment plan owner and due date', () => {
  history.replaceState({}, '', '/positions?lang=vi&modal=job&id=j0');
  const app = render(React.createElement(App));
  expect(app.container.querySelector('dialog').textContent).not.toContain('Owner');
  const request = app.container.querySelector('.staffingDetail');
  expect([...request.querySelectorAll('.profileMetrics dd')].map(el => el.textContent)).toEqual(['5', '2', '3']);
  const recruiter = [...request.querySelectorAll('.profileFacts th')].find(el => el.textContent === 'Chuyên viên tuyển dụng');
  expect(recruiter.parentElement.children).toHaveLength(2);
  expect(recruiter.nextElementSibling.textContent).toBe('Linh Pham');
  fireEvent.keyDown(request.querySelector('[role=tab]'), { key: 'ArrowRight' });
  expect(request.querySelector('[aria-selected=true]').textContent).toBe('Nhân sự');
  expect(app.container.querySelector('dialog').textContent).not.toMatch(/\d{4}-\d\d-\d\d/);
});

it('retains the board when clearing a search and restores the tab counts', () => {
  history.replaceState({}, '', '/candidates?lang=vi&layout=board&q=zzz');
  const app = render(React.createElement(App));
  const reset = app.container.querySelector('.tools button.link');
  fireEvent.click(reset);
  expect(location.search).toContain('layout=board');
  expect(location.search).not.toContain('q=');
  expect(app.container.querySelector('.filterSelect option').textContent).toContain('(16)');
  expect(app.container.querySelector('.result').textContent).toContain('16 hồ sơ');
});
it('keeps the rejected stage in totals when drilling down from hiring results', () => {
  history.replaceState({}, '', '/candidates?lang=en&filter=includingRejected&fromReport=hiring');
  const app = render(React.createElement(App));
  expect(app.container.querySelector('.filterSelect option').textContent).toContain('(18)');
  expect(app.container.querySelector('.result').textContent).toContain('18 applications');
});
