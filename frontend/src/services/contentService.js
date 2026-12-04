import api from './api';

export const getAllContent  = () => api.get('/api/content').then(r => r.data);
export const upsertContent = (section, key, value) =>
  api.put(`/api/content/${section}/${key}`, { value }).then(r => r.data);
