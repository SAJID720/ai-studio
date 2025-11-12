
import React, { useState, useEffect, useRef } from 'react';
import { Module, HistoryItem } from './types';
import { getCurrentUser, signOutUser, getHistory } from './utils';
import { CodeGenerator, AppCreator, WebsiteCreator, ContentWriter, ImageStudio, VideoCreator, VoiceAssistant, FileConverter, ApiKeyManager } from './components/modules';
import { IconButton, Modal, SidePanel, Tooltip } from './components/ui';
import { SignInForm, SignUpForm, ForgotPasswordForm } from './components/auth';
import { HistoryPanelContent } from './components/history';

const CodeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75 22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3-4.5 16.5" /></svg>;
const AppIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 0 0 6 3.75v16.5a2.25 2.25 0 0 0 2.25 2.25h7.5A2.25 2.25 0 0 0 18 20.25V3.75a2.25 2.25 0 0 0-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" /></svg>;
const WebsiteIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M3.705 9.355a15.496 15.496 0 0 1 16.59 0M2.45 14.868a15.496 15.496 0 0 1 19.1 0" /></svg>;
const ContentIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>;
const ImageIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" /></svg>;
const VideoIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9A2.25 2.25 0 0 0 4.5 18.75Z" /></svg>;
const VoiceIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m12 0v-1.5a6 6 0 0 0-6-6v0a6 6 0 0 0-6 6v1.5m6 12.75v-1.5" /></svg>;
const FileConverterIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" /></svg>;
const KeyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" /></svg>
const SettingsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.24-.438.613-.43.992a6.759 6.759 0 0 1 0 1.905c.002.379.137.75.43.99l1.005.828c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.333.184-.582.496-.645.87l-.213 1.28c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.063-.374-.313-.686-.645-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.075-.124l-1.217.456a1.125 1.125 0 0 1-1.37-.49l-1.296-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 0 1 0-1.905c-.002-.379-.137-.75-.43-.99l-1.004-.828a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.49l1.217.456c.355.133.75.072 1.076-.124.072-.044.146-.087.22-.128.332-.184.582-.496.645-.87l.213-1.28Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>;
const HistoryIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" /></svg>;
const ProfileIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>;

const moduleIcons: Record<Module, React.ReactNode> = {
  [Module.Code]: <CodeIcon />,
  [Module.App]: <AppIcon />,
  [Module.Website]: <WebsiteIcon />,
  [Module.Content]: <ContentIcon />,
  [Module.Image]: <ImageIcon />,
  [Module.Video]: <VideoIcon />,
  [Module.Voice]: <VoiceIcon />,
  [Module.FileConverter]: <FileConverterIcon />,
  [Module.APIKeys]: <KeyIcon />,
};

type Theme = 'light' | 'dark';
type AuthMode = 'signin' | 'signup' | 'forgot';

