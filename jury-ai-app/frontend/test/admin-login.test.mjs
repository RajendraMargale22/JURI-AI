import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import testApi from '../../backend/test/testApi.cjs';

test('admin signs in, refreshes and navigates all admin sections', { timeout: 90000 }, async t => {
  const port = 31980;
  const origin = 'http://127.0.0.1:' + port;
  process.env.CLIENT_URL = origin;
  process.env.FRONTEND_URL = origin;
  const { url, email, password, db, settings } = await testApi(t, '../dist');
  process.env.REACT_APP_API_URL = url + '/api/';
  const vite = await createServer({
    mode: 'test',
    server: { host: '127.0.0.1', port, strictPort: true, open: false }
  });
  t.after(() => vite.close());
  await vite.listen();
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  const adminRequests = [];
  page.on('pageerror', error => errors.push(error.name));
  page.on('response', res => {
    if (res.url().startsWith(url + '/api/admin/')) {
      const path = new URL(res.url()).pathname;
      adminRequests.push(path);
      if (!res.ok() || !res.request().headers().authorization) errors.push([path, res.status()]);
    }
  });

  // Reproduce a slow restore from an expired session racing with a new sign-in.
  await page.addInitScript(() => {
    if (!localStorage.getItem('token')) localStorage.setItem('token', 'expired-test-session');
  });
  let release;
  const delayed = new Promise(resolve => { release = resolve; });
  await page.route('**/auth/profile', async route => {
    if (route.request().headers().authorization === 'Bearer expired-test-session') {
      await delayed;
      return route.fulfill({ status: 401, json: { message: 'Session expired' } });
    }
    return route.continue();
  });
  await page.goto(origin + '/login');
  const form = page.locator('.auth-modal-form');
  await form.locator('input[type=email]').fill(email);
  await form.locator('input[type=password]').fill(password);
  await form.locator('button[type=submit]').click();
  await page.waitForURL(origin + '/admin');
  await page.getByText('Dashboard Overview').waitFor();
  release();
  await page.waitForLoadState('networkidle');
  await page.context().clearCookies();
  await page.reload();
  await page.getByText('Dashboard Overview').waitFor();

  // The test API starts with empty lists. Keep its auth checks and supply sample rows.
  const createdAt = '2026-06-23T12:00:00';
  const person = { _id: '1', username: 'Test Admin', email, createdAt };
  const tables = {
    users: {
      headings: ['User', 'Role', 'Status', 'Verified', 'Created', 'Last Login', 'Actions'],
      row: { ...person, role: 'admin', status: 'active', isVerified: true }
    },
    lawyers: {
      headings: ['Lawyer', 'License', 'Experience', 'Specializations', 'Status', 'Applied', 'Actions'],
      row: { ...person, username: 'Test Lawyer', experience: 5, specializations: ['Employment'] }
    },
    templates: {
      headings: ['Template', 'Category', 'Status', 'Downloads', 'Created By', 'Created', 'Actions'],
      row: { _id: '2', title: 'Shipping Policy', description: 'Delivery terms', createdAt,
        category: 'Sales Documents and Forms', isActive: true, downloads: 4, createdBy: 'System' }
    }
  };
  await page.route(/\/api\/admin\/(users|lawyers|templates)(\?|$)/, async route => {
    const response = await route.fetch();
    if (!response.ok()) return route.fulfill({ response });
    const section = new URL(route.request().url()).pathname.split('/').pop();
    const rows = [tables[section].row];
    const data = section === 'templates' ? rows : { [section]: rows, totalPages: 1 };
    await route.fulfill({ response, json: { success: true, data, ...(!Array.isArray(data) && data) } });
  });
  for (const section of ['users', 'lawyers', 'templates', 'settings']) {
    const loaded = page.waitForResponse(res => res.url().startsWith(url + '/api/admin/' + section));
    await page.locator('nav a[href="/admin/' + section + '"]').click();
    await loaded;
    if (!tables[section]) continue;
    const table = page.locator('.admin-space table.table-hover');
    await table.locator('tbody tr').first().waitFor();
    assert.deepEqual(await table.getByRole('columnheader').allTextContents(), tables[section].headings);
    await table.getByText('23 Jun 2026', { exact: true }).waitFor();
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const bounds = await table.evaluate(el => Array.from(el.rows, row =>
        Array.from(row.cells, cell => {
          const { left, right } = cell.getBoundingClientRect();
          return [left, right];
        })
      ));
      for (const cells of bounds.slice(1)) {
        assert.deepEqual(cells, bounds[0], section + ' columns at ' + width + 'px');
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  assert.ok(adminRequests.includes('/api/admin/dashboard'));
  assert.deepEqual(errors, []);

  // Simulate the mailbox without sending any email or displaying the reset link.
  const recovery = await browser.newPage();
  await recovery.goto(origin + '/forgot-password');
  const emailField = recovery.getByLabel('Email Address');
  await emailField.fill(email);
  for (const focused of [true, false]) {
    if (!focused) await emailField.blur();
    const styles = await emailField.evaluate(input => {
      const css = getComputedStyle(input);
      return [css.colorScheme, css.color, css.backgroundColor];
    });
    assert.deepEqual(styles, ['light', 'rgb(23, 32, 51)', focused ? 'rgb(255, 255, 255)' : 'rgb(248, 250, 255)']);
  }
  db.mailUnavailable = true;
  const unavailable = recovery.waitForResponse(url + '/api/auth/forgot-password');
  await recovery.locator('button[type=submit]').click();
  assert.equal((await unavailable).status(), 503);
  await recovery.getByText(/Password reset email is temporarily unavailable/).waitFor();
  assert.equal(await emailField.inputValue(), email);
  assert.equal(db.mail, undefined);
  db.mailUnavailable = false;
  const sent = recovery.waitForResponse(url + '/api/auth/forgot-password');
  await recovery.locator('button[type=submit]').click();
  assert.equal((await sent).status(), 200);
  const newPassword = password.trim() + '9';
  await recovery.goto(db.mail.data.resetUrl);
  await recovery.locator('#password').fill(newPassword);
  await recovery.locator('#confirmPassword').fill(newPassword);
  await recovery.locator('button[type=submit]').click();
  await recovery.waitForURL(origin + '/login');
  settings.twoFactorEnabled = true;
  const signIn = recovery.locator('.auth-modal-form');
  await signIn.locator('input[type=email]').fill(email);
  await signIn.locator('input[type=password]').fill(newPassword);
  await signIn.locator('button[type=submit]').click();
  const code = signIn.getByPlaceholder('Enter 2FA code');
  await code.waitFor();
  await code.fill(db.mail.data.code);
  await code.press('Enter');
  await recovery.waitForURL(origin + '/admin');
  await recovery.getByText('Dashboard Overview').waitFor();
});
