import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { ApiError } from '../utils/apiError.js';

export const notFound: RequestHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let error: ApiError;

  if (err instanceof ApiError) {
    error = err;
  } else if (err instanceof ZodError) {
    error = new ApiError(400, 'Request validation failed', err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    })));
  } else if (err instanceof mongoose.Error.ValidationError) {
    error = new ApiError(400, 'Database validation failed', Object.values(err.errors).map((item) => item.message));
  } else if (err instanceof mongoose.Error.CastError) {
    error = new ApiError(400, `Invalid ${err.path}`);
  } else if (err?.code === 11000) {
    const fields = Object.keys(err.keyValue ?? {}).join(', ');
    error = new ApiError(409, `A record with this ${fields || 'value'} already exists`);
  } else if (err instanceof SyntaxError && 'body' in err) {
    error = new ApiError(400, 'Invalid JSON body');
  } else if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    error = new ApiError(401, 'Invalid or expired token');
  } else {
    error = new ApiError(err?.statusCode ?? err?.status ?? 500, err?.message ?? 'Internal server error');
  }

  if (process.env.NODE_ENV !== 'production') console.error(err);
  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    errors: error.errors,
    ...(process.env.NODE_ENV === 'development' && err instanceof Error ? { stack: err.stack } : {}),
  });
};
