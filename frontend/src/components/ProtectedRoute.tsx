import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/ingresar" replace />;
  }

  if (!allowedRoles.includes(user.rol)) {
    const fallbackRoute = user.rol === 'candidato' ? '/inicio' : '/panel/resumen';
    return <Navigate to={fallbackRoute} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
