const express = require('express');
const puppeteer = require('puppeteer');
const cors = require('cors');
const helmet = require('helmet');
const { 
  validateAuth, 
  createRateLimit, 
  requireAdminAuth,
  adminHealthCheck 
} = require('./auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());

// CORS configuration - allow all origins for internal use
app.use(cors());

// Rate limiting
const rateLimiter = createRateLimit(15 * 60 * 1000, 100); // 100 requests per 15 minutes per IP

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));

// Health check endpoint (no auth required)
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Admin endpoints (requires admin secret)
app.get('/admin/health', requireAdminAuth, adminHealthCheck);

// HTML to PDF conversion endpoint (requires authentication token)
app.post('/generate-pdf', validateAuth, rateLimiter, async (req, res) => {
  try {
    const { html } = req.body;

    // Validate input
    if (!html || typeof html !== 'string') {
      return res.status(400).json({
        error: 'Invalid input',
        message: 'HTML content is required and must be a string'
      });
    }

    if (html.trim().length === 0) {
      return res.status(400).json({
        error: 'Invalid input',
        message: 'HTML content cannot be empty'
      });
    }

    // Launch browser with Railway-optimized settings
    const browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        '--single-process',
        '--memory-pressure-off',
        '--max_old_space_size=512'
      ],
      timeout: 30000 // 30 second timeout
    });

    try {
      // Create new page
      const page = await browser.newPage();
      
      // Set content and wait for network idle
      await page.setContent(html, { waitUntil: 'networkidle0' });
      
      // Generate PDF
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20px',
          right: '20px',
          bottom: '20px',
          left: '20px'
        }
      });

      // Set response headers
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=output.pdf');
      res.setHeader('Content-Length', pdfBuffer.length);

      // Send PDF
      res.send(pdfBuffer);
      
      // Log successful conversion
      console.log(`✅ PDF generated successfully for authenticated request from ${req.ip}`);

    } finally {
      // Always close the browser
      await browser.close();
    }

  } catch (error) {
    console.error('PDF generation error:', error);
    
    // Don't expose internal errors to client
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to generate PDF'
    });
  }
});

// 404 handler for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: 'The requested endpoint does not exist'
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: 'Something went wrong'
  });
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`HTML to PDF service running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`PDF generation: POST http://localhost:${PORT}/generate-pdf`);
});

// Add startup health check
setTimeout(() => {
  console.log('🚀 Service startup complete - ready to accept requests');
}, 1000);

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});
