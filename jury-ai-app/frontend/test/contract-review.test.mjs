import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import testApi from '../../backend/test/testApi.cjs';

test('screen an agreement through the authenticated API and review evidence', {
  timeout: 180000, skip: !process.env.JURY_REVIEW_TEST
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
  await page.goto(origin+'/login', {waitUntil:'domcontentloaded'});
  const form = page.locator('.auth-modal-form');
  await form.locator('input[type=email]').fill(email);
  await form.locator('input[type=password]').fill(password);
  await form.locator('button[type=submit]').click();
  await page.waitForURL(origin+'/admin');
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
  assert.deepEqual(errors,[]);
});
