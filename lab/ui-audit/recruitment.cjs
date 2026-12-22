const { chromium } = require(process.env.AUDIT_PLAYWRIGHT || 'playwright-core'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await b.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(6000);
  const go = async (path) => {
    await page.goto('http://localhost:5176/' + path + '&lang=en');
    await page.locator('main h1').first().waitFor({ state: 'attached' });
  };
  const btn = (name) => page.getByRole('button', { name, exact: true }).click(),
    field = (name) => page.getByLabel(name, { exact: false }).first();
  try {
    await page.goto('http://localhost:5176/?lang=en');
    await page.locator('.signinButton').click();
    await page.locator('.roles').waitFor({ timeout: 9000 });
    await go('overview?role=ceo');
    await page.getByText('Approved seats by hiring type', { exact: true }).click();
    await page.getByRole('combobox', { name: 'Approval month' }).waitFor();
    console.log('CEO report passed');
    await go('skills?role=member&modal=worker&id=p0');
    await field('Additional skill').fill('Rust');
    await field('Additional skill level').selectOption('3');
    await field('Evidence').fill('Certification');
    await btn('Save assessment');
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'))?.people[0].proposal,
    );
    await go('skills?role=cpo&modal=worker&id=p0');
    assert.equal(await page.getByRole('button', { name: 'Verify skills' }).count(), 0);
    await go('skills?role=hiring_manager&modal=worker&id=p0');
    await btn('Verify skills');
    await page.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).people[0].levels.Rust === 3,
    );
    console.log('Member, CPO, HM passed');
    await go('positions?role=recruiter');
    await btn('New staffing request');
    await field('Hiring type').selectOption('backfill');
    await field('Seniority').selectOption('Senior');
    await page.getByText('Detailed description', { exact: true }).click();
    for (const [k, v] of [
      ['Position title', 'UX researcher'],
      ['Required skills, separated by commas', 'Figma'],
      ['Vacant position ID', 'HEAD-28'],
      ['Responsibilities', 'Interview users'],
    ])
      await field(k).fill(v);
    await field('Work location').selectOption('Hà Nội');
    await page.getByRole('tab', { name: /Project details/ }).click();
    await page.locator('select[name=client]').selectOption('AVIA');
    await page.getByRole('tab', { name: /Matching people/ }).click();
    await btn('Send to TA Manager');
    await page.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).jobs.at(-1).gate ===
          'TA Manager' &&
        JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).jobs.at(-1).vacancy ===
          'HEAD-28',
    );
    await go('approvals?role=ta_manager');
    await page.getByText('UX researcher', { exact: false }).first().waitFor();
    console.log('Recruiter to TAM passed');
    await go('overview?role=finance');
    await page.getByText('Timesheet and cost reconciliation',{exact:true}).click();
    await field('Timesheet reference').waitFor();
    console.log('Finance reconciliation passed');
    await page.goto('http://localhost:5176/requests/index.html');
    const preview=page.getByRole('main');
    const next=name=>preview.getByRole('button',{name,exact:true}).click();
    await next('Gửi TAM');
    await preview.getByLabel('Đã kiểm tra nhân sự nội bộ').check();
    for(const [k,v] of Object.entries({owner:'Linh Pham',low:'1800',high:'2300'})){
      const control=preview.locator('.reviewProposal [name="'+k+'"]');
      if(await control.evaluate(el=>el.tagName==='SELECT')) await control.selectOption(v);
      else await control.fill(v);
    }
    await next('Trình CPO');
    await preview.getByLabel('Lý do của CPO').fill('Khách hàng chiến lược');
    for(const label of ['Trình CEO','Duyệt 3 vị trí','Xác nhận']) await next(label);
    await page.getByText('Đã phê duyệt',{exact:true}).first().waitFor();
    console.log('Request preview HM to CEO passed');
    assert.deepEqual(errors, []);
  } catch (e) {
    console.log(
      errors,
      e.message.slice(0, 440),
      (await page.locator('body').innerText()).slice(-350),
    );
    process.exitCode = 1;
  } finally {
    await b.close();
  }
})();
