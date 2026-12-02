import api from './api';

export async function fetchPayments({ search = '', status = '', page = 1, limit = 20 } = {}) {
  const { data } = await api.get('/api/payments', { params: { search, status, page, limit } });
  return data;
}

export async function fetchPayment(id) {
  const { data } = await api.get(`/api/payments/${id}`);
  return data;
}

export async function createPayment(payment) {
  const { data } = await api.post('/api/payments', payment);
  return data;
}

export async function updatePayment(id, payment) {
  const { data } = await api.put(`/api/payments/${id}`, payment);
  return data;
}

export async function deletePayment(id) {
  const { data } = await api.delete(`/api/payments/${id}`);
  return data;
}

export async function fetchDashboardStats() {
  const { data } = await api.get('/api/dashboard/stats');
  return data;
}
