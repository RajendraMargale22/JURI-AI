const assert = require('node:assert/strict');
const { test } = require('node:test');
const testApi = require('./testApi.cjs');

test('admin password login, profile restore and dashboard work with bearer auth alone', async t => {
  const { login, request, db } = await testApi(t);
  const result = await login();
  assert.equal(result.status, 200);
  assert.match(result.headers.get('set-cookie'), /HttpOnly/);
  const { user, token } = await result.json();
  assert.equal(user.role, 'admin');
  assert.equal(user.password, undefined);
  assert.ok(token);
  assert.equal((await request('/auth/profile', { token })).status, 200);
  assert.equal((await request('/admin/dashboard', { token })).status, 200);
  db.user.sessionVersion++;
  assert.equal((await request('/admin/dashboard', { token })).status, 401);
});

test('failed login, locked account, suspension and non-admin sessions never grant admin access', async t => {
  const { request, login, db, email, password } = await testApi(t);
  const failed = await request('/auth/login', { body: { email, password: password.trim() } });
  assert.equal(failed.status, 401);
  assert.equal(failed.headers.get('set-cookie'), null);
  assert.ok(Array.isArray(db.lastUpdate));
  db.user.loginFailures = 5;
  db.user.lastLoginFailure = new Date();
  assert.equal((await login()).status, 429);
  db.user.lastLoginFailure = new Date(0);
  db.user.accountStatus = 'suspended';
  assert.equal((await login()).status, 401);
  db.user.accountStatus = 'active';
  db.user.role = 'user';
  const { token } = await (await login()).json();
  assert.ok(token);
  assert.equal((await request('/admin/dashboard', { token })).status, 403);
});

test('unavailable database returns a retryable response and recovers', async t => {
  const { db, login } = await testApi(t);
  db.ready = false;
  const response = await login();
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('retry-after'), '5');
  assert.equal((await response.json()).stack, undefined);
  db.ready = true;
  assert.equal((await login()).status, 200);
});

test('an administrator cannot disable their own access', async t => {
  const { request, login, db } = await testApi(t);
  const { token } = await (await login()).json();
  const path = '/admin/users/' + db.user._id;
  for (const [suffix, body] of [['/status', { status: 'suspended' }], ['', { role: 'user' }], ['/suspend', {}]]) {
    const response = await request(path + suffix, { method: 'PUT', token, body });
    assert.equal(response.status, 400);
  }
  assert.equal((await request(path, { method: 'DELETE', token })).status, 400);
});

test('Google sign-in respects the admin account link', async t => {
  const { db, email, request, settings } = await testApi(t);
  settings.socialLoginEnabled = true;
  t.mock.method(require('../src/utils/firebaseAdmin'), 'verifyFirebaseIdToken', async () => ({
    uid: 'test-google-id', email, email_verified: true, firebase: { sign_in_provider: 'google.com' }
  }));
  const google = () => request('/auth/google', { body: { idToken: 'test-id-token' } });
  assert.equal((await google()).status, 403);
  assert.equal(db.user.firebaseUid, undefined);
  db.user.firebaseUid = 'test-google-id';
  assert.equal((await google()).status, 200);
});

test('a login code must be confirmed before a session is issued', async t => {
  const { login, db, settings, request } = await testApi(t);
  settings.twoFactorEnabled = true;
  const first = await (await login()).json();
  assert.equal(first.token, undefined);
  assert.equal(first.requiresTwoFactor, true);
  const result = await request('/auth/verify-2fa', {
    body: { twoFactorToken: first.twoFactorToken, code: db.mail.data.code }
  });
  assert.equal(result.status, 200);
  const authenticated = await result.json();
  assert.equal(authenticated.user.role, 'admin');
  assert.equal((await request('/admin/dashboard', { token: authenticated.token })).status, 200);
});

test('template arrays survive the API response envelope', async t => {
  const { request, login } = await testApi(t);
  const Template = require('../src/models/Template').default;
  t.mock.method(Template, 'find', () => ({ populate: () => ({ sort: async () => [{ title: 'Example' }] }) }));
  const { token } = await (await login()).json();
  const res = await request('/admin/templates', { token });
  assert.deepEqual((await res.json()).data, [{ title: 'Example' }]);
});

