import React, { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import { SocketProvider } from './context/SocketContext';
import Login from './pages/Login';
import PublicTeacherForm from './pages/PublicTeacherForm';
import PublicAdmissionForm from './pages/admissions/PublicAdmissionForm';
import { prefetchPublicFormFromUrl } from './utils/publicFormPrefetch';
import PremiumLockScreen from './components/PremiumLockScreen';
import { isModuleUnlocked } from './utils/moduleAccess';

// Immediately kick off /form-options network call when user opens a public link
prefetchPublicFormFromUrl();

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Admissions = lazy(() => import('./pages/Admissions'));
const Students = lazy(() => import('./pages/Students'));
const Academics = lazy(() => import('./pages/Academics'));
const Teachers = lazy(() => import('./pages/Teachers'));
const Hods = lazy(() => import('./pages/Hods'));
const Roles = lazy(() => import('./pages/Roles'));
const Employees = lazy(() => import('./pages/Employees'));
const Fees = lazy(() => import('./pages/Fees'));
const Library = lazy(() => import('./pages/Library'));
const Hostel = lazy(() => import('./pages/Hostel'));
const Reports = lazy(() => import('./pages/Reports'));
const Notice = lazy(() => import('./pages/Notice'));
const Complaints = lazy(() => import('./pages/Complaints'));
const Profile = lazy(() => import('./pages/Profile'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Assignments = lazy(() => import('./pages/Assignments'));
const StudyMaterials = lazy(() => import('./pages/StudyMaterials'));
const TeacherOnboarding = lazy(() => import('./pages/TeacherOnboarding'));

// Admissions Pages
const AdmissionsDashboard = lazy(() => import('./pages/admissions/Dashboard'));
const Applications = lazy(() => import('./pages/admissions/Applications'));
const ApprovedApplications = lazy(() => import('./pages/admissions/ApprovedApplications'));
const RejectedApplications = lazy(() => import('./pages/admissions/RejectedApplications'));
const NewAdmission = lazy(() => import('./pages/admissions/NewAdmission'));
const AdmissionReports = lazy(() => import('./pages/admissions/AdmissionReports'));

// Library Pages
const LibraryDashboard = lazy(() => import('./pages/library/Dashboard'));
const LibraryBooks = lazy(() => import('./pages/library/Books'));
const LibraryIssueReturn = lazy(() => import('./pages/library/IssueReturn'));
const LibraryFines = lazy(() => import('./pages/library/Fines'));
const LibraryLostDamaged = lazy(() => import('./pages/library/LostDamaged'));
const LibraryReports = lazy(() => import('./pages/library/Reports'));
const LibraryComplaints = lazy(() => import('./pages/library/Complaints'));

// Hostel Warden Pages
const HostelWardenDashboard = lazy(() => import('./pages/hostel-warden/Dashboard'));
const HostelWardenRooms = lazy(() => import('./pages/hostel-warden/Rooms'));
const HostelWardenAllotment = lazy(() => import('./pages/hostel-warden/Allotment'));
const HostelWardenCheckInOut = lazy(() => import('./pages/hostel-warden/CheckInOut'));
const HostelWardenLeaveOuting = lazy(() => import('./pages/hostel-warden/LeaveOuting'));
const HostelWardenVisitors = lazy(() => import('./pages/hostel-warden/Visitors'));
const HostelWardenComplaints = lazy(() => import('./pages/hostel-warden/Complaints'));
const HostelWardenIncidents = lazy(() => import('./pages/hostel-warden/Incidents'));
const HostelWardenInventory = lazy(() => import('./pages/hostel-warden/Inventory'));
const HostelWardenNotices = lazy(() => import('./pages/hostel-warden/Notices'));
const HostelWardenAttendance = lazy(() => import('./pages/hostel-warden/Attendance'));
const HostelWardenReports = lazy(() => import('./pages/hostel-warden/Reports'));

// Mess Manager Pages
const MessDashboard = lazy(() => import('./pages/mess/Dashboard'));
const MessMealMenu = lazy(() => import('./pages/mess/MealMenu'));
const MessStudents = lazy(() => import('./pages/mess/MessStudents'));
const MessStockInventory = lazy(() => import('./pages/mess/StockInventory'));
const MessDailyConsumption = lazy(() => import('./pages/mess/DailyConsumption'));
const MessPurchaseRequests = lazy(() => import('./pages/mess/PurchaseRequests'));
const MessComplaints = lazy(() => import('./pages/mess/Complaints'));
const MessReports = lazy(() => import('./pages/mess/Reports'));

// Additional Campus Modules
const LabDashboard = lazy(() => import('./pages/lab/Dashboard'));
const WorkshopDashboard = lazy(() => import('./pages/workshop/Dashboard'));
const PlacementDashboard = lazy(() => import('./pages/placement/Dashboard'));
const ReceptionistDashboard = lazy(() => import('./pages/receptionist/Dashboard'));
const SecurityDashboard = lazy(() => import('./pages/security/Dashboard'));

// Student Portal Pages
const StudentDashboard = lazy(() => import('./pages/student-portal/Dashboard'));
const StudentAttendance = lazy(() => import('./pages/student-portal/Attendance'));
const StudentProfile = lazy(() => import('./pages/student-portal/Profile'));
const StudentAssignments = lazy(() => import('./pages/student-portal/Assignments'));
const StudentStudyMaterials = lazy(() => import('./pages/student-portal/StudyMaterials'));
const StudentHostel = lazy(() => import('./pages/student-portal/Hostel'));
const StudentPlacement = lazy(() => import('./pages/student-portal/Placement'));
const StudentComplaints = lazy(() => import('./pages/student-portal/Complaints'));
const StudentNotices = lazy(() => import('./pages/student-portal/Notices'));
const ScanAttendance = lazy(() => import('./pages/student-portal/ScanAttendance'));

// Teacher Portal Pages
const TeacherDashboard = lazy(() => import('./pages/teacher-portal/Dashboard'));
const MyClasses = lazy(() => import('./pages/teacher-portal/MyClasses'));
const TeacherStudents = lazy(() => import('./pages/teacher-portal/Students'));
const TeacherAttendance = lazy(() => import('./pages/teacher-portal/Attendance'));
const TeacherNotices = lazy(() => import('./pages/teacher-portal/Notices'));
const TeacherStudyMaterials = lazy(() => import('./pages/teacher-portal/StudyMaterials'));
const TeacherAssignments = lazy(() => import('./pages/teacher-portal/Assignments'));
const TeacherComplaints = lazy(() => import('./pages/teacher-portal/Complaints'));

const RouteLoader = () => (
  <div className="flex items-center justify-center h-64">
    <div className="w-7 h-7 border-3 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

// Dynamic Premium Route Guard based on College License
const PremiumGuard = ({ moduleKey, moduleName, children }) => {
  const [, setTick] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setTick(t => t + 1);
    window.addEventListener('college_modules_updated', handleUpdate);
    return () => window.removeEventListener('college_modules_updated', handleUpdate);
  }, []);

  if (isModuleUnlocked(moduleKey)) {
    return children;
  }
  return <PremiumLockScreen moduleName={moduleName} moduleKey={moduleKey} />;
};

function App() {
  return (
    <Router>
      <Toaster position="top-right" />
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          {/* Login - outside Layout (no sidebar/header) */}
          <Route path="/login" element={<Login />} />
          
          {/* Public Routes */}
          <Route path="/public/admission/:collegeId" element={<PublicAdmissionForm />} />
          <Route path="/public/teacher/:collegeId" element={<PublicTeacherForm />} />

          {/* Protected Routes - inside Layout */}
          <Route path="/*" element={
            <PrivateRoute>
              <SocketProvider>
                <Layout>
                  <Suspense fallback={<RouteLoader />}>
                    <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                
                {/* ── CORE ERP FEATURES (100% UNLOCKED & ACTIVE) ──────── */}
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/admissions" element={<Admissions />} />
                <Route path="/students" element={<Students />} />
                <Route path="/academics" element={<Academics />} />
                <Route path="/teachers" element={<Teachers />} />
                <Route path="/teachers/onboarding" element={<TeacherOnboarding />} />
                <Route path="/hod" element={<Hods />} />
                <Route path="/roles" element={<Roles />} />
                <Route path="/employees" element={<Employees />} />
                <Route path="/fees" element={<Fees />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/notice" element={<Notice />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/assignments" element={<Assignments />} />
                <Route path="/study-materials" element={<StudyMaterials />} />

                {/* Admissions Specific Routes (Core) */}
                <Route path="/admissions/dashboard" element={<AdmissionsDashboard />} />
                <Route path="/admissions/applications" element={<Applications />} />
                <Route path="/admissions/approved" element={<ApprovedApplications />} />
                <Route path="/admissions/rejected" element={<RejectedApplications />} />
                <Route path="/admissions/new" element={<NewAdmission />} />
                <Route path="/admissions/reports" element={<AdmissionReports />} />

                {/* ── PREMIUM CAMPUS FEATURES (DYNAMICALLY LICENSED BY COLLEGE) ────── */}
                
                {/* Library Pages */}
                <Route path="/library" element={<PremiumGuard moduleKey="library" moduleName="Library Management"><Library /></PremiumGuard>} />
                <Route path="/library/dashboard" element={<PremiumGuard moduleKey="library" moduleName="Library Dashboard"><LibraryDashboard /></PremiumGuard>} />
                <Route path="/library/books" element={<PremiumGuard moduleKey="library" moduleName="Library Books Catalog"><LibraryBooks /></PremiumGuard>} />
                <Route path="/library/issue-return" element={<PremiumGuard moduleKey="library" moduleName="Issue & Return Desk"><LibraryIssueReturn /></PremiumGuard>} />
                <Route path="/library/fines" element={<PremiumGuard moduleKey="library" moduleName="Library Penalties & Fines"><LibraryFines /></PremiumGuard>} />
                <Route path="/library/lost-damaged" element={<PremiumGuard moduleKey="library" moduleName="Lost & Damaged Books"><LibraryLostDamaged /></PremiumGuard>} />
                <Route path="/library/complaints" element={<PremiumGuard moduleKey="library" moduleName="Library Complaints"><LibraryComplaints /></PremiumGuard>} />
                <Route path="/library/reports" element={<PremiumGuard moduleKey="library" moduleName="Library Analytics Reports"><LibraryReports /></PremiumGuard>} />

                {/* Hostel Pages */}
                <Route path="/hostel" element={<PremiumGuard moduleKey="hostel" moduleName="Hostel Management"><Hostel /></PremiumGuard>} />
                <Route path="/hostel-warden/dashboard" element={<PremiumGuard moduleKey="hostel" moduleName="Hostel Dashboard"><HostelWardenDashboard /></PremiumGuard>} />
                <Route path="/hostel-warden/rooms" element={<PremiumGuard moduleKey="hostel" moduleName="Rooms & Beds Management"><HostelWardenRooms /></PremiumGuard>} />
                <Route path="/hostel-warden/allotment" element={<PremiumGuard moduleKey="hostel" moduleName="Student Allotment"><HostelWardenAllotment /></PremiumGuard>} />
                <Route path="/hostel-warden/check-in-out" element={<PremiumGuard moduleKey="hostel" moduleName="Student In / Out Management"><HostelWardenCheckInOut /></PremiumGuard>} />
                <Route path="/hostel-warden/leave-outing" element={<PremiumGuard moduleKey="hostel" moduleName="Leave & Outing Management"><HostelWardenLeaveOuting /></PremiumGuard>} />
                <Route path="/hostel-warden/visitors" element={<PremiumGuard moduleKey="security" moduleName="Visitor Management"><HostelWardenVisitors /></PremiumGuard>} />
                <Route path="/hostel-warden/complaints" element={<PremiumGuard moduleKey="complaints" moduleName="Hostel Complaints"><HostelWardenComplaints /></PremiumGuard>} />
                <Route path="/hostel-warden/incidents" element={<PremiumGuard moduleKey="hostel" moduleName="Discipline & Incident Tracking"><HostelWardenIncidents /></PremiumGuard>} />
                <Route path="/hostel-warden/inventory" element={<PremiumGuard moduleKey="hostel" moduleName="Hostel Assets & Inventory"><HostelWardenInventory /></PremiumGuard>} />
                <Route path="/hostel-warden/notices" element={<PremiumGuard moduleKey="hostel" moduleName="Hostel Notice Board"><HostelWardenNotices /></PremiumGuard>} />
                <Route path="/hostel-warden/attendance" element={<PremiumGuard moduleKey="hostel" moduleName="Hostel Night Attendance"><HostelWardenAttendance /></PremiumGuard>} />
                <Route path="/hostel-warden/reports" element={<PremiumGuard moduleKey="hostel" moduleName="Hostel Analytics Reports"><HostelWardenReports /></PremiumGuard>} />

                {/* Mess Pages */}
                <Route path="/mess/dashboard" element={<PremiumGuard moduleKey="mess" moduleName="Mess Dashboard"><MessDashboard /></PremiumGuard>} />
                <Route path="/mess/menu" element={<PremiumGuard moduleKey="mess" moduleName="Mess Meal Menu"><MessMealMenu /></PremiumGuard>} />
                <Route path="/mess/students" element={<PremiumGuard moduleKey="mess" moduleName="Mess Enrolled Students"><MessStudents /></PremiumGuard>} />
                <Route path="/mess/stock" element={<PremiumGuard moduleKey="mess" moduleName="Mess Stock & Inventory"><MessStockInventory /></PremiumGuard>} />
                <Route path="/mess/consumption" element={<PremiumGuard moduleKey="mess" moduleName="Daily Food Consumption"><MessDailyConsumption /></PremiumGuard>} />
                <Route path="/mess/purchases" element={<PremiumGuard moduleKey="mess" moduleName="Mess Purchase Requests"><MessPurchaseRequests /></PremiumGuard>} />
                <Route path="/mess/complaints" element={<PremiumGuard moduleKey="mess" moduleName="Mess Food Complaints"><MessComplaints /></PremiumGuard>} />
                <Route path="/mess/reports" element={<PremiumGuard moduleKey="mess" moduleName="Mess Analytics Reports"><MessReports /></PremiumGuard>} />

                {/* Complaint & Discipline */}
                <Route path="/complaints" element={<PremiumGuard moduleKey="complaints" moduleName="Complaint & Discipline Management"><Complaints /></PremiumGuard>} />

                {/* Additional Campus Management Modules */}
                <Route path="/lab/*" element={<PremiumGuard moduleKey="all" moduleName="Lab Management"><LabDashboard /></PremiumGuard>} />
                <Route path="/workshop/*" element={<PremiumGuard moduleKey="all" moduleName="Workshop Management"><WorkshopDashboard /></PremiumGuard>} />
                <Route path="/placement/*" element={<PremiumGuard moduleKey="all" moduleName="Placement Officer Portal"><PlacementDashboard /></PremiumGuard>} />
                <Route path="/receptionist/*" element={<PremiumGuard moduleKey="all" moduleName="Receptionist & Front Desk"><ReceptionistDashboard /></PremiumGuard>} />
                <Route path="/security/*" element={<PremiumGuard moduleKey="security" moduleName="Campus Security & Gatepass"><SecurityDashboard /></PremiumGuard>} />

                {/* Student Portal Specific Routes */}
                <Route path="/student-portal/attendance/scan" element={<ScanAttendance />} />
                <Route path="/student/dashboard" element={<StudentDashboard />} />
                <Route path="/student-portal/dashboard" element={<StudentDashboard />} />
                <Route path="/student/attendance" element={<StudentAttendance />} />
                <Route path="/student-portal/attendance" element={<StudentAttendance />} />
                <Route path="/student/profile" element={<StudentProfile />} />
                <Route path="/student-portal/profile" element={<StudentProfile />} />
                <Route path="/student/assignments" element={<StudentAssignments />} />
                <Route path="/student-portal/assignments" element={<StudentAssignments />} />
                <Route path="/student/materials" element={<StudentStudyMaterials />} />
                <Route path="/student-portal/materials" element={<StudentStudyMaterials />} />
                <Route path="/student/hostel" element={<StudentHostel />} />
                <Route path="/student-portal/hostel" element={<StudentHostel />} />
                <Route path="/student/placement" element={<StudentPlacement />} />
                <Route path="/student-portal/placement" element={<StudentPlacement />} />
                <Route path="/student/complaints" element={<StudentComplaints />} />
                <Route path="/student-portal/complaints" element={<StudentComplaints />} />
                <Route path="/student/notices" element={<StudentNotices />} />
                <Route path="/student-portal/notices" element={<StudentNotices />} />

                {/* Teacher Portal Specific Routes */}
                <Route path="/teacher-portal/dashboard" element={<TeacherDashboard />} />
                <Route path="/teacher-portal/my-classes" element={<MyClasses />} />
                <Route path="/teacher-portal/students" element={<TeacherStudents />} />
                <Route path="/teacher-portal/attendance" element={<TeacherAttendance />} />
                <Route path="/teacher-portal/notices" element={<TeacherNotices />} />
                <Route path="/teacher-portal/study-materials" element={<TeacherStudyMaterials />} />
                <Route path="/teacher-portal/assignments" element={<TeacherAssignments />} />
                    <Route path="/teacher-portal/complaints" element={<TeacherComplaints />} />
                  </Routes>
                </Suspense>
              </Layout>
            </SocketProvider>
          </PrivateRoute>
        } />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