const App: React.FC = () => {
  const [activeModule, setActiveModule] = useState<Module>(Module.Code);
  const [theme, setTheme] = useState<Theme>('dark');
  
  const [user, setUser] = useState<{ email: string } | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Load settings, user, and history
  useEffect(() => {
    setUser(getCurrentUser());
    setHistory(getHistory());
    
    const savedTheme = localStorage.getItem('ai_suite_theme') as Theme;
    if (savedTheme) setTheme(savedTheme);
    else if (window.matchMedia?.('(prefers-color-scheme: light)').matches) setTheme('light');

    const savedDefaultModule = localStorage.getItem('ai_suite_default_module') as Module;
    const activeKey = localStorage.getItem('gemini_active_api_key');

    if (savedDefaultModule) setActiveModule(savedDefaultModule);
    else if (!activeKey) setActiveModule(Module.APIKeys);
    else setActiveModule(Module.Code);
  }, []);

  // Apply theme class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('ai_suite_theme', theme);
  }, [theme]);
  
  // Listen for global history updates
  useEffect(() => {
      const handleHistoryUpdate = () => setHistory(getHistory());
      window.addEventListener('historyUpdated', handleHistoryUpdate);
      return () => window.removeEventListener('historyUpdated', handleHistoryUpdate);
  }, []);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
            setIsProfileOpen(false);
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSetDefaultModule = (module: Module) => {
      localStorage.setItem('ai_suite_default_module', module);
      alert(`Set ${module} as default.`);
  };

  const handleSignInSuccess = (signedInUser: { email: string }) => {
    setUser(signedInUser);
    setIsAuthModalOpen(false);
  };

  const handleSignOut = () => {
    signOutUser();
    setUser(null);
    setIsProfileOpen(false);
  };

  const renderActiveModule = () => {
    switch (activeModule) {
      case Module.Code: return <CodeGenerator />;
      case Module.App: return <AppCreator />;
      case Module.Website: return <WebsiteCreator />;
      case Module.Content: return <ContentWriter />;
      case Module.Image: return <ImageStudio />;
      case Module.Video: return <VideoCreator />;
      case Module.Voice: return <VoiceAssistant />;
      case Module.FileConverter: return <FileConverter />;
      case Module.APIKeys: return <ApiKeyManager />;
      default: return <CodeGenerator />;
    }
  };

  const authModalTitle: Record<AuthMode, string> = {
      signin: 'Sign In',
      signup: 'Create Account',
      forgot: 'Reset Password'
  };

  return (
    <div className="flex h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-sans">
      <aside className="w-64 bg-slate-200/50 dark:bg-slate-800/50 border-r border-slate-300/50 dark:border-slate-700/50 p-4 flex-shrink-0 flex flex-col">
        <div className="flex items-center justify-between mb-8">
            <div className="flex items-center">
                 <div className="p-2 bg-gradient-to-br from-fuchsia-600 to-purple-600 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-white"><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z" /></svg>
                </div>
                <h1 className="text-xl font-bold ml-3">AI Suite</h1>
            </div>
            <div className="flex items-center space-x-2">
              <Tooltip content="History" position="bottom">
                <button onClick={() => setIsHistoryOpen(true)} className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"><HistoryIcon /></button>
              </Tooltip>
              <div className="relative" ref={profileRef}>
                <Tooltip content="Profile & Account" position="bottom">
                  <button 
                    onClick={() => {
                        if (user) setIsProfileOpen(!isProfileOpen);
                        else {
                            setAuthMode('signin');
                            setIsAuthModalOpen(true);
                        }
                    }} 
                    className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                  >
                    <ProfileIcon />
                  </button>
                </Tooltip>
                {isProfileOpen && user && (
                  <div className="absolute right-0 mt-2 w-56 bg-slate-100 dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 z-20">
                    <div className="p-3 border-b border-slate-200 dark:border-slate-700">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{user.email}</p>
                    </div>
                    <div className="p-2">
                       <button onClick={handleSignOut} className="w-full text-left px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md">Sign Out</button>
                    </div>
                  </div>
                )}
              </div>
              <Tooltip content="Settings" position="bottom">
                <button onClick={() => setIsSettingsOpen(true)} className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"><SettingsIcon /></button>
              </Tooltip>
            </div>
        </div>
        <nav className="flex-grow">
          {(Object.values(Module) as Module[]).map((module) => (
            <Tooltip key={module} content={module} position="right">
              <IconButton
                onClick={() => setActiveModule(module)}
                isActive={activeModule === module}
                icon={moduleIcons[module]}
                label={module}
              />
            </Tooltip>
          ))}
        </nav>
      </aside>
      <main className="flex-1 bg-slate-100 dark:bg-slate-900 overflow-hidden">
        {renderActiveModule()}
      </main>

      <SidePanel title="Generation History" isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)}>
        <HistoryPanelContent history={history} />
      </SidePanel>

      <Modal title={authModalTitle[authMode]} isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)}>
        {authMode === 'signin' && <SignInForm onSuccess={handleSignInSuccess} switchTo={setAuthMode} />}
        {authMode === 'signup' && <SignUpForm onSuccess={handleSignInSuccess} switchTo={setAuthMode} />}
        {authMode === 'forgot' && <ForgotPasswordForm switchTo={setAuthMode} />}
      </Modal>

      <Modal title="Settings" isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)}>
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">Theme</h3>
                <div className="flex space-x-2">
                    <button onClick={() => setTheme('light')} className={`w-1/2 p-2 rounded-md transition-colors text-sm font-medium ${theme === 'light' ? 'bg-fuchsia-600 text-white' : 'bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600'}`}>Light</button>
                    <button onClick={() => setTheme('dark')} className={`w-1/2 p-2 rounded-md transition-colors text-sm font-medium ${theme === 'dark' ? 'bg-fuchsia-600 text-white' : 'bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600'}`}>Dark</button>
                </div>
            </div>
             <div>
                <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">Default Module</h3>
                <select 
                    onChange={(e) => handleSetDefaultModule(e.target.value as Module)}
                    defaultValue={localStorage.getItem('ai_suite_default_module') || Module.Code}
                    className="w-full p-2 bg-slate-200 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-fuchsia-500 focus:outline-none"
                >
                    {(Object.values(Module) as Module[]).map(m => <option key={m} value={m}>{m}</option>)}
                </select>
            </div>
        </div>
      </Modal>
    </div>
  );
};

export default App;
