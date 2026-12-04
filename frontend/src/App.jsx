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

// Admin — new modules
import Users from './pages/admin/Users.jsx';
import UserNew from './pages/admin/UserNew.jsx';
import UserEdit from './pages/admin/UserEdit.jsx';
import Fees from './pages/admin/Fees.jsx';
import FeeNew from './pages/admin/FeeNew.jsx';
import FeeEdit from './pages/admin/FeeEdit.jsx';
import Academic from './pages/admin/Academic.jsx';
import AcademicYearNew from './pages/admin/AcademicYearNew.jsx';
import AcademicYearEdit from './pages/admin/AcademicYearEdit.jsx';
import SemesterNew from './pages/admin/SemesterNew.jsx';
import SemesterEdit from './pages/admin/SemesterEdit.jsx';
import Reports from './pages/admin/Reports.jsx';
import Notifications from './pages/admin/Notifications.jsx';
import Content from './pages/admin/Content.jsx';
import Courses from './pages/admin/Courses.jsx';
import CourseNew from './pages/admin/CourseNew.jsx';
import CourseEdit from './pages/admin/CourseEdit.jsx';
import Staff from './pages/admin/Staff.jsx';
import StaffNew from './pages/admin/StaffNew.jsx';
import StaffEdit from './pages/admin/StaffEdit.jsx';

// Student portal pages
import StudentDashboard from './pages/student/StudentDashboard.jsx';
import StudentPayments from './pages/student/StudentPayments.jsx';
import StudentProfile from './pages/student/StudentProfile.jsx';
import StudentCourses from './pages/student/StudentCourses.jsx';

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
        <Route path="users" element={<Users />} />
        <Route path="users/new" element={<UserNew />} />
        <Route path="users/:id/edit" element={<UserEdit />} />
        <Route path="fees" element={<Fees />} />
        <Route path="fees/new" element={<FeeNew />} />
        <Route path="fees/:id/edit" element={<FeeEdit />} />
        <Route path="academic" element={<Academic />} />
        <Route path="academic/years/new" element={<AcademicYearNew />} />
        <Route path="academic/years/:id/edit" element={<AcademicYearEdit />} />
        <Route path="academic/semesters/new" element={<SemesterNew />} />
        <Route path="academic/semesters/:id/edit" element={<SemesterEdit />} />
        <Route path="reports" element={<Reports />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="content" element={<Content />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/new" element={<CourseNew />} />
        <Route path="courses/:id/edit" element={<CourseEdit />} />
        <Route path="staff" element={<Staff />} />
        <Route path="staff/new" element={<StaffNew />} />
        <Route path="staff/:id/edit" element={<StaffEdit />} />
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
        <Route path="courses" element={<StudentCourses />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
