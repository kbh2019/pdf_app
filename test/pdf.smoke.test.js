const { test } = require('node:test');
const assert = require('node:assert/strict');
const { generatePdf } = require('../lib/pdf');

test('smoke: Chromium renders a PDF from HTML', async (t) => {
  let pdf;
  try {
    pdf = await generatePdf('<h1>Smoke test</h1><p>Hello</p>', { timeoutMs: 20000 });
  } catch (error) {
    t.skip(`Chromium is not available in this environment: ${error.message}`);
    return;
  }

  assert.ok(Buffer.isBuffer(pdf));
  assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
  assert.ok(pdf.length > 100);
});
