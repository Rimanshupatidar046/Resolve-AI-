import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import { SubmitGrievancePage } from './pages/SubmitGrievancePage';
import { TrackComplaintPage } from './pages/TrackComplaintPage';
import { AIIntelligencePage } from './pages/dashboard/AIIntelligencePage';
import { AnalyticsPage } from './pages/dashboard/AnalyticsPage';
import { ComplaintsPage } from './pages/dashboard/ComplaintsPage';
import { OverviewPage } from './pages/dashboard/OverviewPage';
import { PreventionCenterPage } from './pages/dashboard/PreventionCenterPage';
import { ReportsPage } from './pages/dashboard/ReportsPage';
import { RootCausePage } from './pages/dashboard/RootCausePage';
import { SettingsPage } from './pages/dashboard/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/submit" element={<SubmitGrievancePage />} />
        <Route path="/track" element={<TrackComplaintPage />} />

        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="complaints" element={<ComplaintsPage />} />
          <Route path="ai-intelligence" element={<AIIntelligencePage />} />
          <Route path="root-cause" element={<RootCausePage />} />
          <Route path="prevention" element={<PreventionCenterPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
