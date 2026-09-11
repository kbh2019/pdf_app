function createRateLimit(windowMs, max) {
  const requests = new Map();

  function prune(now) {
    if (requests.size < 500) {
      return;
    }
    for (const [key, value] of requests) {
      if (now > value.resetTime) {
        requests.delete(key);
      }
    }
  }

  return (req, res, next) => {
    const clientId = req.ip || 'unknown';
    const now = Date.now();
    prune(now);

    let limit = requests.get(clientId);
    if (!limit || now > limit.resetTime) {
      limit = { count: 1, resetTime: now + windowMs };
      requests.set(clientId, limit);
    } else {
      limit.count += 1;
    }

    if (limit.count > max) {
      const retryAfter = Math.max(1, Math.ceil((limit.resetTime - now) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        error: 'Rate limit exceeded',
        message: 'Too many requests',
        retryAfter,
      });
    }

    next();
  };
}

module.exports = { createRateLimit };
