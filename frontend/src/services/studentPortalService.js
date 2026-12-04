import api from './api';

export async function getMyDashboard() {
  const { data } = await api.get('/api/student/dashboard');
  return data;
}

export async function getMyProfile() {
  const { data } = await api.get('/api/student/profile');
  return data;
}

export async function getMyPayments() {
  const { data } = await api.get('/api/student/payments');
  return data;
}
