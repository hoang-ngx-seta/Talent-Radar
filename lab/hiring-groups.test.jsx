import { expect, it } from 'vitest';
import { migrateHiringGroups } from './v2/hiringGroups.js';

function legacy() {
  return {
    jobs:[{id:'J',qty:5,funded:5,filled:1,taken:[1],budget:40,
      seatPlan:Array.from({length:5},(_,i)=>({id:String(i),until:'2030-05-01'}))}],
    candidates:[{id:'A',job:'J',stage:'Offer',offer:{state:'Sent'},seat:2}],
    people:[{assignments:[{job:'J',seat:1}]}]
  };
}
it('TC1 migrates once and preserves assignments and active offers',()=>{
  const old=legacy(), db=migrateHiringGroups(old);
  expect(migrateHiringGroups(db)).toEqual(db);
  const groups=db.jobs[0].hiringGroups;
  expect(groups).toHaveLength(1);
  expect(groups[0]).toMatchObject({quantity:5,filled:1});
  expect(db.candidates[0].groupId).toBe(groups[0].id);
  expect(db.people[0].assignments[0].groupId).toBe(groups[0].id);
  expect(old.candidates[0].seat).toBe(2);
  old.candidates[0].seat=1;
  expect(()=>migrateHiringGroups(old)).toThrow(/reconcile/);
  expect(old.jobs[0].taken).toEqual([1]);
});
it('TC2 separates salary ceilings and expiry dates within one job',()=>{
  const old=legacy();
  old.jobs[0].costRows=[40,40,40,50,50].map(high=>({high}));
  const groups=()=>migrateHiringGroups(old).jobs[0].hiringGroups;
  expect(groups().map(g=>[g.quantity,g.high,g.until])).toEqual([[3,40,'2030-05-01'],[2,50,'2030-05-01']]);
  old.jobs[0].seatExpiry={5:'2031-01-01'};
  expect(groups().map(g=>g.quantity)).toEqual([3,1,1]);
});
