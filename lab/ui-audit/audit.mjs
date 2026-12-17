// TC1: walk the sample UI with an isolated browser context per account and locale.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
import test from 'node:test';
import { journeys } from './journeys.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.AUDIT_PLAYWRIGHT || 'playwright');
const output = process.env.AUDIT_OUTPUT || join(tmpdir(), 'humora-audit');
const dist = resolve(process.env.AUDIT_DIST || 'dist');
import { roles, pages, extras, permitted } from './catalog.mjs';
// Only the generated app and its static assets are served. Never proxy API requests.
const server = createServer((req,res)=>{
  const path = new URL(req.url,'http://localhost').pathname;
  const file = /^\/assets\/[\w.-]+$/.test(path) ? dist+path : join(dist,'index.html');
  const type = {js:'text/javascript',css:'text/css',html:'text/html',png:'image/png',woff2:'font/woff2'}[file.split('.').pop()];
  if (!existsSync(file) || req.method!=='GET' || path.startsWith('/api')) return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':type || 'application/octet-stream','Cache-Control':'max-age=600'});
  res.end(readFileSync(file));
});

// In-page DOM activations keep large repeated grids affordable. Never count an unchanged
// control as a verified action. Preserve the row and control index for duplicate labels.
async function inspect({header, drill}) {
  const visible = el => el.checkVisibility({visibilityProperty:true}) && el.getClientRects().length && !el.closest('[hidden]') && !el.closest('details:not([open]) > :not(summary)');
  const text = el => (el?.innerText || '').replace(/\s+/g,' ').trim();
  const label = el => el.getAttribute('aria-label') || el.title || el.name || text(el).slice(0,100) || el.outerHTML.slice(0,75);
  const root = () => [...document.querySelectorAll('dialog[open]')].at(-1) || document.querySelector('main');
  const controls = scope => [...scope.querySelectorAll('button,summary,a[href],select,input[type=checkbox],input[type=radio],[role=button]')].filter(visible);
  const notes = scope => [...scope.querySelectorAll('small,p,.caption,.subtitle,.formGuide')].filter(visible).map(text).filter(Boolean);
  const results = [], seen = new Set(), captions = new Set(notes(root()));
  const initial = root();
  const heading = text(initial.querySelector('h1,h2'));
  const over = document.documentElement.scrollWidth > innerWidth + 2;
  const clippedTabs = [...initial.querySelectorAll('.tablepanel:has(> .result) > .tabs button')]
    .filter(el=>visible(el) && el.scrollWidth>el.clientWidth+2).map(text);
  const pause = () => new Promise(done => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {channel.port1.close();channel.port2.close();done()};
    channel.port2.postMessage(1);
  });
  const stamp = el => [location.href,root()?.textContent,el.outerHTML.slice(0,350),
    el.value,el.checked,el.parentElement?.open,document.querySelectorAll(':invalid').length,
    localStorage.getItem('seta-workforce-sandbox-v2')?.length].join('|');
  async function walk(scope, path, depth) {
    const priority = el => el.matches('.modalhead button,button[type=submit]') ? 6 :
      el.matches('.tabs button,[role=tab],.requestTabs button') ? 4 :
      el.matches('select') ? 3 : el.matches('.raWeek') || /^\d{4}-\d\d-\d\d /.test(label(el)) ? 0 : 1;
    const nodes = controls(scope).map((node,i)=>({node,i,name:label(node),rank:priority(node),row:text(node.closest('tr,article')).slice(0,60)}));
    for(let {i,node,name,row,rank} of nodes.sort((a,b)=>a.rank-b.rank)) {
      if (seen.has(node)) continue;
      seen.add(node);
      const item = {path,i,name,row,status:'unavailable'};
      results.push(item);
      if(!node.isConnected && scope.isConnected) {
        const current = controls(scope);
        node = current.find((el,n)=>n===i && label(el)===name) ||
          current.find(el=>label(el)===name && text(el.closest('tr,article')).slice(0,60)===row) || node;
      }
      if(!node.isConnected || !visible(node)) continue;
      if(node.matches(':disabled,[aria-disabled=true]')) {item.status='disabled';continue}
      if(node.matches('.mode,.roles,.languages button,.mobile')) {item.status='separate-context';continue}
      if(node.matches('a') && !node.download && !node.href.startsWith(location.origin+'/')) {item.status='external';continue}
      const url = location.href, before = stamp(node), oldRoot=root();
      const old = node.value, original = node.checked;
      const previous = depth && node.matches('[role=tab],.requestTabs button,.tabs button,[aria-expanded=false]') && rank ? new Set(controls(oldRoot)) : null;
      try {
        if(node.tagName==='SELECT') {
          const choice = [...node.options].find(o=>!o.disabled && o.value!==old);
          if(!choice){item.status='no-alternative';continue}
          node.value=choice.value;
          node.dispatchEvent(new Event('change',{bubbles:true}));
        } else node.click();
        await pause();
        item.status=stamp(node)===before?'activated-unconfirmed':'changed';
        item.destination=location.pathname+location.search;
        item.effect = text(root()?.querySelector('[role=alert],h1,h2')).slice(0,100);
        if(item.status==='changed' && root() && rank) {
          const current = root();
          for (const line of notes(current)) captions.add(line);
          const branch = current!==oldRoot ? current : node.matches('summary') ? node.parentElement : null;
          const branchKey=branch && (branch.ariaLabel || text(branch).slice(0,80));
          if(depth && branch && !drill.has(branchKey)) {
            drill.add(branchKey);
            await walk(branch,path+' / '+name,depth-1);
          } else if(previous && !branch && node.matches('[role=tab],.requestTabs button,.tabs button,[aria-expanded=true]')) {
            const fresh=controls(current).filter(el=>!previous.has(el) && !seen.has(el));
            if(fresh.length && scope.matches('dialog')) await walk(current,path+' / '+name,0);
            else for(const [index,el] of fresh.entries())
              results.push({path:path+' / '+name,i:index,name:label(el),status:'revealed'});
          }
        }
        if(node.matches('.raWeek[aria-expanded=true]')) node.click();
        if(location.href!==url) {
          history.replaceState({},'',url);
          dispatchEvent(new PopStateEvent('popstate'));
        } else if(root()!==oldRoot && root()?.matches('dialog')) {
          root().dispatchEvent(new Event('cancel',{cancelable:true}));
        } else if(node.isConnected && node.tagName==='SELECT' && node.value!==old) {
          node.value=old;node.dispatchEvent(new Event('change',{bubbles:true}));
        } else if(node.isConnected && (node.matches('summary') || node.checked!==original)) node.click();
        await pause();
      } catch(e) {item.status='error';item.reason=String(e)}
    }
  }
  drill = new Set();
  await walk(initial,heading,1);
  if(header) await walk(document.querySelector('.workspace header'),'header',0);
  return {heading,over,clippedTabs,notes:[...captions],results};
}

