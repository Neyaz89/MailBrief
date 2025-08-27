import * as React from 'react';
import { createContext, useContext, useEffect, useReducer, ReactNode } from 'react';
import { AuthState, AuthUser } from '@shared/gmail';

// Auth Actions
type AuthAction = 
  | { type: 'LOGIN_START' }
  | { type: 'LOGIN_SUCCESS'; payload: AuthUser }
  | { type: 'LOGIN_ERROR'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'REFRESH_TOKEN_SUCCESS'; payload: AuthUser }
  | { type: 'REFRESH_TOKEN_ERROR'; payload: string }
  | { type: 'CLEAR_ERROR' };

// Auth Reducer
const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'LOGIN_START':
      return {
        ...state,
        isLoading: true,
        error: null,
      };
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload,
        isLoading: false,
        error: null,
      };
    case 'LOGIN_ERROR':
      return {
        ...state,
        isAuthenticated: false,
        user: null,
        isLoading: false,
        error: action.payload,
      };
    case 'LOGOUT':
      return {
        ...state,
        isAuthenticated: false,
        user: null,
        isLoading: false,
        error: null,
      };
    case 'REFRESH_TOKEN_SUCCESS':
      return {
        ...state,
        user: action.payload,
        error: null,
      };
    case 'REFRESH_TOKEN_ERROR':
      return {
        ...state,
        error: action.payload,
      };
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null,
      };
    default:
      return state;
  }
};

// Auth Context
interface AuthContextType {
  state: AuthState;
  login: () => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Initial State
const initialState: AuthState = {
  isAuthenticated: false,
  user: null,
  isLoading: false,
  error: null,
};

// Auth Provider Component
interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Check for existing session on mount
  useEffect(() => {
    const checkExistingAuth = () => {
      try {
        const storedUser = localStorage.getItem('gmail_auth_user');
        if (storedUser) {
          const user: AuthUser = JSON.parse(storedUser);
          // Always restore user into state; refresh in background if needed
          dispatch({ type: 'LOGIN_SUCCESS', payload: user });
          if (user.expiresAt <= Date.now()) {
            // Attempt silent refresh; on failure, keep user and surface error
            refreshToken();
          }
        }
      } catch (error) {
        console.error('Error checking existing auth:', error);
        // Do not clear storage automatically; surface error only
        dispatch({ type: 'LOGIN_ERROR', payload: 'Failed to restore previous session' });
      }
    };

    checkExistingAuth();
  }, []);

  const login = async (): Promise<void> => {
    try {
      dispatch({ type: 'LOGIN_START' });

      const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
      const redirectUri = `${window.location.origin}/auth/callback`;

      if (!clientId) {
        throw new Error('Google Client ID not configured. Please check your environment variables.');
      }

      const scope = [
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/userinfo.profile',
      ].join(' ');

      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authUrl.searchParams.set('client_id', clientId);
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', scope);
      authUrl.searchParams.set('access_type', 'offline');
      authUrl.searchParams.set('prompt', 'consent');
      const stateVal = (typeof crypto !== 'undefined' && 'randomUUID' in crypto) ? crypto.randomUUID() : Date.now().toString();
      sessionStorage.setItem('oauth_state', stateVal);
      authUrl.searchParams.set('state', stateVal);

      const popup = window.open(
        authUrl.toString(),
        'gmail_oauth',
        'width=500,height=600,scrollbars=yes,resizable=yes'
      );

      if (!popup) {
        throw new Error('Popup blocked. Please allow popups for this site.');
      }

      let completed = false;
      let checkClosed: number | undefined;

      const cleanup = () => {
        if (checkClosed !== undefined) window.clearInterval(checkClosed);
        window.removeEventListener('message', handleAuthCallback as any);
      };

      const handleAuthCallback = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        if (event.data.type === 'OAUTH_SUCCESS') {
          completed = true;
          const user: AuthUser = event.data.user;
          localStorage.setItem('gmail_auth_user', JSON.stringify(user));
          dispatch({ type: 'LOGIN_SUCCESS', payload: user });
          cleanup();
          popup.close();
        } else if (event.data.type === 'OAUTH_ERROR') {
          completed = true;
          dispatch({ type: 'LOGIN_ERROR', payload: event.data.error });
          cleanup();
          popup.close();
        }
      };

      window.addEventListener('message', handleAuthCallback as any);

      checkClosed = window.setInterval(() => {
        if (popup.closed) {
          cleanup();
          if (!completed) {
            dispatch({ type: 'LOGIN_ERROR', payload: 'Authentication was cancelled' });
          }
        }
      }, 500);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
      dispatch({ type: 'LOGIN_ERROR', payload: errorMessage });
    }
  };

  const logout = (): void => {
    try {
      localStorage.removeItem('gmail_auth_user');
      dispatch({ type: 'LOGOUT' });
      
      // Revoke Google token
      if (state.user?.accessToken) {
        fetch(`https://oauth2.googleapis.com/revoke?token=${state.user.accessToken}`, {
          method: 'POST',
        }).catch(console.error);
      }
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  const refreshToken = async (): Promise<void> => {
    try {
      if (!state.user?.refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          refreshToken: state.user.refreshToken,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to refresh token');
      }

      const refreshedUser: AuthUser = await response.json();
      localStorage.setItem('gmail_auth_user', JSON.stringify(refreshedUser));
      dispatch({ type: 'REFRESH_TOKEN_SUCCESS', payload: refreshedUser });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Token refresh failed';
      dispatch({ type: 'REFRESH_TOKEN_ERROR', payload: errorMessage });
      // Do not auto-logout; user remains signed in until they choose to log out
    }
  };

  const clearError = (): void => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const contextValue: AuthContextType = {
    state,
    login,
    logout,
    refreshToken,
    clearError,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
