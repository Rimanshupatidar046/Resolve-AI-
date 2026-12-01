const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, { status, code, detail } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const text = await res.text();
    data = { message: text };
  }

  if (!res.ok) {
    const detail = data?.detail;
    const message =
      (typeof detail === 'object' && detail?.message) ||
      (typeof detail === 'string' && detail) ||
      data?.message ||
      `Request failed (${res.status})`;
    const code = typeof detail === 'object' ? detail?.code : undefined;
    throw new ApiError(message, { status: res.status, code, detail });
  }

  return data;
}

export const api = {
  health: () => request('/api/health'),
  getSchema: () => request('/api/setup/schema'),
  seedSampleData: () => request('/api/setup/seed', { method: 'POST' }),

  listComplaints: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/complaints${suffix}`);
  },
  getComplaint: (id) => request(`/api/complaints/${id}`),
  trackComplaint: (code) => request(`/api/complaints/track/${encodeURIComponent(code)}`),
  createComplaint: (payload) =>
    request('/api/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateComplaint: (id, payload) =>
    request(`/api/complaints/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteComplaint: (id) =>
    request(`/api/complaints/${id}`, {
      method: 'DELETE',
    }),

  analyzeComplaint: (id) =>
    request(`/api/ai/analyze-complaint/${id}`, { method: 'POST' }),
  scanRootCauses: () =>
    request('/api/ai/scan-root-causes', { method: 'POST' }),
  listRootCauses: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'All') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/ai/root-causes${suffix}`);
  },
  queryIntelligence: (payload) =>
    request('/api/ai/query', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listAiLogs: (limit = 20) => request(`/api/ai/logs?limit=${limit}`),

  listPrevention: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'All') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/prevention${suffix}`);
  },
  createPrevention: (payload) =>
    request('/api/prevention', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  generatePrevention: (payload) =>
    request('/api/prevention/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  generateAllPrevention: () =>
    request('/api/prevention/generate-all', {
      method: 'POST',
    }),
  updatePrevention: (id, payload) =>
    request(`/api/prevention/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deletePrevention: (id) =>
    request(`/api/prevention/${id}`, {
      method: 'DELETE',
    }),

  getOverviewAnalytics: (days = 30) => request(`/api/analytics/overview?days=${days}`),
  exportUrl: `${API_BASE}/api/analytics/export`,

  getReportSummary: ({ days = 30, department = 'All' } = {}) => {
    const qs = new URLSearchParams({ days: String(days) });
    if (department && department !== 'All') qs.set('department', department);
    return request(`/api/reports/summary?${qs.toString()}`);
  },
  generateReportBrief: (payload) =>
    request('/api/reports/executive-brief', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  reportExportUrl: ({ format = 'markdown', days = 30, department = 'All' } = {}) => {
    const qs = new URLSearchParams({ format, days: String(days) });
    if (department && department !== 'All') qs.set('department', department);
    return `${API_BASE}/api/reports/export?${qs.toString()}`;
  },
};