async function audit(browser, base, {role,lang,width}) {
  const dir = join(output,role,lang,String(width));
  mkdirSync(dir,{recursive:true});
  const context = await browser.newContext({viewport:{width,height:width===390?844:900},locale:lang==='vi'?'vi-VN':'en-US',acceptDownloads:false});
  await context.route('**/*',route=>route.request().url().startsWith(base+'/') ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const clearDraft = {accept:false, prompts:0};
  page.on('dialog',async d=>{
    if(d.type()==='confirm' && ['Xóa tất cả vị trí và bản nháp của nhóm này?',
      'Clear all positions and the draft for this group?'].includes(d.message())) {
      clearDraft.prompts++;
      if(clearDraft.accept) return d.accept();
    } else errors.push(d.message());
    await d.dismiss();
  });
  const list = pages(role);
  if (process.env.AUDIT_JOURNEYS) {
    try {
      await journeys({page,base,dir,role,lang,width,list,errors,clearDraft});
      return list.length;
    } finally {await context.close()}
  }
  let count=0;
  for(const [i,key] of list.entries()) {
    for(const query of ['',...(extras[key]||[]).filter(q=>permitted(role,q))]) {
      const id = key+(query?'-'+query.replace(/\W/g,'_'):'');
      const saved=join(dir,id+'.json');
      if(process.env.AUDIT_RETRY && existsSync(saved)) {
        const prior=JSON.parse(readFileSync(saved));
        const refresh = (process.env.AUDIT_REFRESH || '').split(',').includes(key);
        if(!refresh && !prior.blocked && !prior.errors.length){
          if(!query) count++;
          continue;
        }
      }
      const result={role,lang,width,key,query};
      try {
        const home = base+'/overview?role='+role+'&lang='+lang;
        if(page.url().startsWith(base)) await page.evaluate(()=>localStorage.clear());
        await page.goto(query ? base+'/'+key+'?role='+role+'&lang='+lang+'&'+query : home);
        await page.waitForSelector('main h1');
        if(!query) {
          if(width===390) await page.locator('header .mobile').click();
          assert.equal(await page.locator('aside nav button').count(),list.length);
          await page.locator('aside nav button').nth(i).click();
          await page.waitForFunction(k=>(location.pathname.slice(1)||'overview')===k,key);
        }
        await page.evaluate(()=>document.fonts.ready);
        const info = await page.evaluate(()=>({
          role:document.querySelector('.roles').value,lang:document.documentElement.lang,
          mode:document.querySelector('.mode').value,active:[...document.querySelectorAll('aside nav button')].findIndex(b=>b.hasAttribute('aria-current')),
          main:document.querySelector('main h1').innerText, dialog:document.querySelector('dialog[open]')?.ariaLabel
        }));
        result.view=info;
        assert.equal(info.mode,'sample');assert.equal(info.role,role);assert.equal(info.lang,lang);assert.equal(info.active,i);
        assert.ok(info.main);
        if(query.startsWith('modal=')&&!info.dialog) throw Error('No modal for this record');
        await page.screenshot({path:join(dir,id+'.jpg'),type:'jpeg',quality:74,fullPage:true,animations:'disabled'});
        Object.assign(result,await page.evaluate(inspect,{header:key==='overview'&&!query}));
        if(!query) count++;
      } catch(e) {result.blocked=e.message.slice(0,240)}
      result.errors=errors.splice(0);
      writeFileSync(saved,JSON.stringify(result));
    }
  }
  await context.close();
  console.log(role,lang,width,count+'/'+list.length);
  return count;
}

test(process.env.AUDIT_JOURNEYS ? 'TC1 Follow sample journeys and reopen dialogs' :
  'TC1 Sample accounts open their permitted screens and record interactions', {timeout:1800000},async()=>{
  assert.ok(existsSync(join(dist,'index.html')),'Run npm run build first');
  assert.ok(!resolve(output).startsWith(process.cwd()+'/'),'Keep evidence outside the repo');
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.AUDIT_CHROME});
    const jobs = roles.flatMap(role=>['vi','en'].flatMap(lang=>[1440,390].map(width=>({role,lang,width}))));
    const totals = [];
    await Promise.all(Array.from({length:process.env.AUDIT_MONTHLY ? 2 : 4},async()=>{
      while(jobs.length) totals.push(await audit(browser,'http://127.0.0.1:'+server.address().port,jobs.shift()));
    }));
    assert.equal(totals.length,32);
    if (!process.env.AUDIT_JOURNEYS) assert.equal(totals.reduce((a,b)=>a+b,0),368);
  } finally {await browser?.close();server.close()}
});
