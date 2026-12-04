import api from './api';

export const getEnrollments   = (params) => api.get('/api/enrollments', { params }).then(r => r.data);
export const createEnrollment = (data)   => api.post('/api/enrollments', data).then(r => r.data);
export const deleteEnrollment = (id)     => api.delete(`/api/enrollments/${id}`).then(r => r.data);
