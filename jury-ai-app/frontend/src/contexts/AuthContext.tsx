import { api } from '../services/api';
import React, { createContext, useContext, useReducer, useEffect } from 'react';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'lawyer' | 'admin';
  avatar?: string;
  canPublishLegalContent?: boolean;
  isEmailVerified: boolean;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

type ApiResponse = { success: boolean; user?: any; message?: string };

type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'UPDATE_USER'; payload: Partial<User> }
  | { type: 'LOGOUT' };

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_USER':
      return {
        ...state,
        user: action.payload,
        isAuthenticated: !!action.payload,
        isLoading: false
      };
    case 'UPDATE_USER':
      return {
        ...state,
        user: state.user ? { ...state.user, ...action.payload } : null
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false
      };
    default:
      return state;
  }
};

const initialState: AuthState = {
  user: null,
  isLoading: true,
  isAuthenticated: false
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      dispatch({ type: 'SET_LOADING', payload: false });
      return;
    }

    const controller = new AbortController();
    const current = () => !controller.signal.aborted && localStorage.getItem('token') === token;
    api.get<ApiResponse>('/auth/profile', { signal: controller.signal, timeout: 15000 })
      .then(({ data }) => {
        if (current() && data.success && data.user?.id) {
          dispatch({ type: 'SET_USER', payload: data.user });
        }
      })
      .catch(error => {
        if (current() && [401, 403].includes(error.response?.status)) {
          localStorage.removeItem('token');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) dispatch({ type: 'SET_LOADING', payload: false });
      });
    return () => controller.abort();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    const data = response.data as any;
    
    if (data.success && data.token && data.user) {
      localStorage.setItem('token', data.token);
      dispatch({ type: 'SET_USER', payload: data.user });
    } else {
      throw new Error(data.message || 'Login failed');
    }
  };

  const register = async (name: string, email: string, password: string, role: string = 'user') => {
    const response = await api.post('/auth/register', { name, email, password, role });
    const data = response.data as any;
    
    if (data.success && data.token && data.user) {
      localStorage.setItem('token', data.token);
      dispatch({ type: 'SET_USER', payload: data.user });
    } else {
      throw new Error(data.message || 'Registration failed');
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout', undefined, { timeout: 10000 });
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      dispatch({ type: 'LOGOUT' });
    }
  };

  const updateUser = (userData: Partial<User>) => {
    // When called with a full user object (from login/register), set it as the full user
    if (userData && userData.id) {
      dispatch({ type: 'SET_USER', payload: userData as User });
    } else {
      // Otherwise, just update partial fields
      dispatch({ type: 'UPDATE_USER', payload: userData });
    }
  };

  const value: AuthContextType = {
    ...state,
    login,
    register,
    logout,
    updateUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
