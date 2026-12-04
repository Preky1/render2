import api from './api';

export const getAnnouncements    = ()     => api.get('/api/announcements').then(r => r.data);
export const createAnnouncement  = (data) => api.post('/api/announcements', data).then(r => r.data);
export const deleteAnnouncement  = (id)   => api.delete(`/api/announcements/${id}`).then(r => r.data);
