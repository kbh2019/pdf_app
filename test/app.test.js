const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../app');

function listen(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

function request(port, { method, path, headers, body }) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port,
        method,
        path,
        headers,
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks),
          });
        });
      }
    );
    req.on('error', reject);
    if (body) {
      req.write(body);
    }
    req.end();
  });
}

test('health check does not require auth', async (t) => {
  const app = createApp({
    authToken: 'test-token-value',
    generatePdf: async () => {
      throw new Error('should not run');
    },
  });
  const { server, port } = await listen(app);
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await request(port, { method: 'GET', path: '/health' });
  assert.equal(res.status, 200);
  assert.equal(JSON.parse(res.body.toString()).status, 'ok');
});

test('generate-pdf rejects missing auth', async (t) => {
  const app = createApp({
    authToken: 'test-token-value',
    generatePdf: async () => Buffer.from('%PDF'),
  });
  const { server, port } = await listen(app);
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const body = JSON.stringify({ html: '<h1>Hi</h1>' });
  const res = await request(port, {
    method: 'POST',
    path: '/generate-pdf',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    body,
  });
  assert.equal(res.status, 401);
});

test('generate-pdf rejects invalid auth', async (t) => {
  const app = createApp({
    authToken: 'test-token-value',
    generatePdf: async () => Buffer.from('%PDF'),
  });
  const { server, port } = await listen(app);
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const body = JSON.stringify({ html: '<h1>Hi</h1>' });
  const res = await request(port, {
    method: 'POST',
    path: '/generate-pdf',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body),
      'X-API-Key': 'wrong-token-value',
    },
    body,
  });
  assert.equal(res.status, 401);
});

test('generate-pdf returns a PDF for valid input', async (t) => {
  const app = createApp({
    authToken: 'test-token-value',
    generatePdf: async (html) => {
      assert.match(html, /Hello/);
      return Buffer.from('%PDF-1.4 mock');
    },
  });
  const { server, port } = await listen(app);
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const body = JSON.stringify({ html: '<h1>Hello</h1>' });
  const res = await request(port, {
    method: 'POST',
    path: '/generate-pdf',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body),
      Authorization: 'Bearer test-token-value',
    },
    body,
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'application/pdf');
  assert.equal(res.body.toString(), '%PDF-1.4 mock');
});

test('generate-pdf rejects empty HTML', async (t) => {
  const app = createApp({
    authToken: 'test-token-value',
    generatePdf: async () => Buffer.from('%PDF'),
  });
  const { server, port } = await listen(app);
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const body = JSON.stringify({ html: '  ' });
  const res = await request(port, {
    method: 'POST',
    path: '/generate-pdf',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body),
      'X-API-Key': 'test-token-value',
    },
    body,
  });
  assert.equal(res.status, 400);
});

test('admin health is absent without ADMIN_SECRET', async (t) => {
  const app = createApp({
    authToken: 'test-token-value',
    generatePdf: async () => Buffer.from('%PDF'),
  });
  const { server, port } = await listen(app);
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await request(port, { method: 'GET', path: '/admin/health' });
  assert.equal(res.status, 404);
});

test('admin health requires the admin secret', async (t) => {
  const app = createApp({
    authToken: 'test-token-value',
    adminSecret: 'admin-secret-value',
    generatePdf: async () => Buffer.from('%PDF'),
  });
  const { server, port } = await listen(app);
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const denied = await request(port, { method: 'GET', path: '/admin/health' });
  assert.equal(denied.status, 401);

  const allowed = await request(port, {
    method: 'GET',
    path: '/admin/health',
    headers: { 'X-Admin-Secret': 'admin-secret-value' },
  });
  assert.equal(allowed.status, 200);
  assert.equal(JSON.parse(allowed.body.toString()).status, 'ok');
});
