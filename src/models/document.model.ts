import { HydratedDocument, Schema, Types, model } from 'mongoose';

export type DocumentPermission = 'view' | 'edit';
export type DocumentFileType = 'pdf' | 'csv' | 'txt';

export interface IDocumentShare {
  user: Types.ObjectId;
  permission: DocumentPermission;
}

export interface IDocument {
  filename: string;
  path: string;
  uploadedBy: Types.ObjectId;
  fileType: DocumentFileType;
  mimeType: string;
  size: number;
  sharedWith: IDocumentShare[];
  createdAt: Date;
  updatedAt: Date;
}

export type DocumentRecord = HydratedDocument<IDocument>;

const shareSchema = new Schema<IDocumentShare>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  permission: { type: String, enum: ['view', 'edit'], required: true },
}, { _id: false });

const documentSchema = new Schema<IDocument>({
  filename: { type: String, required: true, trim: true },
  path: { type: String, required: true },
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  fileType: { type: String, enum: ['pdf', 'csv', 'txt'], required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true, min: 1 },
  sharedWith: { type: [shareSchema], default: [] },
}, { timestamps: true });

documentSchema.index({ 'sharedWith.user': 1 });
documentSchema.index({ filename: 1 });

export const DocumentModel = model<IDocument>('Document', documentSchema);
