import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';
import LoadingSpinner from '../components/LoadingSpinner';
import { AUTH_ROUTES, CANDIDATE_ROUTES, PUBLIC_ROUTES, RECRUITER_ROUTES } from './routePaths';

// Layouts con carga diferida
const CandidateLayout = lazy(() => import('../layouts/CandidateLayout'));
const RecruiterLayout = lazy(() => import('../layouts/RecruiterLayout'));

// Bloque Público / Auth
const LandingPage = lazy(() => import('../pages/public/LandingPage'));
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'));
const RecoverPasswordPage = lazy(() => import('../pages/auth/RecoverPasswordPage'));

// Portal del Candidato
const CandidateDashboardPage = lazy(() => import('../pages/candidate/CandidateDashboardPage'));
const JobsCatalogPage = lazy(() => import('../pages/candidate/JobsCatalogPage'));
const CareerPathPage = lazy(() => import('../pages/candidate/CareerPathPage'));
const SavedJobsPage = lazy(() => import('../pages/candidate/SavedJobsPage'));
const MyApplicationsPage = lazy(() => import('../pages/candidate/MyApplicationsPage'));
const CandidateInterviewsPage = lazy(() => import('../pages/candidate/CandidateInterviewsPage'));
const CandidateEvaluationsPage = lazy(() => import('../pages/candidate/CandidateEvaluationsPage'));
const MessagesPage = lazy(() => import('../pages/candidate/MessagesPage'));
const ProfilePage = lazy(() => import('../pages/candidate/ProfilePage'));
const CandidateAiHelpPage = lazy(() => import('../pages/candidate/CandidateAiHelpPage'));
const PrivacyArcoPage = lazy(() => import('../pages/candidate/PrivacyArcoPage'));

// Panel del Reclutador / Admin
const RecruiterDashboardPage = lazy(() => import('../pages/recruiter/RecruiterDashboardPage'));
const RecruiterJobsPage = lazy(() => import('../pages/recruiter/RecruiterJobsPage'));
const RecruiterCandidatesPage = lazy(() => import('../pages/recruiter/RecruiterCandidatesPage'));
const RecruiterArchivePage = lazy(() => import('../pages/recruiter/RecruiterArchivePage'));
const KanbanFunnelPage = lazy(() => import('../pages/recruiter/KanbanFunnelPage'));
const RecruiterCalendarPage = lazy(() => import('../pages/recruiter/RecruiterCalendarPage'));
const RecruiterEvaluationsPage = lazy(() => import('../pages/recruiter/RecruiterEvaluationsPage'));
const AiCopilotPage = lazy(() => import('../pages/recruiter/AiCopilotPage'));
const ReportsPage = lazy(() => import('../pages/recruiter/ReportsPage'));
const FinancePage = lazy(() => import('../pages/recruiter/FinancePage'));
const LegalAuditPage = lazy(() => import('../pages/recruiter/LegalAuditPage'));
const SettingsUsersPage = lazy(() => import('../pages/recruiter/SettingsUsersPage'));
const AdminAiAnalyticsPage = lazy(() => import('../pages/admin/AdminAiAnalyticsPage'));

const PageFallback: React.FC = () => (
  <div className="flex min-h-[50vh] items-center justify-center">
    <LoadingSpinner label="Cargando vista..." />
  </div>
);

const AppRouter: React.FC = () => (
  <Suspense fallback={<PageFallback />}>
    <Routes>
      {/* Bloque Público y Autenticación */}
      <Route path={PUBLIC_ROUTES.HOME} element={<LandingPage />} />
      <Route path={AUTH_ROUTES.LOGIN} element={<LoginPage />} />
      <Route path={AUTH_ROUTES.REGISTER} element={<RegisterPage />} />
      <Route path={AUTH_ROUTES.RECOVER_PASSWORD} element={<RecoverPasswordPage />} />

      {/* Portal del Candidato (Protegido por rol 'candidato') */}
      <Route element={<ProtectedRoute allowedRoles={['candidato']} />}>
        <Route element={<CandidateLayout />}>
          <Route path={CANDIDATE_ROUTES.DASHBOARD} element={<CandidateDashboardPage />} />
          <Route path={CANDIDATE_ROUTES.JOBS} element={<JobsCatalogPage />} />
          <Route path={CANDIDATE_ROUTES.CAREER_PATH} element={<CareerPathPage />} />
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
          <Route path="archivo" element={<RecruiterArchivePage />} />
          <Route path="embudo" element={<KanbanFunnelPage />} />
          <Route path="calendario" element={<RecruiterCalendarPage />} />
          <Route path="evaluaciones" element={<RecruiterEvaluationsPage />} />
          <Route path="asistente" element={<AiCopilotPage />} />
          <Route path="reportes" element={<ReportsPage />} />
          {/* Módulos de gobernanza exclusivos para rol 'admin' */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="analitica-ia" element={<AdminAiAnalyticsPage />} />
            <Route path="finanzas" element={<FinancePage />} />
            <Route path="legal" element={<LegalAuditPage />} />
            <Route path="ajustes" element={<SettingsUsersPage />} />
          </Route>
        </Route>
      </Route>

      {/* Redirección por defecto */}
      <Route path="*" element={<Navigate to={PUBLIC_ROUTES.HOME} replace />} />
    </Routes>
  </Suspense>
);

export default AppRouter;
