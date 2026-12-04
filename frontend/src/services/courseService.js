import api from './api';

export const getCourses    = (params) => api.get('/api/courses', { params }).then(r => r.data);
export const createCourse  = (data)   => api.post('/api/courses', data).then(r => r.data);
export const updateCourse  = (id, data) => api.put(`/api/courses/${id}`, data).then(r => r.data);
export const deleteCourse  = (id)     => api.delete(`/api/courses/${id}`).then(r => r.data);
