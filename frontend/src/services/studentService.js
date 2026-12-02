import api from './api';

export async function fetchStudents({ search = '', page = 1, limit = 20 } = {}) {
  const { data } = await api.get('/api/students', { params: { search, page, limit } });
  return data;
}

export async function fetchStudent(id) {
  const { data } = await api.get(`/api/students/${id}`);
  return data;
}

export async function createStudent(student) {
  const { data } = await api.post('/api/students', student);
  return data;
}

export async function updateStudent(id, student) {
  const { data } = await api.put(`/api/students/${id}`, student);
  return data;
}

export async function deleteStudent(id) {
  const { data } = await api.delete(`/api/students/${id}`);
  return data;
}
