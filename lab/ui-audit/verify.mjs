import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { roles, pages, extras, permitted, denied } from './catalog.mjs';

const dir = process.env.AUDIT_OUTPUT;
assert.ok(dir, 'Set AUDIT_OUTPUT to the recorded run directory');
for (const role of roles) {
  for (const lang of ['vi', 'en']) {
    for (const width of [1440, 390]) {
      test(`TC1 ${role} / ${lang} / ${width} — verify the recorded screens and access boundaries`, () => {
        const folder = join(dir, role, lang, String(width));
        const read = id => {
          const data = JSON.parse(readFileSync(join(folder, id + '.json'), 'utf8'));
          assert.deepEqual([data.role, data.lang, data.width], [role, lang, width], id);
          assert.ok(!data.blocked, data.blocked);
          assert.deepEqual(data.errors, [], id);
          assert.ok(Array.isArray(data.results), id);
          assert.ok(!data.over, 'Horizontal page overflow in ' + id);
          assert.deepEqual(data.clippedTabs || [], [], 'Clipped stage labels in ' + id);
          assert.ok(!data.results.some(x=>x.status==='error'), 'Control error in ' + id);
          return data;
        };
        for (const [index, key] of pages(role).entries()) {
          for (const query of ['', ...(extras[key] || []).filter(q => permitted(role, q))]) {
            const id = query ? key + '-' + query.replace(/\W/g, '_') : key;
            const { view, ...record } = read(id);
            assert.deepEqual([record.key, record.query], [key, query], id);
            assert.deepEqual([view.role, view.lang, view.mode, view.active], [role, lang, 'sample', index], id);
            assert.ok(view.main.trim(), id);
            assert.ok(statSync(join(folder, id + '.jpg')).size > 0, id);
            if (query.startsWith('modal=')) {
              assert.ok(view.dialog, id);
              assert.equal(view.dialog === (lang === 'vi' ? 'Không khả dụng' : 'Unavailable'), denied(role, query), id);
            }
          }
        }
        const journeys = read('journeys');
        assert.deepEqual(journeys.problems, []);
        assert.ok(journeys.results.some(item => item.status === 'verified'));
        if(process.env.AUDIT_MONTHLY){
          const captures=['allocation-month'];
          if(['ta_manager','super_admin','cpo'].includes(role)) captures.push('allocation-dates');
          if(pages(role).includes('bench')) captures.push('bench-match','bench-job');
          if(permitted(role,'modal=create')) captures.push('jd-billing');
          if(role==='hiring_manager') captures.push('jd-tooltip','jd-score');
          for(const name of captures) assert.ok(statSync(join(folder,'journey-'+name+'.jpg')).size>0);
        }
        if(process.env.AUDIT_BASELINE && permitted(role,'modal=create')){
          for(const effect of ['TC8 cancel','TC8 clear and reload'])
            assert.ok(journeys.results.some(item=>item.status==='verified' && item.effect===effect),effect);
          for(const key of ['cloud','design','project','group','cleared'])
            assert.ok(statSync(join(folder,'journey-jd-'+key+'.jpg')).size>0);
        }
      });
    }
  }
}
