import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import StudentLayout from './components/StudentLayout.jsx';

import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';

// Admin pages
import Dashboard from './pages/Dashboard.jsx';
import Students from './pages/Students.jsx';
import StudentNew from './pages/StudentNew.jsx';
import StudentDetail from './pages/StudentDetail.jsx';
import StudentEdit from './pages/StudentEdit.jsx';
import Payments from './pages/Payments.jsx';
import PaymentNew from './pages/PaymentNew.jsx';

// Student portal pages
import StudentDashboard from './pages/student/StudentDashboard.jsx';
import StudentPayments from './pages/student/StudentPayments.jsx';
import StudentProfile from './pages/student/StudentProfile.jsx';

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />

      {/* Admin app routes */}
      <Route
        path="/app"
        element={
          <ProtectedRoute role="admin">
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/app/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="students/new" element={<StudentNew />} />
        <Route path="students/:id" element={<StudentDetail />} />
        <Route path="students/:id/edit" element={<StudentEdit />} />
        <Route path="payments" element={<Payments />} />
        <Route path="payments/new" element={<PaymentNew />} />
      </Route>

      {/* Student portal routes */}
      <Route
        path="/student"
        element={
          <ProtectedRoute role="student">
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/student/dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="payments" element={<StudentPayments />} />
        <Route path="profile" element={<StudentProfile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
