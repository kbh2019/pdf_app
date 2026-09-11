const puppeteer = require('puppeteer');

function isAllowedRequestUrl(url) {
  return (
    url === 'about:blank' ||
    url.startsWith('about:') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  );
}

async function generatePdf(html, options = {}) {
  const timeout = options.timeoutMs || 15000;
  const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || undefined;

  const launchArgs = [
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--no-first-run',
    '--disable-extensions',
  ];

  // Required in most containers; Chromium cannot use a sandbox without extra privileges.
  if (process.env.PUPPETEER_NO_SANDBOX !== '0') {
    launchArgs.unshift('--no-sandbox', '--disable-setuid-sandbox');
  }

  const browser = await puppeteer.launch({
    headless: true,
    executablePath,
    args: launchArgs,
    timeout,
  });

  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);

    page.on('request', (request) => {
      if (isAllowedRequestUrl(request.url())) {
        request.continue();
      } else {
        request.abort('blockedbyclient').catch(() => {});
      }
    });

    await page.setContent(html, {
      waitUntil: 'domcontentloaded',
      timeout,
    });

    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      timeout,
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px',
      },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

module.exports = { generatePdf, isAllowedRequestUrl };
