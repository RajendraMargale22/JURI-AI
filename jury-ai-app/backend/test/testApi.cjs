const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const mongoose = require('mongoose');

// Use real Mongoose documents, password hooks and HTTP middleware. Only storage
// and outgoing messages are replaced. The test server never connects to Atlas.
module.exports = async function testApi(t, root = '../src') {
  process.env.DOTENV_CONFIG_PATH = '.env.test-disabled';
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const app = require(root + '/server').default;
  const model = name => require(root + '/models/' + name).default;
  const User = model('User');
  const settings = {};
  const revoked = new Set();
  t.mock.method(model('RevokedSession').collection, 'findOne', async filter =>
    revoked.has(filter._id) ? { _id: filter._id } : null);
  t.mock.method(model('RevokedSession').collection, 'updateOne', async filter => {
    revoked.add(filter._id);
    return { acknowledged: true, modifiedCount: 1 };
  });
  const email = 'test-admin@example.org';
  const password = ' Test-' + randomBytes(12).toString('hex') + '1 ';
  const db = { ready: true };
  Object.defineProperty(mongoose.connection, 'readyState', { configurable: true, get: () => db.ready ? 1 : 0 });
  t.after(() => { delete mongoose.connection.readyState; });
  t.mock.method(model('SystemSettings').collection, 'findOne', async () => ({ settings }));
  t.mock.method(User.collection, 'insertOne', async doc => {
    db.user = doc;
    return { acknowledged: true, insertedId: doc._id };
  });
  await User.create({ name: 'Test Admin', email, password, role: 'admin', isEmailVerified: true });
  t.mock.method(User.collection, 'findOne', async filter => {
    if (filter.email && filter.email !== email) return null;
    if (filter._id && !db.user._id.equals(filter._id)) return null;
    return { ...db.user };
  });
  t.mock.method(User.collection, 'updateOne', async (_filter, update) => {
    if (_filter.resetPasswordToken && _filter.resetPasswordToken !== db.user.resetPasswordToken) {
      return { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
    }
    db.lastUpdate = update;
    if (!Array.isArray(update)) {
      Object.assign(db.user, update.$set);
      for (const key of Object.keys(update.$unset || {})) delete db.user[key];
      for (const [key, value] of Object.entries(update.$inc || {})) db.user[key] = (db.user[key] || 0) + value;
    }
    return { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
  });
  for (const name of ['User', 'Chat', 'Template', 'Document']) {
    t.mock.method(model(name).collection, 'countDocuments', async () => 0);
    t.mock.method(model(name).collection, 'find', () => ({ toArray: async () => [] }));
  }
  const mailer = require(root + '/utils/emailService');
  t.mock.method(mailer, 'verifyEmailConfig', async () => !db.mailUnavailable);
  t.mock.method(mailer, 'sendEmail', async options => { db.mail = options; });
  let challenge;
  t.mock.method(model('TwoFactorChallenge').collection, 'insertOne', async doc => {
    challenge = doc;
    return { acknowledged: true, insertedId: doc._id };
  });
  t.mock.method(model('TwoFactorChallenge').collection, 'findOneAndDelete', async filter => {
    if (!challenge || filter.tokenHash !== challenge.tokenHash || filter.codeHash !== challenge.codeHash) return null;
    const found = challenge;
    challenge = undefined;
    return found;
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port;
  const request = (path, { token, body, method, origin = 'http://localhost:3000' } = {}) =>
    fetch(url + '/api' + path, {
      method: method || (body ? 'POST' : 'GET'),
      headers: {
        Origin: origin, 'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {})
      },
      body: body && JSON.stringify(body)
    });
  const login = () => request('/auth/login', { body: { email: email.toUpperCase(), password } });
  return { db, settings, email, password, url, request, login, User };
};
