/**
 * Lightweight in-memory fixed-window rate limiter middleware (no external dependencies).
 * Intended for protecting auth/OTP endpoints against automated brute-force bursts.
 */
const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 20,
  message = 'Too many requests, please try again later.',
} = {}) => {
  const hits = new Map();

  const cleanupExpired = (now) => {
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) {
        hits.delete(key);
      }
    }
  };

  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) {
      cleanupExpired(now);
    }

    const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
    const existing = hits.get(clientIp);

    if (!existing || now >= existing.resetAt) {
      hits.set(clientIp, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (existing.count >= max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.set('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({ message });
    }

    existing.count += 1;
    return next();
  };
};

module.exports = { createRateLimiter };
