// Needs a local MongoDB. Uses its own database, which is dropped before and after the run.
process.env.PORT = '3999';
process.env.DB_URL = 'mongodb://localhost:27017/battle-royal-test';
process.env.TOKEN_SECRET = 'test-secret';

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const mongoose = require('mongoose');

const base = `http://localhost:${process.env.PORT}`;
const credentials = { email: 'arya@example.com', password: 'needle-123' };
let token;

const post = (path, body) =>
  fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
const get = (path, headers = { 'x-access-token': token }) => fetch(base + path, { headers });

before(async () => {
  require('../server');
  const Battle = require('../models/battle').default;
  const User = require('../models/user').default;
  await mongoose.connection.asPromise();
  await mongoose.connection.dropDatabase();
  await User.init();
  await Battle.create([
    { name: 'A', attacker_king: 'Robb', defender_king: 'Joffrey', location: 'X', region: 'R',
      attacker_outcome: 'loss', battle_type: 'siege', defender_size: 100 },
    { name: 'B', attacker_king: 'Robb', defender_king: 'Joffrey', location: 'Y', region: 'R',
      attacker_outcome: 'win', battle_type: 'ambush', defender_size: 300 },
    { name: 'C', attacker_king: 'Joffrey', defender_king: 'Balon', location: '', region: 'S',
      attacker_outcome: 'win', battle_type: 'siege', defender_size: 200 }
  ]);

  assert.strictEqual((await post('/user/', { ...credentials, name: 'Arya' })).status, 200);
  const login = await post('/user/login', credentials);
  assert.strictEqual(login.status, 200);
  token = (await login.json()).token;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('api requires a token', async () => {
  assert.strictEqual((await get('/api/count', {})).status, 403);
});

test('count and list', async () => {
  assert.deepStrictEqual(await (await get('/api/count')).json(), { total: 3 });
  assert.deepStrictEqual(await (await get('/api/list')).json(), ['X', 'Y']);
});

test('search matches king on either side and combines filters', async () => {
  const names = async (qs) => (await (await get(`/api/search?${qs}`)).json()).map((b) => b.name).sort();
  assert.deepStrictEqual(await names('king=Joffrey'), ['A', 'B', 'C']);
  assert.deepStrictEqual(await names('king=Joffrey&battle_type=siege'), ['A', 'C']);
});

test('stats', async () => {
  const stats = await (await get('/api/stats')).json();
  assert.strictEqual(stats.most_active.attacker_king, 'Robb');
  assert.deepStrictEqual(stats.attacker_outcome, { win: 2, loss: 1 });
  assert.deepStrictEqual(stats.defender_size, { min: 100, max: 300, avg: 200 });
});

test('user list requires a token and hides passwords', async () => {
  assert.strictEqual((await get('/user/', {})).status, 403);
  const users = await (await get('/user/')).json();
  assert.strictEqual(users[0].email, credentials.email);
  assert.ok(!('password' in users[0]));
});

test('refuses to start without TOKEN_SECRET', () => {
  const env = { ...process.env, TOKEN_SECRET: '' };
  const run = spawnSync(process.execPath, [require.resolve('../utils/token-generator')], { env, encoding: 'utf8' });
  assert.notStrictEqual(run.status, 0);
  assert.match(run.stderr, /TOKEN_SECRET environment variable is required/);
});

test('rejects query operators and unknown fields', async () => {
  assert.strictEqual((await get('/api/search?$where=true')).status, 400);
  assert.strictEqual((await get('/api/search?nope=1')).status, 400);
  assert.strictEqual((await get('/api/search?name=A&name=B')).status, 400);
  assert.strictEqual((await post('/user/login', { ...credentials, email: { $ne: null } })).status, 400);
  assert.strictEqual((await post('/user/login')).status, 400);
});

test('errors return generic JSON without a stack trace', async () => {
  const res = await fetch(base + '/user/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{bad json'
  });
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(await res.json(), { error: 'Something failed!' });
});

test('failed login returns 401', async () => {
  assert.strictEqual((await post('/user/login', { ...credentials, password: 'wrong' })).status, 401);
  assert.strictEqual((await post('/user/login', { ...credentials, email: 'nobody@example.com' })).status, 401);
});

test('invalid token returns 401', async () => {
  assert.strictEqual((await get('/api/count', { 'x-access-token': 'bad' })).status, 401);
});

test('search without params returns every battle', async () => {
  assert.strictEqual((await (await get('/api/search')).json()).length, 3);
});

test('stats counts outcomes by value and handles missing ones', async () => {
  const Battle = require('../models/battle').default;
  await Battle.deleteMany({ attacker_outcome: 'win' });
  assert.deepStrictEqual((await (await get('/api/stats')).json()).attacker_outcome, { win: 0, loss: 1 });
  await Battle.deleteMany({});
  const empty = await get('/api/stats');
  assert.strictEqual(empty.status, 200);
  assert.deepStrictEqual((await empty.json()).attacker_outcome, { win: 0, loss: 0 });
});

test('saving a user without a password change keeps login working', async () => {
  const user = await require('../models/user').default.findOne({ email: credentials.email });
  user.name = 'No One';
  await user.save();
  assert.strictEqual((await post('/user/login', credentials)).status, 200);
});

test('import-data loads the CSV once and refuses to add to existing data', async () => {
  const Battle = require('../models/battle').default;
  await Battle.deleteMany({});
  const run = () => spawnSync(process.execPath, [require.resolve('../utils/data-import')], { encoding: 'utf8' });
  assert.strictEqual(run().status, 0);
  assert.strictEqual(await Battle.countDocuments({}), 8);
  const stats = await (await get('/api/stats')).json();
  assert.deepStrictEqual(stats.attacker_outcome, { win: 6, loss: 2 });
  assert.deepStrictEqual(stats.defender_size, { min: 200, max: 20000, avg: 37750 / 6 });
  assert.strictEqual(run().status, 1);
  assert.strictEqual(await Battle.countDocuments({}), 8);
});
