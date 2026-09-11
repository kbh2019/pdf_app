const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { createAuthMiddleware, createAdminAuthMiddleware } = require('./lib/auth');
const { createRateLimit } = require('./lib/rateLimit');
const { validateHtml } = require('./lib/html');
const { generatePdf: defaultGeneratePdf } = require('./lib/pdf');

function parseCsv(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function createApp(options = {}) {
  const authToken = options.authToken || process.env.AUTH_TOKEN;
  const adminSecret = options.adminSecret || process.env.ADMIN_SECRET;
  const generatePdf = options.generatePdf || defaultGeneratePdf;
  const corsOrigins = options.corsOrigins || parseCsv(process.env.CORS_ORIGIN);
  const maxHtmlBytes = Number(options.maxHtmlBytes || process.env.MAX_HTML_BYTES || 1_000_000);
  const maxConcurrent = Number(options.maxConcurrentPdfs || process.env.MAX_CONCURRENT_PDFS || 2);
  const pdfTimeoutMs = Number(options.pdfTimeoutMs || process.env.PDF_TIMEOUT_MS || 15_000);
  const rateLimitWindowMs = Number(options.rateLimitWindowMs || process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);
  const rateLimitMax = Number(options.rateLimitMax || process.env.RATE_LIMIT_MAX || 100);

  if (!authToken) {
    throw new Error('AUTH_TOKEN is required');
  }
  if (authToken.length < 16) {
    throw new Error('AUTH_TOKEN must be at least 16 characters');
  }
  if (adminSecret && adminSecret.length < 16) {
    throw new Error('ADMIN_SECRET must be at least 16 characters when set');
  }

  const app = express();
  let activePdfs = 0;

  if (String(process.env.TRUST_PROXY) === '1') {
    app.set('trust proxy', 1);
  }

  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigins.length ? corsOrigins : false,
    })
  );
  app.use(express.json({ limit: Math.max(maxHtmlBytes + 1024, 1024) }));

  const requireAuth = createAuthMiddleware(authToken);
  const rateLimiter = createRateLimit(rateLimitWindowMs, rateLimitMax);

  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  if (adminSecret) {
    app.get('/admin/health', createAdminAuthMiddleware(adminSecret), (req, res) => {
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.round(process.uptime()),
        activePdfs,
      });
    });
  }

  app.post('/generate-pdf', requireAuth, rateLimiter, async (req, res, next) => {
    const check = validateHtml(req.body && req.body.html, maxHtmlBytes);
    if (!check.ok) {
      return res.status(check.status).json({
        error: check.status === 413 ? 'Payload too large' : 'Invalid input',
        message: check.message,
      });
    }

    if (activePdfs >= maxConcurrent) {
      return res.status(503).json({
        error: 'Service unavailable',
        message: 'Too many PDF jobs are running. Try again shortly.',
      });
    }

    activePdfs += 1;
    try {
      const pdfBuffer = await generatePdf(req.body.html, { timeoutMs: pdfTimeoutMs });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="output.pdf"');
      res.setHeader('Content-Length', pdfBuffer.length);
      res.send(pdfBuffer);
    } catch (error) {
      next(error);
    } finally {
      activePdfs -= 1;
    }
  });

  app.use((req, res) => {
    res.status(404).json({
      error: 'Not found',
      message: 'The requested endpoint does not exist',
    });
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({
        error: 'Invalid input',
        message: 'Malformed JSON body',
      });
    }
    if (error.type === 'entity.too.large') {
      return res.status(413).json({
        error: 'Payload too large',
        message: 'Request body exceeds the size limit',
      });
    }
    console.error('Request failed:', error && error.name ? error.name : 'Error');
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to generate PDF',
    });
  });

  return app;
}

module.exports = { createApp };
