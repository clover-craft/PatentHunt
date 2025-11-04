import rateLimit from 'express-rate-limit';

export const visitorPatentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window per IP
  message: 'Too many patent generation requests. Please try again in 15 minutes.',
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  skipSuccessfulRequests: false,
  skipFailedRequests: false,
  // Use default IP-based key generation (properly handles IPv4 and IPv6)
  // Trust proxy is enabled in server/index.ts (line 94), so req.ip will be correct
  // Disable strict IPv6 validation since we're using default keyGenerator with trust proxy
  validate: {
    ipv6SubnetOrKeyGenerator: false
  },
  handler: (req, res) => {
    console.log(`[Rate Limit] BLOCKED - Visitor patent endpoint rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({
      error: 'Too many patent generation requests. Please try again in 15 minutes.',
      retryAfter: '15 minutes'
    });
  },
});
