import React, { useState } from 'react';
import { useAuth } from '../lib/auth';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { PortalContext } from '../lib/auth';
import { ArrowRight, Briefcase, User as UserIcon } from 'lucide-react';

export function Login() {
  const { login, createAccount } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState<'choose' | 'credentials'>(() => {
    const ctx = searchParams.get('context');
    return (ctx === 'individual' || ctx === 'organisation') ? 'credentials' : 'choose';
  });
  
  const [context, setContext] = useState<PortalContext>(() => {
    const ctx = searchParams.get('context');
    return ctx === 'organisation' ? 'organisation' : 'individual';
  });

  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleChoose = (selectedContext: PortalContext) => {
    setContext(selectedContext);
    setStep('credentials');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    const dest = context === 'organisation' ? '/organisation-portal' : '/dashboard';

    if (isLogin) {
      const res = await login(username, password, context);
      if (res.success) {
        navigate(dest);
      } else {
        setError(res.error || 'Failed to login');
      }
    } else {
      const res = await createAccount(username, password, context);
      if (res.success) {
        navigate(dest);
      } else {
        setError(res.error || 'Failed to create account');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative z-10">
      <div className="max-w-md w-full bg-white/80 backdrop-blur-xl p-10 rounded-[32px] border border-white/40 shadow-2xl">
        
        {step === 'choose' ? (
          <div className="text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h1 className="text-3xl font-light tracking-tight text-slate-900 mb-2">Welcome to GLIDE</h1>
            <p className="text-slate-500 mb-8">How would you like to continue?</p>
            
            <div className="space-y-4">
              <button 
                onClick={() => handleChoose('individual')}
                className="w-full flex items-center justify-between p-5 rounded-2xl bg-white/50 border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 transition-all text-left group"
              >
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                    <UserIcon size={20} />
                  </div>
                  <div>
                    <h3 className="font-medium text-slate-900">Continue as Individual</h3>
                    <p className="text-sm text-slate-500">Students, Graduates & Professionals</p>
                  </div>
                </div>
                <ArrowRight size={20} className="text-slate-400 group-hover:text-blue-500 transition-colors" />
              </button>

              <button 
                onClick={() => handleChoose('organisation')}
                className="w-full flex items-center justify-between p-5 rounded-2xl bg-white/50 border border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 transition-all text-left group"
              >
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                    <Briefcase size={20} />
                  </div>
                  <div>
                    <h3 className="font-medium text-slate-900">Continue as Organisation</h3>
                    <p className="text-sm text-slate-500">Businesses, Employers & Institutions</p>
                  </div>
                </div>
                <ArrowRight size={20} className="text-slate-400 group-hover:text-purple-500 transition-colors" />
              </button>
            </div>
          </div>
        ) : (
          <div className="animate-in fade-in slide-in-from-right-4 duration-500">
            <button 
              onClick={() => setStep('choose')}
              className="text-sm text-slate-500 hover:text-slate-900 mb-6 flex items-center gap-1 transition-colors"
            >
              &larr; Back
            </button>

            <h1 className="text-3xl font-light tracking-tight text-slate-900 mb-2">
              {isLogin ? 'Welcome back' : 'Create an account'}
            </h1>
            <p className="text-slate-500 mb-8">
              {context === 'individual' ? 'Individual Access' : 'Organisation Access'}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm border border-red-100">
                  {error}
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-slate-200 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition-colors outline-none"
                  placeholder="Enter your username"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-slate-200 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition-colors outline-none"
                  placeholder="Enter your password"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 bg-slate-900 text-white rounded-xl font-medium hover:bg-slate-800 transition-colors mt-2"
              >
                {isLogin ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => { setIsLogin(!isLogin); setError(''); }}
                className="text-sm text-slate-500 hover:text-slate-900 transition-colors"
              >
                {isLogin ? "Don't have an account? Create one" : "Already have an account? Sign in"}
              </button>
            </div>
            
            {/* Demo Hint */}
            <div className="mt-8 pt-6 border-t border-slate-100">
              <p className="text-xs text-slate-400 text-center uppercase tracking-wider font-medium mb-3">Demo Credentials</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-slate-500">
                  <span className="font-medium text-slate-700">user:</span> demo<br/>
                  <span className="font-medium text-slate-700">pass:</span> demo123
                </div>
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-slate-500">
                  <span className="font-medium text-slate-700">user:</span> sarah<br/>
                  <span className="font-medium text-slate-700">pass:</span> sarah123
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
