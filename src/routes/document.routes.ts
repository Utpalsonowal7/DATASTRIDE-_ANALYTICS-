import { Router } from 'express';
import {
  downloadDocument,
  getDocument,
  listDocuments,
  revokeDocumentAccess,
  shareDocument,
  uploadDocument,
} from '../controllers/document.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRoles, requireDocumentAccess } from '../middleware/authorization.middleware.js';
import { handleUpload } from '../middleware/upload.middleware.js';
import { validateBody } from '../utils/validation.js';
import { shareDocumentSchema } from '../validations/document.validation.js';

const router = Router();
router.use(authenticate);

router.get('/', listDocuments);
router.post('/', authorizeRoles('Admin', 'Editor'), handleUpload, uploadDocument);
router.get('/:id', requireDocumentAccess('view'), getDocument);
router.get('/:id/download', requireDocumentAccess('view'), downloadDocument);
router.put('/:id/share', requireDocumentAccess('share'), validateBody(shareDocumentSchema), shareDocument);
router.delete('/:id/share/:userId', requireDocumentAccess('share'), revokeDocumentAccess);

export default router;
