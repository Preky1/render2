import api from './api';

export const getFees    = (params) => api.get('/api/fees', { params }).then(r => r.data);
export const createFee  = (data)   => api.post('/api/fees', data).then(r => r.data);
export const updateFee  = (id, data) => api.put(`/api/fees/${id}`, data).then(r => r.data);
export const deleteFee  = (id)     => api.delete(`/api/fees/${id}`).then(r => r.data);
