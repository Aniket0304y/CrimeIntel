import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";

import LandingPage from "./pages/LandingPage.jsx";
import ReportPage from "./pages/ReportPage.jsx";
import ReportSubmittedPage from "./pages/ReportSubmittedPage.jsx";
import TrackReportPage from "./pages/TrackReportPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import OfficerDashboard from "./pages/OfficerDashboard.jsx";
import CrimeMapPage from "./pages/CrimeMapPage.jsx";
import AnalyticsPage from "./pages/AnalyticsPage.jsx";
import CaseDetailsPage from "./pages/CaseDetailsPage.jsx";
import PredictionDashboard from "./pages/PredictionDashboard.jsx";
import ModelPerformancePage from "./pages/ModelPerformancePage.jsx";
import AboutPage from "./pages/AboutPage.jsx";

function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-10 text-center">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/report" element={<ReportPage />} />
      <Route path="/report/submitted" element={<ReportSubmittedPage />} />
      <Route path="/track" element={<TrackReportPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/about" element={<AboutPage />} />

      <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/officer" element={<ProtectedRoute roles={["officer", "admin"]}><OfficerDashboard /></ProtectedRoute>} />
      <Route path="/map" element={<ProtectedRoute roles={["officer", "admin"]}><CrimeMapPage /></ProtectedRoute>} />
      <Route path="/analytics" element={<ProtectedRoute roles={["officer", "admin"]}><AnalyticsPage /></ProtectedRoute>} />
      <Route path="/case/:id" element={<ProtectedRoute roles={["officer", "admin"]}><CaseDetailsPage /></ProtectedRoute>} />
      <Route path="/predictions" element={<ProtectedRoute roles={["officer", "admin"]}><PredictionDashboard /></ProtectedRoute>} />
      <Route path="/model-performance" element={<ProtectedRoute roles={["admin"]}><ModelPerformancePage /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
