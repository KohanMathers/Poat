import type { BrandKit, CustomFont, Design, DesignDoc, DesignSummary, SharedDesign, Template, Upload, User } from './types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const init: RequestInit = { method, credentials: 'same-origin' };
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers = { 'Content-Type': 'application/json' };
  }
  const res = await fetch(url, init);
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
  if (!res.ok) throw new ApiError(data?.error ?? `Request failed (${res.status})`, res.status);
  return data as T;
}

export const api = {
  me: () => request<{ user: User | null; allowSignup: boolean }>('GET', '/api/account/me'),
  login: (email: string, password: string) => request<{ user: User }>('POST', '/api/account/login', { email, password }),
  signup: (name: string, email: string, password: string) =>
    request<{ user: User }>('POST', '/api/account/signup', { name, email, password }),
  logout: () => request('POST', '/api/account/logout'),

  listDesigns: () => request<DesignSummary[]>('GET', '/api/designs'),
  getDesign: (id: string) => request<Design>('GET', `/api/designs/${id}`),
  createDesign: (input: { title: string; width: number; height: number; doc: DesignDoc }) =>
    request<Design>('POST', '/api/designs', input),
  updateDesign: (
    id: string,
    patch: Partial<{ title: string; width: number; height: number; doc: DesignDoc; thumbnail: string | null }>,
  ) => request<{ updatedAt: number }>('PATCH', `/api/designs/${id}`, patch),
  copyDesign: (id: string) => request<DesignSummary>('POST', `/api/designs/${id}/copy`),
  deleteDesign: (id: string) => request('DELETE', `/api/designs/${id}`),
  setSharing: (id: string, enabled: boolean) => request<{ shareId: string | null }>('PUT', `/api/designs/${id}/share`, { enabled }),
  shared: (shareId: string) => request<SharedDesign>('GET', `/api/shared/${shareId}`),

  templates: () => request<Template[]>('GET', '/api/templates'),

  listUploads: () => request<Upload[]>('GET', '/api/uploads'),
  upload: (file: File, size?: { width: number; height: number }) => {
    const form = new FormData();
    form.append('file', file);
    if (size) {
      form.append('width', String(size.width));
      form.append('height', String(size.height));
    }
    return request<Upload>('POST', '/api/uploads', form);
  },
  deleteUpload: (id: string) => request('DELETE', `/api/uploads/${id}`),

  listFonts: () => request<CustomFont[]>('GET', '/api/fonts'),
  uploadFont: (file: File, family: string) => {
    const form = new FormData();
    form.append('file', file);
    form.append('family', family);
    return request<CustomFont>('POST', '/api/fonts', form);
  },
  deleteFont: (id: string) => request('DELETE', `/api/fonts/${id}`),

  brand: () => request<BrandKit>('GET', '/api/brand'),
  saveBrand: (kit: Partial<BrandKit>) => request<BrandKit>('PUT', '/api/brand', kit),
};
