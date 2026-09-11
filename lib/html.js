function validateHtml(html, maxBytes) {
  if (typeof html !== 'string' || html.trim().length === 0) {
    return {
      ok: false,
      status: 400,
      message: 'HTML content is required and must be a non-empty string',
    };
  }

  const bytes = Buffer.byteLength(html, 'utf8');
  if (bytes > maxBytes) {
    return {
      ok: false,
      status: 413,
      message: `HTML exceeds the maximum size of ${maxBytes} bytes`,
    };
  }

  if (/file\s*:\s*\/\//i.test(html)) {
    return {
      ok: false,
      status: 400,
      message: 'HTML contains disallowed file:// URLs',
    };
  }

  return { ok: true };
}

module.exports = { validateHtml };
