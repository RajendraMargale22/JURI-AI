const assert = require('node:assert/strict');
const { test } = require('node:test');

const User = require('../src/models/User').default;
const { register } = require('../src/controllers/authController');
const { auth, canPublishLegalContent } = require('../src/middleware/auth');
const settings = require('../src/utils/systemSettings');

function response() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    cookie() {},
    json(payload) { this.payload = payload; return this; }
  };
}

test('public signup assigns the baseline role', async t => {
  t.mock.method(settings, 'getMergedSystemSettings', async () => ({ emailVerificationRequired: false }));
  t.mock.method(User, 'findOne', async () => null);
  t.mock.method(User, 'create', async fields => ({ ...fields, _id: '507f1f77bcf86cd799439011', sessionVersion: 0 }));
  t.mock.method(User, 'updateOne', async () => ({ modifiedCount: 1 }));
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex');
  t.after(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  const res = response();
  await register({ body: { name: 'Test User', email: 'user@example.org', password: 'TestAccount123', role: 'lawyer' } }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(res.payload.user.role, 'user');
  assert.equal(typeof res.payload.token, 'string');
});

test('authentication reports a service outage without assigning an identity', async () => {
  const req = { header: () => 'Bearer unavailable-session', cookies: {} };
  const res = response();
  await auth(req, res, () => assert.fail('Unauthenticated request reached a protected handler'));
  assert.equal(res.statusCode, 503);
  assert.equal(req.user, undefined);
});

test('only administrators and approved lawyers can publish', () => {
  assert.equal(canPublishLegalContent({ role: 'admin' }), true);
  assert.equal(canPublishLegalContent({ role: 'lawyer', lawyerVerificationStatus: 'verified' }), true);
  assert.equal(canPublishLegalContent({ role: 'lawyer', lawyerVerificationStatus: 'pending' }), false);
  assert.equal(canPublishLegalContent({ role: 'user', lawyerVerificationStatus: 'verified' }), false);
});
