import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient, { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/axiosClient';
import { AuthUser, PortalType, UserRole } from '../types';
import { useToast } from './ToastContext';

interface RegisterPayload {
  nombreCompleto: string;
  correo: string;
  password: string;
  telefono?: string;
  cedula?: string;
  aceptoPoliticaPrivacidad: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (correo: string, password: string, tipoPortal: PortalType) => Promise<void>;
  loginDemo: (rol: UserRole) => void;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: (silent?: boolean) => void;
  updateUserProfile: (patch: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const decodeJwtExp = (token: string): number | null => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
};

const isTokenExpired = (token: string): boolean => {
  if (token.startsWith('demo-jwt-')) return false;
  const exp = decodeJwtExp(token);
  if (!exp) return false;
  return Date.now() >= exp * 1000;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const toast = useToast();

  const [token, setToken] = useState<string | null>(() => {
    const saved = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (saved && isTokenExpired(saved)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
    return saved;
  });

  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState(false);

  const persistSession = useCallback((nextToken: string, nextUser: AuthUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(
    (silent = false) => {
      const currentToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (currentToken && !currentToken.startsWith('demo-jwt-')) {
        axiosClient
          .post('/auth/logout', {}, { headers: { Authorization: `Bearer ${currentToken}` } })
          .catch(() => {});
      }
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      setToken(null);
      setUser(null);
      if (!silent) {
        toast.info('Sesión cerrada', 'Has salido de NexaFlow Costa Rica.');
      }
      navigate('/ingresar', { replace: true });
    },
    [navigate, toast]
  );

  // Redirección automática al expirar el JWT (interceptor Axios o vencimiento local)
  useEffect(() => {
    const handleExpired = () => {
      setToken(null);
      setUser(null);
      toast.warning(
        'Sesión expirada',
        'Tu token JWT ha caducado. Por seguridad, inicia sesión nuevamente.'
      );
      navigate('/ingresar', { replace: true });
    };

    window.addEventListener('nexaflow:session-expired', handleExpired);
    return () => window.removeEventListener('nexaflow:session-expired', handleExpired);
  }, [navigate, toast]);

  useEffect(() => {
    if (!token || token.startsWith('demo-jwt-')) return;
    const exp = decodeJwtExp(token);
    if (!exp) return;

    const msRemaining = exp * 1000 - Date.now();
    if (msRemaining <= 0) {
      window.dispatchEvent(new CustomEvent('nexaflow:session-expired'));
      return;
    }

    const timer = window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent('nexaflow:session-expired'));
    }, Math.min(msRemaining, 2147483647));

    return () => window.clearTimeout(timer);
  }, [token]);

  const login = async (correo: string, password: string, tipoPortal: PortalType) => {
    setIsLoading(true);
    try {
      const endpoint =
        tipoPortal === 'candidato' ? '/auth/login/candidato' : '/auth/login/reclutador-admin';

      const { data } = await axiosClient.post(endpoint, { correo, password });
      const payload = data.data;
      const loggedUser: AuthUser = {
        ...payload.usuario,
        titular:
          payload.usuario.rol === 'candidato'
            ? 'Profesional en Tecnología | Costa Rica'
            : 'Especialista de Talento Humano | NexaFlow CR',
        ubicacion: 'San José, Costa Rica',
        habilidades: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
        perfilPublico: true,
      };

      persistSession(payload.token, loggedUser);
      toast.success('¡Bienvenido a NexaFlow!', `Sesión iniciada como ${loggedUser.nombre_completo}`);
      navigate(loggedUser.rol === 'candidato' ? '/inicio' : '/panel/resumen', { replace: true });
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      const message =
        apiErr?.response?.data?.error?.message ||
        'No se pudo iniciar sesión. Verifica tus credenciales o la conexión con la API.';
      toast.error('Error de autenticación', message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const loginDemo = (rol: UserRole) => {
    const demoUser: AuthUser =
      rol === 'candidato'
        ? {
            id: 'demo-cand-01',
            nombre_completo: 'Sofía Mora Jiménez',
            correo: 'sofia.mora@nexaflow.cr',
            rol: 'candidato',
            titular: 'Desarrolladora Full Stack (React & Node.js)',
            telefono: '+506 8845-2210',
            ubicacion: 'Heredia, Costa Rica',
            cedula: '1-1654-0892',
            habilidades: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Tailwind CSS'],
            cv_texto:
              'Ingeniera en Sistemas con 4 años de experiencia en React, TypeScript, Node.js, Express y PostgreSQL. Lideré migración a microservicios y automatización con n8n.',
            perfilPublico: true,
            estado: 'activo',
          }
        : {
            id: 'demo-rec-01',
            nombre_completo: 'Kendall Hernández',
            correo: 'kendall.hernandez@nexaflow.cr',
            rol,
            titular: 'Lead Talent Acquisition & People Analytics',
            telefono: '+506 8712-4490',
            ubicacion: 'San José, Costa Rica',
            cedula: '1-1542-0331',
            habilidades: ['Reclutamiento TI', 'People Analytics', 'Ley N.º 8968'],
            perfilPublico: true,
            estado: 'activo',
          };

    persistSession(`demo-jwt-${rol}-${Date.now()}`, demoUser);
    toast.success(
      'Modo demostración activo',
      `Accediste al portal ${rol === 'candidato' ? 'Candidato' : 'Reclutador / Admin'}.`
    );
    navigate(rol === 'candidato' ? '/inicio' : '/panel/resumen', { replace: true });
  };

  const register = async (payload: RegisterPayload) => {
    setIsLoading(true);
    try {
      const { data } = await axiosClient.post('/auth/register', {
        ...payload,
        rol: 'candidato',
      });
      const resData = data.data;
      const createdUser: AuthUser = {
        ...resData.usuario,
        titular: 'Candidato en NexaFlow Costa Rica',
        ubicacion: 'San José, Costa Rica',
        habilidades: ['JavaScript', 'Comunicación Efectiva'],
        perfilPublico: true,
      };

      persistSession(resData.token, createdUser);
      toast.success(
        'Cuenta creada con éxito',
        'Tu consentimiento Ley N.º 8968 quedó registrado en auditoría legal.'
      );
      navigate('/inicio', { replace: true });
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      const message =
        apiErr?.response?.data?.error?.message ||
        'No fue posible completar el registro. Verifica los datos ingresados.';
      toast.error('Error en el registro', message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const updateUserProfile = (patch: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isLoading,
        login,
        loginDemo,
        register,
        logout,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
};
