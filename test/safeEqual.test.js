const { test } = require('node:test');
const assert = require('node:assert/strict');
const { safeEqual } = require('../lib/safeEqual');

test('safeEqual accepts matching strings', () => {
  assert.equal(safeEqual('token-value', 'token-value'), true);
});

test('safeEqual rejects different strings of the same length', () => {
  assert.equal(safeEqual('abcdefgh', 'abcdxyzw'), false);
});

test('safeEqual rejects different lengths without throwing', () => {
  assert.equal(safeEqual('short', 'much-longer-token'), false);
});

test('safeEqual rejects non-strings', () => {
  assert.equal(safeEqual(null, 'x'), false);
  assert.equal(safeEqual('x', undefined), false);
});
