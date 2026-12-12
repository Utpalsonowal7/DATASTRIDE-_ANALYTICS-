import type { RequestHandler } from 'express';
import { DocumentModel } from '../models/document.model.js';
import type { UserRole } from '../models/user.model.js';
import { ApiError } from '../utils/apiError.js';

export function authorizeRoles(...allowedRoles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) return next(new ApiError(401, 'Authentication required'));
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'Your role is not allowed to perform this action'));
    }
    next();
  };
}

export type DocumentAction = 'view' | 'edit' | 'share';

export function requireDocumentAccess(action: DocumentAction): RequestHandler {
  return async (req, _res, next) => {
    try {
      if (!req.user) throw new ApiError(401, 'Authentication required');
      const document = await DocumentModel.findById(req.params.id);
      if (!document) throw new ApiError(404, 'Document not found');

      const isAdmin = req.user.role === 'Admin';
      const isOwner = document.uploadedBy.equals(req.user._id);
      const grant = document.sharedWith.find((entry) => entry.user.equals(req.user!._id));

      const allowed = action === 'view'
        ? isAdmin || isOwner || Boolean(grant)
        : action === 'edit'
          ? isAdmin || (req.user.role === 'Editor' && (isOwner || grant?.permission === 'edit'))
          : isAdmin || (req.user.role === 'Editor' && isOwner);

      // Use 404 for inaccessible documents so IDs cannot be probed to learn they exist.
      if (!allowed) throw new ApiError(404, 'Document not found');
      req.document = document;
      next();
    } catch (error) {
      next(error);
    }
  };
}
