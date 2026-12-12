import type { UserDocument } from '../models/user.model.js';
import type { DocumentRecord } from '../models/document.model.js';

declare global {
  namespace Express {
    interface Request {
      user?: UserDocument;
      document?: DocumentRecord;
    }
  }
}

export {};
