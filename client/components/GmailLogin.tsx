import * as React from 'react';
import { useAuth } from '../contexts/AuthContext';

export const GmailLogin: React.FC = () => {
  const { state, login, clearError } = useAuth();

  const handleLogin = async () => {
    try {
      await login();
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  const handleClearError = () => {
    clearError();
  };

  return (
    <div className="min-h-screen relative overflow-x-hidden">
      {/* Enhanced Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-violet-50 via-indigo-50 via-sky-50 to-cyan-50 pointer-events-none">
        {/* Animated gradient orbs */}
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-blue-400/30 to-indigo-600/30 rounded-full blur-3xl animate-float"></div>
          <div className="absolute top-3/4 right-1/4 w-80 h-80 bg-gradient-to-r from-violet-400/30 to-purple-600/30 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }}></div>
          <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-gradient-to-r from-cyan-400/20 to-blue-500/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '4s' }}></div>
        </div>
        
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 bg-grid-slate-100/[0.04] bg-[size:60px_60px]"></div>
        
        {/* Floating particles */}
        <div className="absolute inset-0">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-indigo-300/60 rounded-full animate-pulse"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 2}s`
              }}
            ></div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-lg">
          {/* Logo Section with Enhanced Design */}
          <div className="text-center mb-12">
            <div className="relative group mb-6">
              {/* Logo background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-violet-600 rounded-3xl blur-lg opacity-20 group-hover:opacity-30 transition-opacity duration-300"></div>
              
              {/* Logo container */}
              <div className="relative w-20 h-20 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 rounded-3xl flex items-center justify-center mx-auto shadow-xl shadow-blue-500/25">
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent rounded-3xl"></div>
                <svg className="w-10 h-10 text-white relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
            
            <h1 className="text-5xl font-bold bg-gradient-to-r from-gray-900 via-blue-800 to-violet-800 bg-clip-text text-transparent mb-3 tracking-tight">
              MailBrief
            </h1>
            <p className="text-lg text-slate-600 font-medium">
              Intelligent Email Summaries Powered by AI
            </p>
          </div>

          {/* Enhanced Login Card with Glassmorphism */}
          <div className="relative group">
            {/* Card glow effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-violet-500/20 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-300"></div>
            
            {/* Main card */}
            <div className="relative bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 p-8 hover:shadow-3xl transition-all duration-300">
              {/* Card header */}
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-3">
                  Welcome Back
                </h2>
                <p className="text-slate-600 text-base leading-relaxed">
                  Connect your Gmail account to unlock AI-powered email insights and smart summaries
                </p>
              </div>

              {/* Enhanced Error Message */}
              {state.error && (
                <div className="mb-6 p-4 bg-red-50/80 backdrop-blur-sm border border-red-200/50 rounded-2xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-red-800 font-semibold text-sm">Authentication Failed</p>
                        <p className="text-red-700 text-xs mt-0.5">{state.error}</p>
                      </div>
                    </div>
                    <button
                      onClick={handleClearError}
                      className="text-red-500 hover:text-red-700 transition-colors p-1 hover:bg-red-100 rounded-lg"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}

              {/* Enhanced Gmail Login Button */}
              <button
                onClick={handleLogin}
                disabled={state.isLoading}
                className="w-full relative group/button mb-8 disabled:cursor-not-allowed"
              >
                {/* Button glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-violet-600 rounded-2xl blur opacity-20 group-hover/button:opacity-30 transition-opacity duration-200"></div>
                
                {/* Button content */}
                <div className="relative bg-white border-2 border-slate-200/60 hover:border-slate-300/60 disabled:opacity-60 rounded-2xl p-4 flex items-center justify-center gap-4 transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0">
                  {state.isLoading ? (
                    <>
                      <div className="relative">
                        <div className="w-6 h-6 border-3 border-blue-600/30 border-t-blue-600 rounded-full animate-spin"></div>
                      </div>
                      <span className="font-semibold text-slate-700 text-lg">Connecting to Gmail...</span>
                    </>
                  ) : (
                    <>
                      <div className="relative">
                        <svg className="w-6 h-6" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                        </svg>
                      </div>
                      <span className="font-semibold text-slate-800 text-lg group-hover/button:text-slate-900">
                        Continue with Gmail
                      </span>
                      <svg className="w-5 h-5 text-slate-400 group-hover/button:text-slate-600 group-hover/button:translate-x-1 transition-all duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </>
                  )}
                </div>
              </button>

              {/* Enhanced Features Grid */}
              <div className="mb-8">
                <h3 className="text-center text-sm font-semibold text-slate-800 mb-6 uppercase tracking-wider">
                  What You'll Get
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { icon: "🤖", title: "AI Summaries", desc: "Smart email analysis" },
                    { icon: "⚡", title: "Priority Sorting", desc: "Urgent, Important, FYI" },
                    { icon: "🎧", title: "Audio Briefings", desc: "Listen on the go" },
                    { icon: "🔒", title: "Secure Access", desc: "Read-only protection" }
                  ].map((feature, idx) => (
                    <div key={idx} className="group/feature p-4 rounded-2xl bg-gradient-to-br from-slate-50/50 to-white/50 border border-slate-200/50 hover:border-slate-300/50 transition-all duration-200 hover:shadow-md">
                      <div className="text-2xl mb-2 group-hover/feature:scale-110 transition-transform duration-200">
                        {feature.icon}
                      </div>
                      <h4 className="font-semibold text-slate-800 text-sm mb-1">{feature.title}</h4>
                      <p className="text-xs text-slate-600">{feature.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Enhanced Privacy Notice */}
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-cyan-500/5 rounded-2xl"></div>
                <div className="relative p-4 rounded-2xl border border-emerald-200/50 bg-emerald-50/30">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-semibold text-emerald-800 text-sm mb-1">Privacy Guaranteed</h4>
                      <p className="text-xs text-emerald-700 leading-relaxed">
                        Your emails are analyzed locally and never stored on our servers. We use read-only access and employ end-to-end encryption for all data processing.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Enhanced Footer */}
          <div className="mt-8 text-center">
            <p className="text-xs text-slate-500 mb-4">
              Secure authentication powered by Google OAuth 2.0
            </p>
            <div className="flex items-center justify-center gap-6 text-xs text-slate-400">
              <span>Enterprise Grade Security</span>
              <span>•</span>
              <span>GDPR Compliant</span>
              <span>•</span>
              <span>24/7 Support</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GmailLogin;
