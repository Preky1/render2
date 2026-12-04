import api from './api';

export const getStaff    = (params) => api.get('/api/staff', { params }).then(r => r.data);
export const createStaff = (data)   => api.post('/api/staff', data).then(r => r.data);
export const updateStaff = (id, data) => api.put(`/api/staff/${id}`, data).then(r => r.data);
export const deleteStaff = (id)     => api.delete(`/api/staff/${id}`).then(r => r.data);
