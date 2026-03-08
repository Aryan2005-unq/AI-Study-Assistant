import api from './client';

export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  getProfile: () => api.get('/api/auth/me'),
  updateProfile: (data) => api.put('/api/auth/me', data),
  changePassword: (data) => api.post('/api/auth/change-password', data),
};

export const notesAPI = {
  list: (params) => api.get('/api/notes/', { params }),
  get: (id) => api.get(`/api/notes/${id}`),
  create: (data) => api.post('/api/notes/', data),
  update: (id, data) => api.put(`/api/notes/${id}`, data),
  delete: (id) => api.delete(`/api/notes/${id}`),
};

export const aiAPI = {
  summarize: (noteId) => api.post('/api/ai/summarize', { note_id: noteId }),
  chat: (data) => api.post('/api/ai/chat', data),
  listSessions: () => api.get('/api/ai/sessions'),
  getSession: (id) => api.get(`/api/ai/sessions/${id}`),
  deleteSession: (id) => api.delete(`/api/ai/sessions/${id}`),
};

export const quizAPI = {
  generate: (data) => api.post('/api/quizzes/generate', data),
  list: () => api.get('/api/quizzes/'),
  get: (id) => api.get(`/api/quizzes/${id}`),
  submit: (id, data) => api.post(`/api/quizzes/${id}/submit`, data),
};
