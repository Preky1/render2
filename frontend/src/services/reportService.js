import api from './api';

export const getPaymentReports    = () => api.get('/api/reports/payments').then(r => r.data);
export const getStudentReports    = () => api.get('/api/reports/students').then(r => r.data);
export const getOutstandingReport = () => api.get('/api/reports/outstanding').then(r => r.data);
