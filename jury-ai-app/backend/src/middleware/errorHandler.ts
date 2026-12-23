import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(err);
  const fail = (status: number, message: string) => res.status(status).json({
    success: false, message, data: null, requestId: req.requestId
  });

  if (err.code === 'CORS_DENIED' || err.code === 'EBADCSRFTOKEN') return fail(403, 'Request origin not allowed');
  if (err.type === 'entity.too.large' || ['LIMIT_FILE_SIZE', 'LIMIT_FIELD_VALUE'].includes(err.code)) {
    return fail(413, 'Request exceeds the size limit');
  }
  if (err.type === 'entity.parse.failed') return fail(400, 'Malformed request body');
  if (err.name === 'MulterError') return fail(400, 'Invalid upload');
  if (err.name === 'CastError') return fail(404, 'Resource not found');
  if (err.code === 11000) return fail(409, 'Duplicate field value entered');
  if (err.name === 'ValidationError') return fail(400, 'Validation failed');
  if (['JsonWebTokenError', 'TokenExpiredError'].includes(err.name)) return fail(401, 'Invalid or expired token');

  console.error('Request failed', req.requestId, err.name);
  return fail(500, 'Server error');
};

// Validation middleware
export const validateRequest = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({ msg: error.msg, ...('path' in error ? { path: error.path } : {}) }))
    });
  }
  next();
};
