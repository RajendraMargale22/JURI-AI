import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

test('reset errors remain readable and auto-dismiss in both motion modes', {timeout: 90000}, async t => {
  process.env.REACT_APP_API_URL = '/api';
  const vite = await createServer({
    mode: 'test', cacheDir: 'node_modules/.vite-notification-test',
    server: { host: '127.0.0.1', port: 0, open: false, hmr: false }
  });
  t.after(() => vite.close());
  await vite.listen();
  const origin = 'http://127.0.0.1:' + vite.httpServer.address().port;
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  t.after(() => browser.close());
  for (const reducedMotion of ['reduce', 'no-preference']) {
    await t.test(reducedMotion, async ctx => {
      const page = await browser.newPage({reducedMotion, serviceWorkers:'block'});
      ctx.after(() => page.close());
      const message = 'Test mail service unavailable';
      let requests = 0;
      await page.route('**/*', route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === '/api/auth/forgot-password' && request.method() === 'POST') {
          requests++;
          return route.fulfill({status:503, json:{message}});
        }
        if (url.pathname.startsWith('/api/') || request.method() !== 'GET') return route.abort();
        return route.continue();
      });
      await page.goto(origin + '/forgot-password');
      await page.getByLabel('Email Address').fill('demo@example.test');
      await page.getByRole('button', {name:'Send Reset Link'}).click();
      const alert = page.getByRole('alert').filter({hasText:message});
      await alert.waitFor({state:'visible',timeout:5000});
      assert.equal(requests, 1);
      const timer = alert.locator('.Toastify__progress-bar--animated');
      const settings = await timer.evaluate(el => ({
        duration: getComputedStyle(el).animationDuration,
        visible: getComputedStyle(el).visibility
      }), undefined, {timeout:1500});
      assert.equal(settings.duration, '4s');
      assert.equal(settings.visible, reducedMotion === 'reduce' ? 'hidden' : 'visible');
      // Observe the real lifetime. A toast that flashes for a frame is a failure.
      const start = performance.now();
      await alert.waitFor({state:'detached', timeout:8500});
      assert.ok(performance.now() - start >= 3500, 'Alert disappeared early');
    });
  }
});
