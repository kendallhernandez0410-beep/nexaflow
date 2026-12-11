import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient, { USER_STORAGE_KEY } from '../api/axiosClient';
import { AuthUser, PortalType } from '../types';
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const toast = useToast();

  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  });

  // El JWT nunca se almacena en localStorage; viaja en cookie httpOnly administrada por el servidor
  const [token, setToken] = useState<string | null>(() => (user ? 'httpOnly-cookie' : null));
  const [isLoading, setIsLoading] = useState(false);

  // Revalidar cookie httpOnly contra /auth/me al recargar la página
  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      if (!localStorage.getItem(USER_STORAGE_KEY)) return;
      try {
        const { data } = await axiosClient.get('/auth/me');
        if (active && data?.ok && data.data) {
          setToken('httpOnly-cookie');
          setUser((prev) => {
            const merged = { ...(prev || {}), ...data.data } as AuthUser;
            localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(merged));
            return merged;
          });
        }
      } catch {
        if (active) {
          localStorage.removeItem(USER_STORAGE_KEY);
          setToken(null);
          setUser(null);
        }
      }
    };
    verifySession();
    return () => {
      active = false;
    };
  }, []);

  const persistSession = useCallback((nextToken: string, nextUser: AuthUser) => {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken || 'httpOnly-cookie');
    setUser(nextUser);
  }, []);

  const logout = useCallback(
    (silent = false) => {
      axiosClient.post('/auth/logout').catch(() => {});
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
    if (!token) return;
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

  // Cierre automático de sesión por inactividad (30 minutos) para proteger sesiones desatendidas
  useEffect(() => {
    if (!token || !user) return;
    const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
    let idleTimer: number;

    const resetIdleTimer = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        toast.warning(
          'Sesión cerrada por inactividad',
          'Por seguridad, tu sesión se cerró tras 30 minutos sin actividad.'
        );
        logout(true);
      }, IDLE_TIMEOUT_MS);
    };

    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));
    resetIdleTimer();

    return () => {
      window.clearTimeout(idleTimer);
      events.forEach((ev) => window.removeEventListener(ev, resetIdleTimer));
    };
  }, [token, user, logout, toast]);

  const login = async (correo: string, password: string, tipoPortal: PortalType) => {
    setIsLoading(true);
    try {
      const primaryEndpoint =
        tipoPortal === 'candidato' ? '/auth/login/candidato' : '/auth/login/reclutador-admin';
      const fallbackEndpoint =
        tipoPortal === 'candidato' ? '/auth/login/reclutador-admin' : '/auth/login/candidato';

      let responseData;
      try {
        const res = await axiosClient.post(primaryEndpoint, { correo, password });
        responseData = res.data;
      } catch (firstErr: unknown) {
        const firstApiErr = firstErr as {
          response?: { status?: number; data?: { error?: { code?: string } } };
        };
        if (
          firstApiErr?.response?.status === 403 &&
          firstApiErr?.response?.data?.error?.code === 'PORTAL_ROLE_MISMATCH'
        ) {
          const retryRes = await axiosClient.post(fallbackEndpoint, { correo, password });
          responseData = retryRes.data;
        } else {
          throw firstErr;
        }
      }

      const payload = responseData.data;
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
