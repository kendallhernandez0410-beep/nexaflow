import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { AppDataProvider } from './context/AppDataContext';
import ProtectedRoute from './components/ProtectedRoute';

import CandidateLayout from './layouts/CandidateLayout';
import RecruiterLayout from './layouts/RecruiterLayout';

// Bloque Público / Auth
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import RecoverPasswordPage from './pages/auth/RecoverPasswordPage';

// Portal del Candidato
import CandidateDashboardPage from './pages/candidate/CandidateDashboardPage';
import JobsCatalogPage from './pages/candidate/JobsCatalogPage';
import SavedJobsPage from './pages/candidate/SavedJobsPage';
import MyApplicationsPage from './pages/candidate/MyApplicationsPage';
import CandidateInterviewsPage from './pages/candidate/CandidateInterviewsPage';
import CandidateEvaluationsPage from './pages/candidate/CandidateEvaluationsPage';
import MessagesPage from './pages/candidate/MessagesPage';
import ProfilePage from './pages/candidate/ProfilePage';
import CandidateAiHelpPage from './pages/candidate/CandidateAiHelpPage';
import PrivacyArcoPage from './pages/candidate/PrivacyArcoPage';

// Panel del Reclutador / Admin
import RecruiterDashboardPage from './pages/recruiter/RecruiterDashboardPage';
import RecruiterJobsPage from './pages/recruiter/RecruiterJobsPage';
import RecruiterCandidatesPage from './pages/recruiter/RecruiterCandidatesPage';
import KanbanFunnelPage from './pages/recruiter/KanbanFunnelPage';
import RecruiterCalendarPage from './pages/recruiter/RecruiterCalendarPage';
import RecruiterEvaluationsPage from './pages/recruiter/RecruiterEvaluationsPage';
import AiCopilotPage from './pages/recruiter/AiCopilotPage';
import ReportsPage from './pages/recruiter/ReportsPage';
import FinancePage from './pages/recruiter/FinancePage';
import LegalAuditPage from './pages/recruiter/LegalAuditPage';
import SettingsUsersPage from './pages/recruiter/SettingsUsersPage';

const App: React.FC = () => (
  <BrowserRouter>
    <ToastProvider>
      <AuthProvider>
        <AppDataProvider>
          <Routes>
            {/* Bloque Público y Autenticación */}
            <Route path="/ingresar" element={<LoginPage />} />
            <Route path="/registro" element={<RegisterPage />} />
            <Route path="/recuperar-clave" element={<RecoverPasswordPage />} />

            {/* Portal del Candidato (Protegido por rol 'candidato') */}
            <Route element={<ProtectedRoute allowedRoles={['candidato']} />}>
              <Route element={<CandidateLayout />}>
                <Route path="/inicio" element={<CandidateDashboardPage />} />
                <Route path="/vacantes" element={<JobsCatalogPage />} />
                <Route path="/guardadas" element={<SavedJobsPage />} />
                <Route path="/mis-postulaciones" element={<MyApplicationsPage />} />
                <Route path="/entrevistas" element={<CandidateInterviewsPage />} />
                <Route path="/evaluaciones" element={<CandidateEvaluationsPage />} />
                <Route path="/mensajes" element={<MessagesPage />} />
                <Route path="/mi-perfil" element={<ProfilePage />} />
                <Route path="/ayuda" element={<CandidateAiHelpPage />} />
                <Route path="/privacidad" element={<PrivacyArcoPage />} />
              </Route>
            </Route>

            {/* Panel del Reclutador / Admin (Protegido por roles 'reclutador' y 'admin') */}
            <Route element={<ProtectedRoute allowedRoles={['reclutador', 'admin']} />}>
              <Route path="/panel" element={<RecruiterLayout />}>
                <Route index element={<Navigate to="/panel/resumen" replace />} />
                <Route path="resumen" element={<RecruiterDashboardPage />} />
                <Route path="vacantes" element={<RecruiterJobsPage />} />
                <Route path="candidatos" element={<RecruiterCandidatesPage />} />
                <Route path="embudo" element={<KanbanFunnelPage />} />
                <Route path="calendario" element={<RecruiterCalendarPage />} />
                <Route path="evaluaciones" element={<RecruiterEvaluationsPage />} />
                <Route path="asistente" element={<AiCopilotPage />} />
                <Route path="reportes" element={<ReportsPage />} />
                <Route path="finanzas" element={<FinancePage />} />
                <Route path="legal" element={<LegalAuditPage />} />
                <Route path="ajustes" element={<SettingsUsersPage />} />
              </Route>
            </Route>

            {/* Redirección por defecto */}
            <Route path="/" element={<Navigate to="/ingresar" replace />} />
            <Route path="*" element={<Navigate to="/ingresar" replace />} />
          </Routes>
        </AppDataProvider>
      </AuthProvider>
    </ToastProvider>
  </BrowserRouter>
);

export default App;
