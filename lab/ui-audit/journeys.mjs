import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

export async function journeys({page,base,dir,role,lang,width,list,errors}) {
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
  if(!['member','ceo'].includes(role)) await run('demand?modal=create',async(click,capture)=>{
    for(const i of [1,2,0]) {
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
  const report={role,lang,width,key:'journeys',query:'supplement',results,notes,problems,errors};
  writeFileSync(join(dir,'journeys.json'),JSON.stringify(report));
  console.log(role,lang,width,results.length,'clicks',problems.length,'issues');
  assert.deepEqual(problems,[]);
}
