import fs from 'node:fs/promises';
import path from 'node:path';
import type { RequestHandler } from 'express';
import type { FilterQuery } from 'mongoose';
import { DocumentModel } from '../models/document.model.js';
import type { DocumentFileType, IDocument } from '../models/document.model.js';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import type { ShareDocumentInput } from '../validations/document.validation.js';

function documentDto(document: NonNullable<Express.Request['document']>) {
  return {
    id: document.id,
    filename: document.filename,
    fileType: document.fileType,
    mimeType: document.mimeType,
    size: document.size,
    uploadedBy: document.uploadedBy,
    sharedWith: document.sharedWith,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

export const uploadDocument: RequestHandler = async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Upload a file using the "file" field');

  const extension = path.extname(req.file.originalname).toLowerCase().slice(1) as DocumentFileType;
  try {
    const document = await DocumentModel.create({
      filename: path.basename(req.file.originalname),
      path: path.relative(process.cwd(), req.file.path).replace(/\\/g, '/'),
      uploadedBy: req.user!._id,
      fileType: extension,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });
    res.status(201).json(new ApiResponse(201, documentDto(document), 'Document uploaded'));
  } catch (error) {
    await fs.unlink(req.file.path).catch(() => undefined);
    throw error;
  }
};

export const listDocuments: RequestHandler = async (req, res) => {
  const user = req.user!;
  const accessFilter = user.role === 'Admin'
    ? {}
    : { $or: [{ uploadedBy: user._id }, { 'sharedWith.user': user._id }] };
  const conditions: FilterQuery<IDocument>[] = [accessFilter];

  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    conditions.push({ filename: { $regex: escapedSearch, $options: 'i' } });
  }

  const fileType = req.query.type;
  if (fileType === 'pdf' || fileType === 'csv' || fileType === 'txt') {
    conditions.push({ fileType });
  }

  const documents = await DocumentModel.find(conditions.length === 1 ? conditions[0] : { $and: conditions })
    .select('-path')
    .sort({ createdAt: -1 });
  res.json(new ApiResponse(200, documents.map(documentDto), 'Documents fetched'));
};

export const getDocument: RequestHandler = async (req, res) => {
  res.json(new ApiResponse(200, documentDto(req.document!), 'Document fetched'));
};

export const downloadDocument: RequestHandler = (req, res, next) => {
  const document = req.document!;
  const uploadRoot = path.resolve(process.env.UPLOAD_DIR || 'uploads');
  const filePath = path.resolve(process.cwd(), document.path);
  const pathFromUploadRoot = path.relative(uploadRoot, filePath);
  if (pathFromUploadRoot.startsWith('..') || path.isAbsolute(pathFromUploadRoot)) {
    next(new ApiError(500, 'Stored document path is invalid'));
    return;
  }

  res.download(filePath, document.filename, (error) => {
    if (error && !res.headersSent) next(error);
  });
};

export const shareDocument: RequestHandler = async (req, res) => {
  const document = req.document!;
  const { userId, permission } = req.body as ShareDocumentInput;
  const targetUser = await User.findById(userId);
  if (!targetUser) throw new ApiError(404, 'User not found');
  if (permission === 'edit' && targetUser.role === 'Viewer') {
    throw new ApiError(400, 'Viewers cannot be given edit access');
  }
  if (permission === 'edit' && req.user!.role === 'Editor') {
    throw new ApiError(403, 'Editors can only grant view access');
  }

  const existingGrant = document.sharedWith.find((grant) => grant.user.equals(targetUser._id));
  if (existingGrant) existingGrant.permission = permission;
  else document.sharedWith.push({ user: targetUser._id, permission });
  await document.save();
  res.json(new ApiResponse(200, documentDto(document), 'Document access updated'));
};

export const revokeDocumentAccess: RequestHandler = async (req, res) => {
  const document = req.document!;
  const userId = req.params.userId;
  if (typeof userId !== 'string' || !/^[a-f\d]{24}$/i.test(userId)) {
    throw new ApiError(404, 'User not found');
  }
  const userExists = await User.exists({ _id: userId });
  if (!userExists) throw new ApiError(404, 'User not found');

  document.sharedWith = document.sharedWith.filter((grant) => !grant.user.equals(userId));
  await document.save();
  res.json(new ApiResponse(200, documentDto(document), 'Document access revoked'));
};
