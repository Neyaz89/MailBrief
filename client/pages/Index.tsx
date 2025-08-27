import * as React from "react";
import { useState, useEffect } from "react";
import { EmailSummary, BriefStatus } from '@shared/email';
import { emailApi, EmailApiError } from '../lib/emailApi';
import { useAuth } from '../contexts/AuthContext';
import { emailService } from '../lib/gmailApi';
import GmailLogin from '../components/GmailLogin';
import { ProcessedEmail } from '@shared/gmail';

export default function Index() {
  const { state: authState, logout } = useAuth();
  const [isLoaded, setIsLoaded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<string>('default');
  const [emailSummary, setEmailSummary] = useState<EmailSummary | null>(null);
  const [briefStatus, setBriefStatus] = useState<BriefStatus | null>(null);
  const [detailedEmails, setDetailedEmails] = useState<ProcessedEmail[] | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        setIsLoaded(true);
        
        // Check if app is already installed
        if (window.matchMedia('(display-mode: standalone)').matches) {
          setIsInstalled(true);
        }

        // Listen for install prompt
        const handleBeforeInstallPrompt = (e: any) => {
          e.preventDefault();
          setInstallPrompt(e);
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        
        // Check notification permission
        if ('Notification' in window) {
          setNotificationPermission(Notification.permission);
        }

        // Fetch real email data if authenticated
        if (authState.isAuthenticated && authState.user) {
          await loadEmailData();
        } else {
          setIsLoadingData(false);
        }

        return () => {
          window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        };
      } catch (err) {
        console.error('App initialization failed:', err);
        setError('Failed to initialize app');
        setIsLoadingData(false);
      }
    };

    initializeApp();
  }, []);

  // Load email data from Gmail API
  const loadEmailData = async () => {
    try {
      setIsLoadingData(true);
      setError(null);
      
      if (!authState.user?.accessToken) {
        throw new Error('No access token available');
      }

      // Set access token for Gmail API
      emailService.setAccessToken(authState.user.accessToken);
      
      // Fetch email summary from Gmail
      const summary = await emailService.fetchEmailSummary(50);
      setEmailSummary(summary);

      // Fetch detailed emails for TTS playback
      const emails = await emailService.fetchDetailedEmails(Math.min(50, summary.totalCount || 0) || 20);
      setDetailedEmails(emails);

      // Estimate playback duration: reading + 5s pause per email
      const estimateSeconds = (text: string) => {
        const charsPerSec = 12; // ~150 wpm
        return Math.max(4, Math.ceil((text?.length || 60) / charsPerSec));
      };
      const totalSeconds = emails.reduce((acc, e) => {
        const announce = `Now we are moving to the next mail which is from ${e.sender}`;
        const body = `${e.subject}. ${e.snippet || e.bodyPreview || ''}`;
        return acc + estimateSeconds(announce) + estimateSeconds(body) + 5; // +5s pause between emails
      }, 0) || 0;

      const newBriefStatus: BriefStatus = {
        isAvailable: summary.totalCount > 0,
        isPlaying: false,
        progress: 0,
        duration: Math.max(30, totalSeconds || (summary.totalCount * 8)),
        lastGenerated: new Date(),
      };
      setBriefStatus(newBriefStatus);
      setAudioProgress(0);
      setIsPlaying(false);
    } catch (err) {
      const errorMessage = err instanceof Error 
        ? err.message
        : 'Unable to connect to Gmail. Please check your connection and try again.';
      setError(errorMessage);
      console.error('Failed to load Gmail data:', err);
    } finally {
      setIsLoadingData(false);
    }
  };

  // TTS playback sequence with 5s pause and announcements
  useEffect(() => {
    let cancelled = false;
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;

    const speak = (text: string, rate = 0.95): Promise<void> => {
      return new Promise((resolve) => {
        if (!synth) return resolve();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = rate;
        u.pitch = 1;
        u.volume = 1;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        synth.speak(u);
      });
    };

    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const run = async () => {
      if (!isPlaying || !detailedEmails || detailedEmails.length === 0) return;
      if (synth) synth.cancel();
      setSpeaking(true);
      const total = detailedEmails.length;
      for (let i = 0; i < total; i++) {
        if (cancelled || !isPlaying) break;
        const e = detailedEmails[i];
        const announce = `Now we are moving to the next mail which is from ${e.sender}.`;
        const body = `${e.subject}. ${e.snippet || e.bodyPreview || ''}`;
        await speak(announce);
        if (cancelled || !isPlaying) break;
        await speak(body);
        if (cancelled || !isPlaying) break;
        // 5-second halt between mails
        if (i < total - 1) {
          await wait(5000);
        }
        setAudioProgress(Math.round(((i + 1) / total) * 100));
      }
      setSpeaking(false);
      setIsPlaying(false);
    };

    run();

    return () => {
      cancelled = true;
      if (synth) synth.cancel();
    };
  }, [isPlaying, detailedEmails]);

  const handleInstallApp = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      console.log(`PWA install outcome: ${outcome}`);
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      setInstallPrompt(null);
    }
  };

  const handleRequestNotifications = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);

      if (permission === 'granted') {
        new Notification('MailBrief Notifications Enabled!', {
          body: 'You\'ll now receive daily email brief reminders.',
        });

        // Simple toast notification (fallback)
        setTimeout(() => {
          const toast = document.createElement('div');
          toast.className = 'fixed top-4 right-4 z-50 px-6 py-4 rounded-2xl text-white font-medium shadow-2xl bg-gradient-to-r from-emerald-500 to-green-600 animate-slide-down backdrop-blur-sm';
          toast.innerHTML = '✅ Notifications enabled successfully!';
          document.body.appendChild(toast);
          setTimeout(() => document.body.removeChild(toast), 3000);
        }, 500);
      } else {
        // Show error toast
        const toast = document.createElement('div');
        toast.className = 'fixed top-4 right-4 z-50 px-6 py-4 rounded-2xl text-white font-medium shadow-2xl bg-gradient-to-r from-red-500 to-pink-600 animate-slide-down backdrop-blur-sm';
        toast.innerHTML = '❌ Notification permission denied';
        document.body.appendChild(toast);
        setTimeout(() => document.body.removeChild(toast), 3000);
      }
    }
  };

  const handlePlayBrief = async () => {
    if (!briefStatus?.isAvailable) {
      const toast = document.createElement('div');
      toast.className = 'fixed top-4 right-4 z-50 px-6 py-4 rounded-2xl text-white font-medium shadow-2xl bg-gradient-to-r from-orange-500 to-amber-600 animate-slide-down backdrop-blur-sm';
      toast.innerHTML = '⚠️ No email brief available. Please refresh your emails.';
      document.body.appendChild(toast);
      setTimeout(() => document.body.removeChild(toast), 3000);
      return;
    }

    setIsPlaying(!isPlaying);

    if (!isPlaying) {
      // Show success toast
      const toast = document.createElement('div');
      toast.className = 'fixed top-4 right-4 z-50 px-6 py-4 rounded-2xl text-white font-medium shadow-2xl bg-gradient-to-r from-blue-500 to-violet-600 animate-slide-down backdrop-blur-sm';
      toast.innerHTML = '🎵 Playing your daily email brief...';
      document.body.appendChild(toast);
      setTimeout(() => document.body.removeChild(toast), 3000);

      // Send notification if permission granted
      if (notificationPermission === 'granted') {
        setTimeout(() => {
          new Notification('MailBrief - Daily Summary', {
            body: `Playing brief with ${emailSummary?.totalCount || 0} emails`,
          });
        }, 1000);
      }
    }
  };

  // Show login page if not authenticated
  if (!authState.isAuthenticated) {
    return <GmailLogin />;
  }

  // Show loading screen while checking auth
  if (authState.isLoading || !isLoaded) {
    return (
      <div className="min-h-screen relative overflow-x-hidden">
        {/* Enhanced Loading Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-violet-50 via-indigo-50 via-sky-50 to-cyan-50 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-blue-400/20 to-indigo-600/20 rounded-full blur-3xl animate-float"></div>
          <div className="absolute top-3/4 right-1/4 w-80 h-80 bg-gradient-to-r from-violet-400/20 to-purple-600/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }}></div>
        </div>
        
        <div className="relative z-10 min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="relative group mb-8">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-violet-600 rounded-3xl blur-lg opacity-20 group-hover:opacity-30 transition-opacity duration-300"></div>
              <div className="relative w-20 h-20 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 rounded-3xl flex items-center justify-center mx-auto shadow-xl shadow-blue-500/25">
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent rounded-3xl"></div>
                <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin relative z-10"></div>
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-3">
              {authState.isLoading ? 'Authenticating...' : 'Loading MailBrief...'}
            </h1>
            <p className="text-slate-600 text-lg">
              {authState.isLoading ? 'Please wait while we verify your credentials' : 'Setting up your email dashboard'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-x-hidden">
      {/* Enhanced Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-violet-50 via-indigo-50 via-sky-50 to-cyan-50 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-blue-400/20 to-indigo-600/20 rounded-full blur-3xl animate-float"></div>
          <div className="absolute top-3/4 right-1/4 w-80 h-80 bg-gradient-to-r from-violet-400/20 to-purple-600/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }}></div>
          <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-gradient-to-r from-cyan-400/15 to-blue-500/15 rounded-full blur-3xl animate-float" style={{ animationDelay: '4s' }}></div>
        </div>
        <div className="absolute inset-0 bg-grid-slate-100 bg-[size:60px_60px]"></div>
      </div>

      {/* PWA Install Banner */}
      {installPrompt && !isInstalled && (
        <div className="fixed top-0 left-0 right-0 z-50 animate-slide-down">
          <div className="bg-gradient-to-r from-blue-600/95 to-violet-600/95 backdrop-blur-lg text-white p-4 shadow-2xl border-b border-white/20">
            <div className="flex items-center justify-between max-w-6xl mx-auto">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold">Install MailBrief PWA</p>
                  <p className="text-sm text-white/80">Get the best experience with our native app</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={handleInstallApp}
                  className="px-6 py-2 bg-white text-blue-600 rounded-xl font-semibold hover:bg-white/90 transition-all duration-200 hover:scale-105"
                >
                  Install
                </button>
                <button 
                  onClick={() => setInstallPrompt(null)}
                  className="px-6 py-2 border border-white/30 rounded-xl font-semibold hover:bg-white/10 transition-all duration-200"
                >
                  Later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Header */}
      <header className={`relative z-10 ${installPrompt && !isInstalled ? 'mt-20' : 'mt-0'}`}>
        <div className="flex items-center justify-between p-4 sm:p-8">
          <div className="flex items-center gap-4">
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-violet-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition-opacity duration-300"></div>
              <div className="relative w-12 h-12 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/25">
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent rounded-2xl"></div>
                <svg className="w-6 h-6 text-white relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 via-blue-800 to-violet-800 bg-clip-text text-transparent">
                MailBrief
              </h1>
              <p className="text-sm text-slate-600 font-medium">
                {authState.user?.email ? `Welcome, ${authState.user.email}` : 'Smart Email Summaries'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Enhanced PWA Status */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/60 backdrop-blur-sm border border-white/50 shadow-lg">
              <div className={`w-2 h-2 rounded-full ${isInstalled ? 'bg-emerald-500' : 'bg-amber-500'} animate-pulse`}></div>
              <span className="text-xs font-semibold text-slate-700">
                {isInstalled ? 'PWA Active' : 'Web App'}
              </span>
            </div>
            
            <button 
              onClick={handleRequestNotifications}
              className="w-12 h-12 rounded-2xl bg-white/60 backdrop-blur-sm border border-white/50 hover:bg-white/80 flex items-center justify-center transition-all duration-200 hover:scale-105 shadow-lg relative group"
            >
              <svg className="w-5 h-5 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM10.24 7.76a6 6 0 108.49 8.49m-8.49-8.49L16 16m-5.76-8.24l8.49 8.49" />
              </svg>
              {notificationPermission === 'granted' && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                </div>
              )}
            </button>
            
            <button 
              onClick={logout}
              className="w-12 h-12 rounded-2xl bg-white/60 backdrop-blur-sm border border-white/50 hover:bg-white/80 flex items-center justify-center transition-all duration-200 hover:scale-105 shadow-lg group"
              title="Logout"
            >
              <svg className="w-5 h-5 text-slate-700 group-hover:text-red-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 px-4 sm:px-8 pb-8 sm:pb-12">
        {/* Welcome Section */}
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-5xl md:text-6xl font-bold text-gray-900 mb-4 tracking-tight">
            Your Daily
            <span className="block bg-gradient-to-r from-blue-600 via-violet-600 to-purple-600 bg-clip-text text-transparent">
              Email Brief
            </span>
          </h2>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto font-medium">
            Get AI-powered summaries of your most important emails in seconds. 
            Never miss what matters.
          </p>
        </div>

        {/* Enhanced Email Counters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16 max-w-5xl mx-auto">
          {[
            { 
              title: 'Urgent', 
              count: isLoadingData ? '...' : emailSummary?.urgentCount || 0,
              description: 'Needs immediate attention',
              icon: '🚨',
              gradient: 'from-red-500 to-pink-600',
              bgGradient: 'from-red-50 to-pink-50',
              borderColor: 'border-red-200/50'
            },
            { 
              title: 'Important', 
              count: isLoadingData ? '...' : emailSummary?.importantCount || 0,
              description: 'Priority items',
              icon: '⚡',
              gradient: 'from-amber-500 to-orange-600',
              bgGradient: 'from-amber-50 to-orange-50',
              borderColor: 'border-amber-200/50'
            },
            { 
              title: 'FYI', 
              count: isLoadingData ? '...' : emailSummary?.fyiCount || 0,
              description: 'For your information',
              icon: '📋',
              gradient: 'from-blue-500 to-cyan-600',
              bgGradient: 'from-blue-50 to-cyan-50',
              borderColor: 'border-blue-200/50'
            }
          ].map((item, idx) => (
            <div key={idx} className="group relative">
              {/* Card glow effect */}
              <div className={`absolute inset-0 bg-gradient-to-r ${item.gradient} rounded-3xl blur-xl opacity-0 group-hover:opacity-20 transition-opacity duration-300`}></div>
              
              {/* Main card */}
              <div className={`relative p-8 rounded-3xl bg-gradient-to-br ${item.bgGradient} backdrop-blur-sm border ${item.borderColor} shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-2`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="text-3xl">{item.icon}</div>
                  <div className={`px-3 py-1 rounded-full bg-gradient-to-r ${item.gradient} text-white text-xs font-semibold`}>
                    {item.title.toUpperCase()}
                  </div>
                </div>
                <div className="text-4xl font-bold text-gray-900 mb-2">
                  {item.count}
                </div>
                <p className="text-slate-600 font-medium">{item.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Enhanced Main Play Button */}
        <div className="flex justify-center mb-12">
          <div className="relative group">
            {/* Button glow effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-violet-600 rounded-full blur-2xl opacity-30 group-hover:opacity-50 transition-opacity duration-300 scale-110"></div>
            
            {/* Main button */}
            <button
              onClick={handlePlayBrief}
              disabled={isLoadingData || !briefStatus?.isAvailable}
              className={`relative w-52 sm:w-64 md:w-72 h-52 sm:h-64 md:h-72 rounded-full text-white font-bold text-xl shadow-2xl transition-all duration-300 transform ${
                isLoadingData || !briefStatus?.isAvailable 
                  ? 'bg-gradient-to-br from-gray-400 to-gray-500 cursor-not-allowed' 
                  : 'bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 hover:scale-105 active:scale-95 hover:shadow-3xl'
              } ${isPlaying ? 'animate-pulse' : ''}`}
            >
              {/* Button inner glow */}
              <div className="absolute inset-4 rounded-full bg-gradient-to-br from-white/20 to-transparent"></div>
              
              {/* Button content */}
              <div className="relative z-10 flex flex-col items-center gap-4">
                {isPlaying ? (
                  <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ) : (
                  <svg className="w-16 h-16 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1.586a1 1 0 01.707.293L12 11h0a1 1 0 01.707-.293L15 11m-6 0V9a2 2 0 012-2h2a2 2 0 012 2v1M9 10h6" />
                  </svg>
                )}
                <span className="text-lg font-semibold">
                  {isPlaying ? 'Playing Brief...' : 'Play Today\'s Brief'}
                </span>
              </div>
              
              {/* Progress Ring */}
              {isPlaying && (
                <div className="absolute inset-0 w-full h-full">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth="2"
                      fill="none"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      stroke="white"
                      strokeWidth="3"
                      fill="none"
                      strokeDasharray={`${2 * Math.PI * 45}`}
                      strokeDashoffset={`${2 * Math.PI * 45 * (1 - audioProgress / 100)}`}
                      className="transition-all duration-100"
                    />
                  </svg>
                </div>
              )}
            </button>
          </div>
        </div>

        {/* Enhanced Status Section */}
        <div className="text-center mb-12">
          <div className="relative inline-block">
            <div className="bg-white/60 backdrop-blur-sm border border-white/50 rounded-2xl px-6 py-4 shadow-lg">
              <div className="flex items-center justify-center gap-3 mb-2">
                <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-sm font-semibold text-slate-700">
                  {isLoadingData ? 'Loading...' : error ? 'Offline Mode' : emailSummary ? (emailSummary.hasNewEmails ? 'New emails available' : 'Up to date') : 'Not connected'} • {notificationPermission === 'granted' ? 'Notifications Enabled' : 'Notifications Available'}
                </span>
              </div>
              <p className="text-sm text-slate-600">
                {isLoadingData ? (
                  'Loading email data...'
                ) : error ? (
                  <span className="text-red-600 font-medium">{error}</span>
                ) : emailSummary ? (
                  `Last updated: ${new Date(emailSummary.lastUpdated).toLocaleTimeString()} • ${emailSummary.totalCount} total emails • ${isPlaying ? `${Math.round(audioProgress)}% complete` : briefStatus?.isAvailable ? 'Ready to play' : 'No brief available'}`
                ) : (
                  'Connect your email to get started'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Enhanced Action Buttons */}
        <div className="flex flex-wrap gap-4 justify-center">
          {[
            { 
              label: isLoadingData ? 'Refreshing...' : 'Refresh Emails', 
              onClick: loadEmailData, 
              disabled: isLoadingData,
              icon: '🔄'
            },
            { 
              label: 'Settings', 
              onClick: () => {}, 
              disabled: false,
              icon: '⚙️'
            },
            { 
              label: notificationPermission === 'granted' ? 'Notifications On' : 'Enable Notifications', 
              onClick: handleRequestNotifications, 
              disabled: false,
              icon: notificationPermission === 'granted' ? '🔔' : '🔕'
            }
          ].map((button, idx) => (
            <button
              key={idx}
              onClick={button.onClick}
              disabled={button.disabled}
              className="group relative px-6 py-3 rounded-2xl bg-white/60 backdrop-blur-sm border border-white/50 hover:bg-white/80 text-slate-700 font-semibold transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
            >
              <span className="flex items-center gap-2">
                <span>{button.icon}</span>
                {button.label}
              </span>
            </button>
          ))}
        </div>
      </main>

      {/* Enhanced Floating Audio Player */}
      {isPlaying && (
        <div className="fixed bottom-4 left-4 right-4 sm:bottom-8 sm:left-1/2 sm:right-auto sm:transform sm:-translate-x-1/2 z-50 animate-slide-up">
          <div className="bg-white/80 backdrop-blur-xl shadow-2xl border border-white/50 rounded-3xl p-4 sm:p-6 w-full sm:min-w-96 sm:max-w-md">
            <div className="flex items-center gap-6">
              <button
                onClick={() => setIsPlaying(false)}
                className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 shadow-lg flex items-center justify-center text-white transition-all duration-200 hover:scale-105"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </button>
              
              <div className="flex-1">
                <p className="text-lg font-semibold text-slate-800 mb-2">Playing Daily Brief</p>
                <div className="w-full bg-slate-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-blue-600 to-violet-600 h-full rounded-full transition-all duration-100"
                    style={{ width: `${audioProgress}%` }}
                  ></div>
                </div>
                <p className="text-sm text-slate-600 mt-1">{Math.round(audioProgress)}% complete</p>
              </div>
              
              {/* Enhanced Equalizer */}
              <div className="flex items-center gap-1">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-1 bg-gradient-to-t from-blue-500 to-violet-500 rounded-full animate-pulse"
                    style={{
                      height: `${20 + Math.sin(Date.now() * 0.01 + i) * 10}px`,
                      animationDelay: `${i * 150}ms`,
                    }}
                  ></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
