import rateLimit from 'express-rate-limit';

export const authRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 10, 
  message: {
    message: 'Too many auth attempts. Please try again later.',
    statusCode: 429,
    error: 'Too Many Requests',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
