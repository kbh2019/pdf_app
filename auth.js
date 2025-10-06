// Configuration
const AUTH_TOKEN = process.env.AUTH_TOKEN;
const ADMIN_SECRET = process.env.ADMIN_SECRET;

// Validate required environment variables
if (!AUTH_TOKEN) {
  console.error('❌ AUTH_TOKEN environment variable is required');
  process.exit(1);
}

if (!ADMIN_SECRET) {
  console.error('❌ ADMIN_SECRET environment variable is required');
  process.exit(1);
}

console.log('🔐 Authentication configured with environment variables');

// HTTP Header authentication middleware
const validateAuth = async (req, res, next) => {
  const authToken = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');

  if (!authToken) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication token is required. Include it in the X-API-Key header or Authorization: Bearer header'
    });
  }

  if (authToken !== AUTH_TOKEN) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid authentication token'
    });
  }

  // Log successful authentication
  console.log(`✅ Authenticated request from ${req.ip}`);
  next();
};

// Simple rate limiting
const createRateLimit = (windowMs, max) => {
  const requests = new Map();
  
  return (req, res, next) => {
    const clientId = req.ip;
    const now = Date.now();
    
    if (!requests.has(clientId)) {
      requests.set(clientId, { count: 0, resetTime: now + windowMs });
    }
    
    const limit = requests.get(clientId);
    
    if (now > limit.resetTime) {
      limit.count = 1;
      limit.resetTime = now + windowMs;
    } else {
      limit.count++;
    }
    
    if (limit.count > max) {
      return res.status(429).json({
        error: 'Rate limit exceeded',
        message: `Too many requests. Limit: ${max} requests per ${windowMs / 1000} seconds`,
        retryAfter: Math.ceil((limit.resetTime - now) / 1000)
      });
    }
    
    next();
  };
};

// Admin authentication middleware
const requireAdminAuth = (req, res, next) => {
  const adminSecret = req.headers['x-admin-secret'] || req.headers['authorization']?.replace('Bearer ', '');
  
  if (!adminSecret || adminSecret !== ADMIN_SECRET) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Valid admin secret required for this endpoint'
    });
  }
  
  next();
};

// Health check endpoint for admin
const adminHealthCheck = async (req, res) => {
  try {
    return res.json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      service: 'HTML to PDF Service',
      authentication: 'HTTP Header Token',
      uptime: process.uptime()
    });
  } catch (error) {
    console.error('Admin health check error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to retrieve service status'
    });
  }
};

module.exports = {
  validateAuth,
  createRateLimit,
  requireAdminAuth,
  adminHealthCheck
};
