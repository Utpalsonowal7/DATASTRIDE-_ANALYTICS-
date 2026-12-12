import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import type { RequestHandler } from 'express';
import { ApiError } from '../utils/apiError.js';

const uploadDir = path.resolve(process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDir),
  filename: (_req, file, callback) => {
    const safeName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    callback(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedMimeTypes: Record<string, string[]> = {
      '.pdf': ['application/pdf'],
      '.csv': ['text/csv', 'application/csv', 'application/vnd.ms-excel'],
      '.txt': ['text/plain'],
    };
    const mimeTypes = allowedMimeTypes[extension];
    if (!mimeTypes || !mimeTypes.includes(file.mimetype)) {
      callback(new ApiError(400, 'Only PDF, CSV, and TXT files are allowed'));
      return;
    }
    callback(null, true);
  },
});

export const handleUpload: RequestHandler = (req, res, next) => {
  upload.single('file')(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      return next(new ApiError(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400, err.message));
    }
    return next(err);
  });
};
