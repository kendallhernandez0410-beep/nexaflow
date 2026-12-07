import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';

import CandidateLayout from '../layouts/CandidateLayout';
import RecruiterLayout from '../layouts/RecruiterLayout';

// Bloque Público / Auth
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import RecoverPasswordPage from '../pages/auth/RecoverPasswordPage';

// Portal del Candidato
import CandidateDashboardPage from '../pages/candidate/CandidateDashboardPage';
import JobsCatalogPage from '../pages/candidate/JobsCatalogPage';
import SavedJobsPage from '../pages/candidate/SavedJobsPage';
import MyApplicationsPage from '../pages/candidate/MyApplicationsPage';
import CandidateInterviewsPage from '../pages/candidate/CandidateInterviewsPage';
import CandidateEvaluationsPage from '../pages/candidate/CandidateEvaluationsPage';
import MessagesPage from '../pages/candidate/MessagesPage';
import ProfilePage from '../pages/candidate/ProfilePage';
import CandidateAiHelpPage from '../pages/candidate/CandidateAiHelpPage';
import PrivacyArcoPage from '../pages/candidate/PrivacyArcoPage';

// Panel del Reclutador / Admin
import RecruiterDashboardPage from '../pages/recruiter/RecruiterDashboardPage';
import RecruiterJobsPage from '../pages/recruiter/RecruiterJobsPage';
import RecruiterCandidatesPage from '../pages/recruiter/RecruiterCandidatesPage';
import KanbanFunnelPage from '../pages/recruiter/KanbanFunnelPage';
import RecruiterCalendarPage from '../pages/recruiter/RecruiterCalendarPage';
import RecruiterEvaluationsPage from '../pages/recruiter/RecruiterEvaluationsPage';
import AiCopilotPage from '../pages/recruiter/AiCopilotPage';
import ReportsPage from '../pages/recruiter/ReportsPage';
import FinancePage from '../pages/recruiter/FinancePage';
import LegalAuditPage from '../pages/recruiter/LegalAuditPage';
import SettingsUsersPage from '../pages/recruiter/SettingsUsersPage';

import { AUTH_ROUTES, CANDIDATE_ROUTES, RECRUITER_ROUTES } from './routePaths';

const AppRouter: React.FC = () => (
  <Routes>
    {/* Bloque Público y Autenticación */}
    <Route path={AUTH_ROUTES.LOGIN} element={<LoginPage />} />
    <Route path={AUTH_ROUTES.REGISTER} element={<RegisterPage />} />
    <Route path={AUTH_ROUTES.RECOVER_PASSWORD} element={<RecoverPasswordPage />} />

    {/* Portal del Candidato (Protegido por rol 'candidato') */}
    <Route element={<ProtectedRoute allowedRoles={['candidato']} />}>
      <Route element={<CandidateLayout />}>
        <Route path={CANDIDATE_ROUTES.DASHBOARD} element={<CandidateDashboardPage />} />
        <Route path={CANDIDATE_ROUTES.JOBS} element={<JobsCatalogPage />} />
        <Route path={CANDIDATE_ROUTES.SAVED_JOBS} element={<SavedJobsPage />} />
        <Route path={CANDIDATE_ROUTES.APPLICATIONS} element={<MyApplicationsPage />} />
        <Route path={CANDIDATE_ROUTES.INTERVIEWS} element={<CandidateInterviewsPage />} />
        <Route path={CANDIDATE_ROUTES.EVALUATIONS} element={<CandidateEvaluationsPage />} />
        <Route path={CANDIDATE_ROUTES.MESSAGES} element={<MessagesPage />} />
        <Route path={CANDIDATE_ROUTES.PROFILE} element={<ProfilePage />} />
        <Route path={CANDIDATE_ROUTES.AI_HELP} element={<CandidateAiHelpPage />} />
        <Route path={CANDIDATE_ROUTES.PRIVACY_ARCO} element={<PrivacyArcoPage />} />
      </Route>
    </Route>

    {/* Panel del Reclutador / Admin (Protegido por roles 'reclutador' y 'admin') */}
    <Route element={<ProtectedRoute allowedRoles={['reclutador', 'admin']} />}>
      <Route path={RECRUITER_ROUTES.BASE} element={<RecruiterLayout />}>
        <Route index element={<Navigate to={RECRUITER_ROUTES.DASHBOARD} replace />} />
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
    <Route path="/" element={<Navigate to={AUTH_ROUTES.LOGIN} replace />} />
    <Route path="*" element={<Navigate to={AUTH_ROUTES.LOGIN} replace />} />
  </Routes>
);

export default AppRouter;
