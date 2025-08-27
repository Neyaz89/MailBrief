import * as React from 'react';
import { useEffect, useState } from 'react';
import { AuthUser } from '@shared/gmail';

const AuthCallback: React.FC = () => {
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const handleOAuthCallback = async () => {
      try {
        const url = new URL(window.location.href);
        const urlParams = new URLSearchParams(url.search);
        const code = urlParams.get('code');
        const error = urlParams.get('error');
        const stateParam = urlParams.get('state');

        if (error) {
          throw new Error(`OAuth error: ${error}`);
        }

        if (!code) {
          throw new Error('No authorization code received');
        }

        // CSRF protection: validate state
        const expectedState = sessionStorage.getItem('oauth_state');
        if (expectedState && stateParam && expectedState !== stateParam) {
          throw new Error('OAuth state mismatch');
        }

        // Exchange code for tokens via backend
        const redirectUri = `${window.location.origin}/auth/callback`;
        const response = await fetch('/api/auth/callback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ code, redirectUri }),
        });

        if (!response.ok) {
          const errorData = await response.text();
          throw new Error(`Token exchange failed: ${errorData}`);
        }

        const userData: AuthUser = await response.json();

        // Prevent reusing the same code on refresh
        sessionStorage.removeItem('oauth_state');
        url.search = '';
        window.history.replaceState(null, '', url.toString());

        // Send success message to parent window
        if (window.opener) {
          window.opener.postMessage({
            type: 'OAUTH_SUCCESS',
            user: userData
          }, window.location.origin);
          window.close();
        } else {
          // If not opened as popup, redirect to main app
          localStorage.setItem('gmail_auth_user', JSON.stringify(userData));
          window.location.href = '/';
        }

        setStatus('success');
      } catch (err) {
        console.error('OAuth callback error:', err);
        const errorMessage = err instanceof Error ? err.message : 'Authentication failed';
        setError(errorMessage);
        setStatus('error');

        // Prevent accidental reuse of the same code
        try {
          sessionStorage.removeItem('oauth_state');
          const cleanUrl = new URL(window.location.href);
          cleanUrl.search = '';
          window.history.replaceState(null, '', cleanUrl.toString());
        } catch {}

        // Send error message to parent window
        if (window.opener) {
          window.opener.postMessage({
            type: 'OAUTH_ERROR',
            error: errorMessage
          }, window.location.origin);
          window.close();
        }
      }
    };

    handleOAuthCallback();
  }, []);

  if (status === 'processing') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">
            Connecting to Gmail...
          </h1>
          <p className="text-slate-600">
            Please wait while we authenticate your account
          </p>
        </div>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">
            Authentication Successful!
          </h1>
          <p className="text-slate-600">
            You can now close this window and return to MailBrief
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
      <div className="text-center max-w-md mx-auto p-6">
        <div className="w-16 h-16 bg-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-slate-800 mb-2">
          Authentication Failed
        </h1>
        <p className="text-slate-600 mb-4">
          {error}
        </p>
        <button
          onClick={() => window.close()}
          className="px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors"
        >
          Close Window
        </button>
      </div>
    </div>
  );
};

export default AuthCallback;
