import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import testApi from '../../backend/test/testApi.cjs';

test('screen an agreement through the authenticated API and review evidence', {
  timeout: 300000, skip: !process.env.JURY_REVIEW_TEST
}, async t => {
  const origin = 'http://127.0.0.1:31982';
  process.env.CLIENT_URL = origin;
  process.env.FRONTEND_URL = origin;
  const key = randomBytes(32).toString('hex');
  const host = 'http://127.0.0.1:31983';
  process.env.CONTRACT_REVIEW_API_KEY = key;
  process.env.CONTRACT_REVIEW_URL = host;
  const python = process.env.REVIEW_PYTHON || path.resolve('../../.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  const child = spawn(python, ['-B','-m','uvicorn','main:app','--host','127.0.0.1','--port','31983'], {
    cwd: '../../contract-review-backend', windowsHide: true, stdio: 'inherit',
    env: {...process.env, CONTRACT_REVIEW_API_KEYS: key}
  });
  t.after(() => child.kill());
  for (let i=0;i<120;i++) {
    if (child.exitCode !== null) assert.fail('Contract server exited');
    const res = await fetch(host+'/health').catch(() => null);
    if (res?.ok && (await res.json()).data?.engine?.startsWith('2.1')) break;
    if (i===119) assert.fail('Contract server unavailable');
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  const { url, email, password } = await testApi(t, '../dist');
  process.env.REACT_APP_API_URL = url + '/api/';
  const vite = await createServer({ mode:'test',cacheDir:'node_modules/.vite-review-test',server:{host:'127.0.0.1',port:31982,strictPort:true,open:false} });
  t.after(() => vite.close());
  await vite.listen();
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless:true });
  t.after(() => browser.close());
  const page = await browser.newPage({viewport:{width:1360,height:940}});
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', e => {errors.push(e.message); console.error(e.message);});
  const shot = async name => {
    if (process.env.JURY_REVIEW_SCREENSHOTS) await page.screenshot({path:path.join(process.env.JURY_REVIEW_SCREENSHOTS,name+'.png')});
  };
  await page.route('https://api.rss2json.com/**', r=>r.fulfill({json:{items:[]}}));
  await page.goto(origin+'/', { waitUntil:'domcontentloaded' });
  await page.locator('.home-case').waitFor();
  await shot('home');
  await page.getByRole('button',{name:'Provider',exact:true}).click();
  assert.match(await page.locator('.case-total').innerText(),/0$/);
  for (const [path,locator] of [['register','.auth-modal-form h3'],['forgot-password','#email'],['reset-password','.auth-header'],['verify-email','.verify-card']]) {
    await page.goto(origin+'/'+path, {waitUntil:'domcontentloaded'});
    await page.locator(locator).waitFor();
    await page.waitForTimeout(450);
    await shot(path);
  }
  await page.goto(origin+'/login', {waitUntil:'domcontentloaded'});
  const form = page.locator('.auth-modal-form');
  await form.waitFor();
  await page.waitForTimeout(450);
  await shot('sign-in');
  await form.locator('input[type=email]').fill(email);
  await form.locator('input[type=password]').fill(password);
  await form.locator('button[type=submit]').click();
  await page.waitForURL(origin+'/admin');
  await page.getByText('Dashboard Overview').waitFor();
  await page.locator('.Toastify__toast').first().waitFor({state:'hidden'});
  await shot('admin');
  await page.setViewportSize({width:390,height:844});
  await page.getByTitle('Toggle Sidebar').click();
  await page.getByTitle('Toggle Sidebar').click();
  await page.locator('nav a[href="/admin/users"]').click();
  await page.waitForURL(origin+'/admin/users');
  await page.waitForTimeout(300);
  await shot('admin-mobile');
  await page.setViewportSize({width:1360,height:940});
  await page.goto(origin+'/contract-review', {waitUntil:'domcontentloaded'});
  await page.getByText('Try an example').waitFor();
  await shot('editor');
  await page.getByText('Try an example').click();
  const run = page.getByRole('button',{name:'Analyze contract'});
  const analyze = async () => {
    const response = page.waitForResponse(r => r.url().endsWith('/contract-review/analyze') && r.request().method()==='POST');
    await run.click();
    const res = await response;
    assert.equal(res.status(),200);
    await page.locator('.cr-report').waitFor();
  };
  await analyze();
  await page.getByText(/60 days after/).first().waitFor();
  await page.locator('.cr-report').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
  await shot('results');
  await page.locator('.cr-refs button').first().click();
  await page.locator('.cr-search input').fill('renewal');
  assert.ok(await page.locator('.cr-row').count());
  await page.getByRole('button',{name:'Clear',exact:true}).click();
  await page.locator('#cr-input').fill('1. Your role is analyst.\n2. The company owns all inventions on your own time, even if unrelated to your duties.\n3. If you resign within 30 months you must repay all training costs.');
  await analyze();
  await page.getByText(/2 of 3 sections flagged/).waitFor();
  assert.match(await page.locator('.cr-coverage').innerText(), /IP ownership/i);
  await page.locator('.cr-counts').getByRole('button',{name:/needs review/i}).click();
  assert.equal(await page.locator('.cr-row').count(),1);
  assert.match(await page.locator('.cr-row').innerText(), /Your role is analyst/);
  await page.locator('.cr-tabs').getByText('Findings').click();
  assert.equal(await page.locator('.cr-row').count(),2);
  await page.getByRole('button',{name:'Clear',exact:true}).click();
  await page.locator('input[type=file]').setInputFiles('../../contract-review-samples/Archive-A.txt');
  await analyze();
  await page.getByText(/76,800/).first().waitFor();
  await page.setViewportSize({width:390,height:844});
  await page.locator('.cr-report').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
  await shot('mobile');
  for (const name of ['Overview','By topic','Findings','All clauses']) {
    await page.locator('.cr-tabs').getByText(name,{exact:true}).click();
    assert.ok(await page.locator('.cr-work').evaluate(e=>e.scrollWidth <= e.clientWidth+1),name);
  }
  await page.setViewportSize({width:1360,height:940});
  await page.getByText('Set as comparison draft').click();
  await page.locator('input[type=file]').setInputFiles('../../contract-review-samples/Archive-B.txt');
  await analyze();
  await page.getByText(/changed section/).waitFor();
  const comparison = page.locator('.revision');
  assert.match(await comparison.innerText(),/70.*40/);
  await comparison.locator('summary').first().click();
  await comparison.evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  assert.deepEqual(await comparison.locator('mark').allTextContents(),['Customer.','Provider.']);
  await shot('comparison');
  await page.locator('.cr-tabs').getByText('Findings').click();
  await page.getByText('Add to brief').first().click();
  await page.getByText('View in my brief').first().click();
  await page.getByLabel('Your question or note').fill('What does this exception cover?');
  await page.getByLabel('Discussed').check();
  await shot('brief');
  const download=page.waitForEvent('download');
  await page.getByText('Download brief').click();
  const file=await download;
  assert.match(file.suggestedFilename(),/brief.txt/);
  const fs = await import('node:fs/promises');
  const brief=await fs.readFile(await file.path(),'utf8');
  assert.match(brief,/What does this exception cover/);
  assert.doesNotMatch(brief,/The parties will first attempt/);
  await page.getByText('Draft in AI chat').click();
  await page.getByLabel('Question',{exact:true}).waitFor();
  assert.match(await page.getByLabel('Question',{exact:true}).inputValue(), /What does this exception cover/);
  await shot('chat');
  await page.route('**/ask/',r=>r.fulfill({headers:{'access-control-allow-origin':origin},json:{answer:'Test response for the draft.', sources:[]}}));
  await page.getByLabel('Send question').click();
  await page.getByText('Test response for the draft.').waitFor();
  await page.locator('#site-links a[href="/brief"]').click();
  await page.locator('#site-links a[href="/chat"]').click();
  await page.getByText('Test response for the draft.').waitFor();
  await page.route('**/api/templates**',route=>route.fulfill({json:route.request().url().includes('categories') ?
    ['Business'] : {templates:[{_id:'sample',category:'Business',downloads:12,title:'Service agreement',content:'Sample contract terms',updatedAt:'2026-09-10',description:'A starting point for a professional services agreement.'}]}}));
  await page.route('**/api/lawyers/**',route=>route.fulfill({json:{lawyers:['Test One','Test Two'].map((name,i)=>({
    id:String(i),name,city:'Pune',languages:['English'],specialization:['Contracts'],consultationFee:1000+i*500,
    verificationStatus:'verified',verified:true,experience:i+3
  }))}}));
  await page.route('**/api/consultations**',route=>route.fulfill({json:{requests:[]}}));
  await page.locator('#site-links a[href="/templates"]').click();
  await page.getByText('Service agreement',{exact:true}).waitFor();
  await shot('templates');
  await page.getByText('Preview',{exact:true}).click();
  await page.getByText('Sample contract terms').waitFor();
  page.once('dialog', d=>d.accept());
  await page.getByText('Open text in review').click();
  assert.equal(await page.locator('#cr-input').inputValue(),'Sample contract terms');
  await page.locator('#site-links a[href="/lawyers"]').click();
  await page.getByLabel('Compare',{exact:true}).first().check();
  await page.getByLabel('Compare',{exact:true}).last().check();
  await page.getByText('Compare profiles · 2/3').waitFor();
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await shot('lawyers');
  await page.setViewportSize({width:390,height:844});
  for (const route of ['/','/lawyers','/chat','/templates','/brief','/contract-review']) {
    await page.getByLabel('Main menu').click();
    await page.locator('#site-links a[href="'+route+'"]').click();
    await page.waitForURL(origin+route);
    await page.waitForTimeout(250);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'overflow on '+route);
    if(route==='/') await shot('mobile-home');
  }
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#cr-input').waitFor();
  assert.equal(await page.locator('.cr-report').count(),0);
  assert.deepEqual(errors,[]);
});
