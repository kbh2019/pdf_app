const { safeEqual } = require('./safeEqual');

function createAuthMiddleware(expectedToken) {
  return (req, res, next) => {
    const headerKey = req.headers['x-api-key'];
    const authorization = req.headers.authorization || '';
    const bearer = authorization.toLowerCase().startsWith('bearer ')
      ? authorization.slice(7)
      : '';
    const provided = headerKey || bearer;

    if (!provided || !safeEqual(provided, expectedToken)) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'A valid API token is required (X-API-Key or Authorization: Bearer)',
      });
    }

    next();
  };
}

function createAdminAuthMiddleware(expectedSecret) {
  return (req, res, next) => {
    const provided = req.headers['x-admin-secret'] || '';
    if (!expectedSecret || !safeEqual(provided, expectedSecret)) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'A valid admin secret is required',
      });
    }
    next();
  };
}

module.exports = { createAuthMiddleware, createAdminAuthMiddleware };
