const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret';
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
require('../src/config/db');          // applies the DNS fix for mongodb+srv
const app = require('../src/app');

jest.setTimeout(60000);

// Use a separate "docvault_test" database in the same Atlas cluster,
// so tests never touch real data. It's wiped before and after the run.
function testUri() {
  const url = new URL(process.env.MONGO_URI);
  url.pathname = '/docvault_test';
  return url.toString();
}

let token, otherToken, docId;
const pdf = Buffer.from('%PDF-1.4 test file');
const auth = (t) => ({ Authorization: `Bearer ${t}` });

beforeAll(async () => {
  await mongoose.connect(testUri());
  await mongoose.connection.dropDatabase();   // start clean
  await mongoose.syncIndexes();               // rebuild indexes (e.g. unique email) after the drop

  const a = await request(app).post('/api/auth/register')
    .send({ name: 'Test', email: 'test@example.com', password: 'secret123' });
  token = a.body.token;

  const b = await request(app).post('/api/auth/register')
    .send({ name: 'Other', email: 'other@example.com', password: 'secret123' });
  otherToken = b.body.token;
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();   // clean up
  await mongoose.disconnect();
});

describe('Auth', () => {
  test('health check works', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });

  test('rejects duplicate email', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Dup', email: 'test@example.com', password: 'secret123' });
    expect(res.status).toBe(409);
  });

  test('rejects invalid email with a field message', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'X', email: 'not-an-email', password: 'secret123' });
    expect(res.status).toBe(400);
    expect(res.body.details.email).toBeDefined();
  });

  test('rejects wrong password', async () => {
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  test('blocks document routes without a token', async () => {
    const res = await request(app).get('/api/documents');
    expect(res.status).toBe(401);
  });

  test('rejects a malformed token', async () => {
    const res = await request(app).get('/api/documents').set(auth('not-a-real-token'));
    expect(res.status).toBe(401);
  });
});

describe('Documents', () => {
  test('rejects upload without a file', async () => {
    const res = await request(app).post('/api/documents').set(auth(token))
      .field('title', 'No file');
    expect(res.status).toBe(400);
  });

  test('rejects disallowed file types', async () => {
    const res = await request(app).post('/api/documents').set(auth(token))
      .field('title', 'Bad')
      .attach('file', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
    expect(res.status).toBe(400);
  });

  test('uploads a valid document and parses tags', async () => {
    const res = await request(app).post('/api/documents').set(auth(token))
      .field('title', 'Passport')
      .field('category', 'Identity')
      .field('tags', 'Travel, ID, id')
      .field('expiryDate', new Date(Date.now() + 10 * 86400000).toISOString())
      .attach('file', pdf, { filename: 'passport.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(201);
    expect(res.body.data.tags).toEqual(['travel', 'id']);
    docId = res.body.data._id;
  });

  test('lists, searches and filters expiring documents', async () => {
    const all = await request(app).get('/api/documents').set(auth(token));
    expect(all.body.count).toBe(1);

    const search = await request(app).get('/api/documents?search=pass').set(auth(token));
    expect(search.body.count).toBe(1);

    const expiring = await request(app).get('/api/documents?expiring=true').set(auth(token));
    expect(expiring.body.count).toBe(1);
  });

  test('rejects an unknown category filter', async () => {
    const res = await request(app).get('/api/documents?category=Nope').set(auth(token));
    expect(res.status).toBe(400);
  });

  test('another user cannot see my document', async () => {
    const res = await request(app).get(`/api/documents/${docId}`).set(auth(otherToken));
    expect(res.status).toBe(404);
  });

  test('rejects an invalid id', async () => {
    const res = await request(app).get('/api/documents/123').set(auth(token));
    expect(res.status).toBe(400);
  });

  test('returns correct stats', async () => {
    const res = await request(app).get('/api/documents/stats').set(auth(token));
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.expiringSoon).toBe(1);
    expect(res.body.data.byCategory.Identity).toBe(1);
  });

  test('updates title and validates category', async () => {
    const ok = await request(app).put(`/api/documents/${docId}`).set(auth(token))
      .field('title', 'New Passport');
    expect(ok.status).toBe(200);
    expect(ok.body.data.title).toBe('New Passport');

    const bad = await request(app).put(`/api/documents/${docId}`).set(auth(token))
      .field('category', 'Wrong');
    expect(bad.status).toBe(400);
  });

  test('downloads the file', async () => {
    const res = await request(app).get(`/api/documents/${docId}/file`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/pdf');
  });

  test('deletes the document', async () => {
    const del = await request(app).delete(`/api/documents/${docId}`).set(auth(token));
    expect(del.status).toBe(200);

    const after = await request(app).get(`/api/documents/${docId}`).set(auth(token));
    expect(after.status).toBe(404);
  });

  test('deleting twice returns 404', async () => {
    const res = await request(app).delete(`/api/documents/${docId}`).set(auth(token));
    expect(res.status).toBe(404);
  });
});