test('sign-out revokes only this login, even with simultaneous sessions', async t => {
  const { login, request, settings } = await testApi(t);
  const { token } = await (await login()).json();
  const second = await (await login()).json();
  assert.notEqual(token, second.token);
  assert.equal((await request('/auth/logout', { token, method: 'POST' })).status, 200);
  assert.equal((await request('/admin/dashboard', { token })).status, 401);
  assert.equal((await request('/admin/dashboard', { token: second.token })).status, 200);
  settings.twoFactorEnabled = true;
  assert.equal((await request('/admin/dashboard', { token: second.token })).status, 401);
});

test('password reset clears the lockout, revokes old sessions and supports a fresh admin login', async t => {
  const { db, login, request, email } = await testApi(t);
  const old = await (await login()).json();
  db.user.loginFailures = 5;
  db.user.lastLoginFailure = new Date();
  const forgot = await request('/auth/forgot-password', { body: { email } });
  assert.equal(forgot.status, 200);
  assert.equal((await forgot.json()).resetUrl, undefined);
  const token = new URL(db.mail.data.resetUrl).hash.slice(1);
  const password = 'New-' + require('node:crypto').randomBytes(16).toString('hex') + '8';
  const reset = () => request('/auth/reset-password', { body: { token, password } });
  assert.equal((await reset()).status, 200);
  assert.equal((await reset()).status, 400);
  assert.equal((await request('/admin/dashboard', { token: old.token })).status, 401);
  const fresh = await request('/auth/login', { body: { email, password } });
  assert.equal(fresh.status, 200);
  assert.equal((await fresh.json()).user.role, 'admin');
});

test('mail service outage is reported without issuing a reset or exposing account membership', async t => {
  const { db, request, email } = await testApi(t);
  db.mailUnavailable = true;
  db.user.resetPasswordToken = 'previous-token-hash';
  for (const address of [email, 'other@example.org']) {
    const res = await request('/auth/forgot-password', { body: { email: address } });
    assert.equal(res.status, 503);
    const data = await res.json();
    assert.equal(data.success, false);
    assert.match(data.message, /temporarily unavailable/);
    assert.equal(data.resetUrl, undefined);
  }
  assert.equal(db.mail, undefined);
  assert.equal(db.lastUpdate, undefined);
  assert.equal(db.user.resetPasswordToken, 'previous-token-hash');
});

test('a failed resend restores the previous link and discards the undelivered one', async t => {
  const { db, request, email } = await testApi(t);
  const forgot = () => request('/auth/forgot-password', { body: { email } });
  assert.equal((await forgot()).status, 200);
  const previous = db.user.resetPasswordToken;
  const expiry = db.user.resetPasswordExpire;
  assert.ok(previous);
  const mailer = require('../src/utils/emailService');
  mailer.sendEmail.mock.mockImplementation(async () => {
    db.mailUnavailable = true;
    throw new Error('Private mail server details');
  });
  const result = await forgot();
  assert.equal(result.status, 503);
  assert.doesNotMatch(await result.text(), /Private mail server details/);
  assert.equal(db.user.resetPasswordToken, previous);
  assert.equal(db.user.resetPasswordExpire.getTime(), expiry.getTime());
});

test('a rejected delivery cannot erase a newer reset request', async t => {
  const { db, request, email } = await testApi(t);
  const mailer = require('../src/utils/emailService');
  mailer.sendEmail.mock.mockImplementation(async () => {
    db.user.resetPasswordToken = 'newer-token-hash';
    throw new Error('Recipient declined');
  });
  const result = await request('/auth/forgot-password', { body: { email } });
  const unknown = await request('/auth/forgot-password', { body: { email: 'other@example.org' } });
  assert.equal(result.status, unknown.status);
  assert.equal((await result.json()).message, (await unknown.json()).message);
  assert.equal(db.user.resetPasswordToken, 'newer-token-hash');
});
