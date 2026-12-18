import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

export async function journeys({page,base,dir,role,lang,width,list,errors,clearDraft}) {
  const results=[], notes=[], problems=[];
  const recruiter=['ta_manager','recruiter','sample-mai'].includes(role);
  const run=async (route,fn)=>{
    try {
      if(page.url().startsWith(base)) await page.evaluate(()=>localStorage.clear());
      await page.goto(base+'/'+route+(route.includes('?')?'&':'?')+'role='+role+'&lang='+lang);
      await page.waitForSelector('main h1');
      assert.equal(await page.locator('.roles').inputValue(),role);
      assert.equal(await page.locator('.mode').inputValue(),'sample');
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      if (route.includes('modal=')) {
        const title = await page.locator('dialog[open]').first().getAttribute('aria-label');
        const restricted = role === 'super_admin' && route === 'candidates?modal=add';
        assert.ok(title, route);
        assert.equal(title === (lang === 'vi' ? 'Không khả dụng' : 'Unavailable'), restricted, route);
      }
      const click=async (element, target)=>{
        const name=await element.evaluate(el=>el.ariaLabel || el.textContent.trim().slice(0,90));
        const before=page.url();
        await element.click({timeout:8000});
        const action={path:route,name,status:'activated-unconfirmed',destination:page.url().slice(base.length)};
        results.push(action);
        if(target) {
          await page.locator(target).first().waitFor({state:'visible',timeout:8000});
          action.status='verified'; action.effect=target;
        } else if(page.url()!==before) action.status='changed';
      };
      const capture=async key=>{
        await page.screenshot({path:join(dir,'journey-'+key+'.jpg'),quality:74,animations:'disabled'});
        notes.push(...await page.locator('dialog[open] p:visible,dialog[open] small:visible').allInnerTexts());
      };
      await fn(click,capture);
    } catch(e) {problems.push({path:route,reason:e.message.slice(0,220)})}
  };
  const mai=role==='sample-mai';
  for(const [route,selector] of [
    ['overview?modal=notifications','dialog summary'],
    ['positions?modal=job&id='+(mai?'j1':'j0'),'dialog details > summary'],
    ['skills?modal=worker&id=p0','dialog details > summary'],
    ['candidates?modal=candidate&id='+(mai?'c1':'c0'),'dialog details > summary'],
    ['interviews?modal=interview&'+(mai?'id=c8&appointment=c8':'id=c0&appointment=c0'),'dialog details > summary'],
  ]) if(list.includes(route.split('?')[0])) await run(route,async(click,capture)=>{
    const controls=page.locator(selector+':visible');
    const n=await controls.count();
    for(let i=0;i<n;i++) {
      const el=controls.nth(i);
      if(await el.evaluate(el=>el.parentElement.open)) continue;
      await click(el,'dialog details[open]');
      await click(el);
    }
    await capture(route.split('?')[0]);
  });
  if(list.includes('approvals')) await run('approvals',async(click,capture)=>{
    const rows=page.locator('.reviewRows button');
    for(let i=0;i<await rows.count();i++) {
      await click(rows.nth(i));
      await capture('approval-'+i);
    }
    const modes=page.locator('.reviewMode button');
    if(await modes.count()) {
      await click(modes.last());
      await click(modes.first(),'.reviewRows');
    }
  });
  if(role==='member') await run('mobility',async(click,capture)=>{
    const entry=page.locator('main article').filter({hasText:'Platform Engineer'}).first();
    const button=entry.locator('button').first();
    const before=await button.innerText();
    await click(button);
    assert.notEqual(await button.innerText(),before);
    results.at(-1).status='verified';
    await entry.locator('input:not([type=hidden]),textarea').first().fill('Growth',{timeout:1500});
    await click(entry.locator('button[type=submit]').first());
    await capture('application');
  });
  if(process.env.AUDIT_MONTHLY){
    await run('overview',async()=>{
      assert.equal(await page.getByRole('button',{name:lang==='vi'?'Tạo yêu cầu tuyển dụng':'New staffing request',exact:true}).count(),0);
    });
    await run('allocation',async(click,capture)=>{
      const cells=page.locator('.monthTotal').first().locator('.raWeek');
      assert.equal(await cells.count(),6);
      await click(cells.nth(1),'.monthEditor');
      const canEdit=['ta_manager','super_admin','cpo'].includes(role);
      assert.equal(await page.locator('.monthEditor button').count()>0,canEdit);
      await page.locator('.monthEditor').scrollIntoViewIfNeeded();
      await capture('allocation-month');
      if(canEdit){
        await click(page.locator('.monthEditor').getByRole('button',{name:lang==='vi'?'Phân bổ':'Allocate',exact:true}),'dialog [name=from]');
        const start=await page.locator('dialog [name=from]').inputValue();
        const end=await page.locator('dialog [name=end]').inputValue();
        assert.equal(start.slice(0,7),end.slice(0,7));
        assert.ok(start.endsWith('-01'));
        assert.equal(new Date(Date.parse(end)+86400000).getUTCDate(),1);
        await capture('allocation-dates');
      }
    });
    if(list.includes('bench'))await run('bench',async(click,capture)=>{
      const target=page.locator('.raMatch').first();
      const title=(await target.innerText()).replace(/\s+\d+%$/,'').trim();
      await click(target,'dialog .fitBreak');
      assert.equal(await page.locator('dialog .fitBreak').count(),1);
      await capture('bench-match');
      await click(page.locator('dialog .jobSheet').getByRole('button',{name:title,exact:true}).first(),'dialog .jobSummary');
      assert.ok((await page.locator('dialog[open]').first().innerText()).includes(title));
      await capture('bench-job');
    });
  }
  if(!['member','ceo'].includes(role)) await run('demand?modal=create',async(click,capture)=>{
    const form=page.locator('dialog .jdBuilder');
    if(process.env.AUDIT_MONTHLY) await click(form.locator('#part-tab-2'),'#part-0:visible');
    await form.locator('[name=title]').fill('Sample role');
    await form.locator('[name=skills]').fill('AWS');
    await form.locator('[name=city]').selectOption('Hà Nội');
    for(const i of [1,2,0]) {
      if(i===2) await form.locator('[name=client]').selectOption('Aeris');
      await click(page.locator('dialog .requestTabs button').nth(i),'dialog [data-part="'+i+'"]:visible');
      await capture('request-'+i);
    }
    await click(page.locator('.jdDescriptions summary'),'.jdDescriptions[open]');
  });
  if(recruiter) await run('candidates?modal=add',async(click,capture)=>{
    const tabs=page.locator('dialog .requestTabs button');
    for(const i of [1,2]) await click(tabs.nth(i),'dialog [data-part="'+i+'"]:visible');
    await click(page.locator('dialog button[type=submit]'),'dialog [data-part="0"]:visible');
    await page.locator('dialog input[type=file]').setInputFiles('lab/v2/demo-cv.txt');
    await page.waitForFunction(()=>document.querySelector('dialog input[name=name]')?.value);
    for(const i of [0,1,2]) {
      await click(tabs.nth(i),'dialog [data-part="'+i+'"]:visible');
      await capture('applicant-'+i);
    }
    await page.locator('dialog select[name=source]').selectOption('LinkedIn');
    await page.locator('dialog input[type=checkbox][required]').check();
    await click(page.locator('dialog button[type=submit]'),'dialog .candidateHead');
    await capture('created');
  });
  if(role==='super_admin') await run('candidates?modal=add',async()=>{
    await page.locator('dialog[open]').waitFor();
    assert.equal(await page.locator('dialog .applicantBuilder').count(),0);
    results.push({path:'candidates',name:'Restricted add form',status:'verified',effect:'No contact edit permission'});
  });
  if(role==='super_admin') await run('settings',async(click,capture)=>{
    const tabs=page.locator('main .tabs button,main [role=tab]');
    for(let i=0;i<await tabs.count();i++){
      await click(tabs.nth(i));
      await capture('settings-'+i);
    }
  });
  if(!['member','ceo'].includes(role)) await run('demand?modal=create',async(click,capture)=>{
    const form=page.locator('.jdBuilder');
    const field=name=>form.locator('[name="'+name+'"]');
    const tab=i=>click(form.locator('#part-tab-'+i),'#part-'+i+':visible');
    const job=(i,panel)=>click(form.locator('.jdSwitch button').nth(i),'#part-'+panel+':visible');
    const save=()=>click(form.locator('.jdFoot button').first(),'#part-tab-2 span');
    const next=()=>click(form.locator('.jdFoot .primary'),'#part-2:visible');
    const checkHidden=async()=>{
      assert.equal(await form.locator('.jdPeople,.jdFilter,#part-tab-2 span').count(),0);
    };
    const checkList=async skill=>{
      const cells=await form.locator('.jdPeople tbody tr td:nth-child(3)').allInnerTexts();
      assert.equal(Number(await form.locator('#part-tab-2 span').innerText()),cells.length);
      if(role==='hiring_manager') assert.ok(cells.length>0,skill);
      assert.ok(cells.every(text=>text.includes(skill)),skill);
      if(cells.length) assert.ok(await form.locator('.jdReasons dt').count());
    };
    const stored=()=>page.evaluate(()=>localStorage.getItem('seta-workforce-sandbox-v2'));
    const createUrl=page.url();
    async function describe(title,skill,client) {
      await field('title').fill(title);
      await field('skills').fill(skill);
      await field('city').selectOption('Hà Nội');
      await tab(1);
      await field('client').selectOption(client);
    }
    if(role==='hiring_manager'){
      await describe('TC8 Submitted','Figma','Aeris');
      await next();
      await click(form.locator('[type=submit]'));
      await page.waitForURL(/modal=job/);
      assert.equal(JSON.parse(await stored()).jobs.at(-1).title,'TC8 Submitted');
      await page.goto(createUrl);
    }
    const prior=await stored();
    await describe('TC8 Cloud','AWS','Aeris');
    await tab(2);
    await checkHidden();
    await save();
    await checkList('AWS');
    await tab(0);
    await click(form.getByRole('button',{name:lang==='vi'?'Thêm vị trí':'Add position',exact:true}),'.jdSwitch');
    await describe('TC8 Design','Figma','AVIA');
    if(process.env.AUDIT_MONTHLY){
      await field('due').fill('2032-03-01');
      await field('endDate').fill('2032-03-30');
      assert.equal(await field('billingStart').inputValue(),'2032-03-01');
      assert.equal(await field('billingEnd').inputValue(),'2032-03-30');
      assert.deepEqual(await form.locator('.jdDates output').allInnerTexts(),['22 MD','22 MD']);
      await capture('jd-billing');
    }
    await checkHidden();
    await job(0,1);
    assert.equal(await field('client').inputValue(),'Aeris');
    await job(1,1);
    assert.equal(await field('client').inputValue(),'AVIA');
    await capture('jd-project');
    await page.reload();
    await form.waitFor();
    assert.equal(await field('title').inputValue(),'TC8 Design');
    await tab(2);
    await checkHidden();
    await job(0,2);
    await checkList('AWS');
    await capture('jd-cloud');
    if(role==='hiring_manager'){
      const reason=form.locator('.jdReasons').first();
      await reason.scrollIntoViewIfNeeded();
      assert.ok(await reason.evaluate(el=>{
        const cell=el.getBoundingClientRect();
        const box=el.closest('.jdScroll').getBoundingClientRect();
        return cell.left>=box.left-1 && cell.right<=box.right+1;
      }),'Scoring column must scroll into view');
      await capture('jd-score');
      if(process.env.AUDIT_MONTHLY){
        const hint=form.locator('.jdPeople .scoreHint');
        await click(hint,'.scoreFormula:visible');
        await capture('jd-tooltip');
        await hint.press('Escape');
        assert.equal(await form.locator('.scoreFormula:visible').count(),0);
        assert.ok(await form.isVisible(),'Escape should dismiss the score tooltip only');
      }
    }
    await job(1,2);
    await checkHidden();
    await tab(1);
    await next();
    await checkList('Figma');
    await capture('jd-design');
    await tab(0);
    await field('skills').fill('Go');
    await checkHidden();
    await form.locator('.jdClear').scrollIntoViewIfNeeded();
    await capture('jd-group');
    for(const accept of [false,true]){
      clearDraft.accept=accept;
      const before=clearDraft.prompts;
      try { await click(form.locator('.jdClear')); }
      finally { clearDraft.accept=false; }
      assert.equal(clearDraft.prompts,before+1);
      assert.equal(await field('title').inputValue(),accept?'':'TC8 Design');
      assert.equal(await form.locator('.jdSwitch').count(),accept?0:1);
      results.at(-1).status='verified';
      results.at(-1).effect=accept?'TC8 clear':'TC8 cancel';
    }
    await page.reload();
    assert.equal(await field('title').inputValue(),'');
    assert.equal(await field('skills').inputValue(),'');
    await checkHidden();
    assert.equal(await stored(),prior);
    await capture('jd-cleared');
    results.at(-1).effect='TC8 clear and reload';
  });
  const report={role,lang,width,key:'journeys',query:'supplement',results,notes,problems,errors};
  writeFileSync(join(dir,'journeys.json'),JSON.stringify(report));
  console.log(role,lang,width,results.length,'clicks',problems.length,'issues');
  assert.deepEqual(problems,[]);
}
