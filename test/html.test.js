const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateHtml } = require('../lib/html');
const { isAllowedRequestUrl } = require('../lib/pdf');

test('validateHtml accepts a normal snippet', () => {
  const result = validateHtml('<h1>Hello</h1>', 1000);
  assert.equal(result.ok, true);
});

test('validateHtml rejects empty input', () => {
  const result = validateHtml('   ', 1000);
  assert.equal(result.ok, false);
  assert.equal(result.status, 400);
});

test('validateHtml rejects oversized payloads', () => {
  const result = validateHtml('<p>too big</p>', 4);
  assert.equal(result.ok, false);
  assert.equal(result.status, 413);
});

test('validateHtml rejects file URLs', () => {
  const result = validateHtml('<img src="file:///etc/passwd">', 10_000);
  assert.equal(result.ok, false);
  assert.equal(result.status, 400);
});

test('isAllowedRequestUrl allows local document URLs only', () => {
  assert.equal(isAllowedRequestUrl('about:blank'), true);
  assert.equal(isAllowedRequestUrl('data:text/html,hi'), true);
  assert.equal(isAllowedRequestUrl('https://example.com/image.png'), false);
  assert.equal(isAllowedRequestUrl('file:///etc/passwd'), false);
});
