import api from './api';

export const getAcademicYears     = ()       => api.get('/api/academic/years').then(r => r.data);
export const createAcademicYear   = (data)   => api.post('/api/academic/years', data).then(r => r.data);
export const updateAcademicYear   = (id, data) => api.put(`/api/academic/years/${id}`, data).then(r => r.data);
export const deleteAcademicYear   = (id)     => api.delete(`/api/academic/years/${id}`).then(r => r.data);

export const getSemesters         = (params) => api.get('/api/academic/semesters', { params }).then(r => r.data);
export const createSemester       = (data)   => api.post('/api/academic/semesters', data).then(r => r.data);
export const updateSemester       = (id, data) => api.put(`/api/academic/semesters/${id}`, data).then(r => r.data);
export const deleteSemester       = (id)     => api.delete(`/api/academic/semesters/${id}`).then(r => r.data);
