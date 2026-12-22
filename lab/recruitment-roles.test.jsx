import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { FollowUps } from './v2/Governance.jsx';
import { ids, policyFor } from './v2/access.js';
import { Language, language } from './v2/i18n.js';
import { seed } from './v2/model.js';

afterEach(cleanup);
it.each(ids)('TC4 keeps contract actions scoped and localized for %s', (role) => {
  const db = seed();
  for (const j of db.jobs) {
    delete j.contractProposal;
    j.commercialStatus = 'Unconfirmed';
  }
  const access = policyFor(db, role);
  const { jobs, candidates } = access.data;
  const d = { db, jobs, candidates, access };
  for (const lang of ['vi', 'en']) {
    const vi = lang === 'vi';
    const view = render(
      <Language.Provider value={language(lang)}>
        <FollowUps d={d} />
      </Language.Provider>,
    );
    const update = view.queryByText(vi ? 'Cập nhật hợp đồng' : 'Update contract');
    if (['hiring_manager', 'cpo'].includes(role)) {
      expect(view.queryByText(vi ? 'Không có việc đang chờ' : 'All caught up')).toBeNull();
      fireEvent.click(update);
      const select = view.getByRole('combobox');
      expect(select.options.length).toBe(jobs.length + 1);
      fireEvent.change(select, { target: { value: select.options[1].value } });
      expect(view.getByRole('dialog').textContent).toContain(vi ? 'Chưa xác nhận' : 'Unconfirmed');
      expect(view.getByRole('dialog').textContent).not.toContain(vi ? 'Unconfirmed' : 'Chưa xác nhận');
    } else {
      expect(update).toBeNull();
    }
    view.unmount();
  }
});
