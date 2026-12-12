export type Role = 'Admin' | 'Editor' | 'Viewer';
export type FileType = 'pdf' | 'csv' | 'txt';
export type Permission = 'view' | 'edit';

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: Role;
}

export interface ShareGrant {
  user: string;
  permission: Permission;
}

export interface WorkspaceDocument {
  id: string;
  filename: string;
  fileType: FileType;
  mimeType: string;
  size: number;
  uploadedBy: string;
  sharedWith: ShareGrant[];
  createdAt: string;
  updatedAt: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export class ApiClientError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const baseUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, { ...init, headers, credentials: 'include' });
  } catch {
    throw new ApiClientError('Could not reach the API. Check that the backend is running.', 0);
  }

  const body = await response.json().catch(() => null) as ApiEnvelope<T> | { message?: string } | null;
  if (!response.ok) {
    throw new ApiClientError(body?.message || `Request failed (${response.status})`, response.status);
  }
  return (body as ApiEnvelope<T>).data;
}

export const api = {
  login: (email: string, password: string) => request<{ user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),
  currentUser: () => request<User>('/auth/me'),
  logout: () => request<null>('/auth/logout', { method: 'POST' }),
  listDocuments: (search: string, fileType: string) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (fileType !== 'all') params.set('type', fileType);
    const query = params.toString();
    return request<WorkspaceDocument[]>(`/documents${query ? `?${query}` : ''}`);
  },
  getDocument: (id: string) => request<WorkspaceDocument>(`/documents/${id}`),
  upload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<WorkspaceDocument>('/documents', { method: 'POST', body: form });
  },
  download: async (document: WorkspaceDocument) => {
    let response: Response;
    try {
      response = await fetch(`${baseUrl}/documents/${document.id}/download`, { credentials: 'include' });
    } catch {
      throw new ApiClientError('Could not reach the API. Check that the backend is running.', 0);
    }
    if (!response.ok) {
      const body = await response.json().catch(() => null) as { message?: string } | null;
      throw new ApiClientError(body?.message || `Download failed (${response.status})`, response.status);
    }
    return response.blob();
  },
  directory: () => request<User[]>('/users/directory'),
  share: (documentId: string, userId: string, permission: Permission) =>
    request<WorkspaceDocument>(`/documents/${documentId}/share`, {
      method: 'PUT',
      body: JSON.stringify({ userId, permission }),
    }),
  revoke: (documentId: string, userId: string) =>
    request<WorkspaceDocument>(`/documents/${documentId}/share/${userId}`, { method: 'DELETE' }),
};
