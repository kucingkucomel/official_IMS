
import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { ICONS } from '../constants';

interface AuthProps {
  onLogin: (user: User) => void;
}

type AuthMode = 'login' | 'forgot' | 'reset' | 'email_sent';

// Secure Registry Simulation - Production Hardened Passwords
// Fixed: Explicitly typed AUTH_REGISTRY to ensure consistent property access (e.g., 'wh' which is optional)
const AUTH_REGISTRY: Record<string, { password: string; role: UserRole; name: string; wh?: number }> = {
  'admin@hzims.com': { password: 'Admin@2025', role: UserRole.ADMIN, name: 'Root Administrator' },
  'manager1@hzims.com': { password: 'Manager1!Hub', role: UserRole.MANAGER, name: 'Main Hub Manager', wh: 1 },
  'manager2@hzims.com': { password: 'Manager2!Hub', role: UserRole.MANAGER, name: 'Industrial Center Manager', wh: 2 },
  'manager3@hzims.com': { password: 'Manager3!Hub', role: UserRole.MANAGER, name: 'South Gateway Manager', wh: 3 },
};

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (authMode === 'login') {
      const registryEntry = AUTH_REGISTRY[email as keyof typeof AUTH_REGISTRY];
      
      // 1. Check Hardcoded Enterprise Accounts
      if (registryEntry) {
        if (password !== registryEntry.password) {
          setError('Security Violation: Invalid credential signature for enterprise node.');
          return;
        }
      } else {
        // 2. Check Dynamically Provisioned Staff from Local Registry
        const savedUsers = JSON.parse(localStorage.getItem('hzims_mock_users_full') || '[]');
        const provisionedUser = savedUsers.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
        
        if (provisionedUser) {
          if (!provisionedUser.isActive) {
            setError('Access Denied: Operational clearance for this node has been suspended.');
            return;
          }
          if (password !== provisionedUser.password) {
            setError('Security Violation: Invalid security key for operator identity.');
            return;
          }
        } else {
          // Default fallback for initial unprovisioned staff simulation
          if (email.includes('wh') && password === 'Staff@123') {
            // Permissive for initial mock state
          } else {
            setError('Registry Conflict: Identity not found in terminal database.');
            return;
          }
        }
      }

      // Successful Auth
      const finalUser = registryEntry ? {
        id: Math.floor(Math.random() * 1000),
        name: registryEntry.name,
        email: email,
        role: registryEntry.role,
        isActive: true,
        assignedWarehouseId: registryEntry.wh
      } : (() => {
        const savedUsers = JSON.parse(localStorage.getItem('hzims_mock_users_full') || '[]');
        const u = savedUsers.find((u: any) => u.email === email);
        return u || {
          id: Date.now(),
          name: email.split('@')[0],
          email: email,
          role: UserRole.WAREHOUSE,
          isActive: true,
          assignedWarehouseId: email.includes('wh1') ? 1 : email.includes('wh2') ? 2 : 3
        };
      })();

      onLogin(finalUser);
    } else if (authMode === 'forgot') {
      setAuthMode('email_sent');
    } else if (authMode === 'reset') {
      alert("Terminal Security Key updated successfully.");
      setAuthMode('login');
    }
  };

  const renderFormContent = () => {
    switch (authMode) {
      case 'forgot':
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-10">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Recover Terminal Access</h2>
              <p className="text-slate-500 mt-3 font-medium leading-relaxed">
                Enter your registered enterprise email. A security restoration signal will be transmitted to your terminal.
              </p>
            </div>
            <div className="space-y-2 group">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1 group-focus-within:text-blue-600 transition-colors">Operator Email</label>
              <input 
                type="email" 
                required
                placeholder="operator@hzims.com"
                className="w-full bg-slate-50 border-2 border-transparent rounded-2xl px-6 py-5 text-sm font-black text-slate-700 focus:bg-white focus:border-blue-100 focus:ring-4 focus:ring-blue-50 outline-none transition-all placeholder:text-slate-300"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button 
              type="submit"
              className="w-full bg-slate-900 hover:bg-black text-white py-6 rounded-3xl font-black text-lg tracking-tight shadow-2xl shadow-slate-300 transition-all transform hover:-translate-y-1 active:scale-95"
            >
              Transmit Signal
            </button>
            <button 
              type="button"
              onClick={() => setAuthMode('login')}
              className="w-full text-center text-xs font-black text-slate-400 uppercase tracking-widest hover:text-blue-600 transition-colors"
            >
              Back to Login
            </button>
          </div>
        );

      case 'email_sent':
        return (
          <div className="space-y-10 animate-in fade-in zoom-in duration-500 text-center">
            <div className="mx-auto w-24 h-24 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-8 border border-blue-100 shadow-xl shadow-blue-100/50">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
            </div>
            <div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Signal Transmitted</h2>
              <p className="text-slate-500 mt-4 font-medium leading-relaxed max-w-sm mx-auto">
                Identity restoration link verified for <span className="text-slate-900 font-bold">{email}</span>.
              </p>
            </div>
            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
               <button 
                type="button"
                onClick={() => setAuthMode('reset')}
                className="text-xs font-black text-blue-600 uppercase tracking-widest hover:underline"
              >
                [ Simulate Restoration Entry ]
              </button>
            </div>
          </div>
        );

      case 'reset':
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-10">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Update Security Key</h2>
              <p className="text-slate-500 mt-3 font-medium leading-relaxed">
                Define a new high-entropy key for identity <span className="text-slate-900 font-bold">{email}</span>.
              </p>
            </div>
            <div className="space-y-6">
              <div className="space-y-2 group">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1 group-focus-within:text-blue-600 transition-colors">New Key</label>
                <input 
                  type="password" 
                  required
                  className="w-full bg-slate-50 border-2 border-transparent rounded-2xl px-6 py-5 text-sm font-black text-slate-700 focus:bg-white focus:border-blue-100 focus:ring-4 focus:ring-blue-50 outline-none transition-all"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2 group">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1 group-focus-within:text-blue-600 transition-colors">Confirm Key</label>
                <input 
                  type="password" 
                  required
                  className="w-full bg-slate-50 border-2 border-transparent rounded-2xl px-6 py-5 text-sm font-black text-slate-700 focus:bg-white focus:border-blue-100 focus:ring-4 focus:ring-blue-50 outline-none transition-all"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>
            <button 
              type="submit"
              disabled={password !== confirmPassword || !password}
              className="w-full bg-slate-900 hover:bg-black disabled:bg-slate-200 text-white py-6 rounded-3xl font-black text-lg tracking-tight transition-all"
            >
              Commit Update
            </button>
          </div>
        );

      default:
        return (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-10">
              <h2 className="text-5xl font-black text-slate-900 tracking-tighter">
                HZ<span className="text-blue-600">IMS</span>
              </h2>
              <p className="text-slate-500 mt-3 font-medium leading-relaxed">
                Authorized Terminal Gateway. Sign in to initiate warehouse command session.
              </p>
            </div>

            <div className="space-y-8">
              {error && (
                <div className="p-4 bg-rose-50 border-l-4 border-rose-500 text-rose-700 text-xs font-bold animate-shake rounded-r-xl">
                  {error}
                </div>
              )}
              <div className="space-y-2 group">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1 group-focus-within:text-blue-600 transition-colors">Enterprise Email</label>
                <input 
                  type="email" 
                  required
                  placeholder="admin@hzims.com"
                  className="w-full bg-slate-50 border-2 border-transparent rounded-2xl px-6 py-5 text-sm font-black text-slate-700 focus:bg-white focus:border-blue-100 focus:ring-4 focus:ring-blue-50 outline-none transition-all"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2 group">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] group-focus-within:text-blue-600 transition-colors">Security Key</label>
                  <button type="button" onClick={() => setAuthMode('forgot')} className="text-[10px] font-black text-blue-600 uppercase tracking-widest hover:underline">Forgot Key?</button>
                </div>
                <input 
                  type="password" 
                  required
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border-2 border-transparent rounded-2xl px-6 py-5 text-sm font-black text-slate-700 focus:bg-white focus:border-blue-100 focus:ring-4 focus:ring-blue-50 outline-none transition-all"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-blue-600 hover:bg-black text-white py-6 rounded-3xl font-black text-lg tracking-tight shadow-2xl shadow-blue-200 transition-all flex items-center justify-center gap-3"
              >
                <span>Initialize Command Session</span>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
            </div>

            <div className="mt-12 p-6 bg-slate-50 rounded-3xl border border-slate-100">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Master Credential Map (Simulation)</p>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                   <span className="text-[10px] font-bold text-slate-500">Global Admin</span>
                   <span className="text-[10px] font-black text-blue-600 bg-white px-2 py-1 rounded">Admin@2025</span>
                </div>
                <div className="flex justify-between items-center">
                   <span className="text-[10px] font-bold text-slate-500">Hub Manager 1</span>
                   <span className="text-[10px] font-black text-blue-600 bg-white px-2 py-1 rounded">Manager1!Hub</span>
                </div>
                <p className="text-[9px] text-slate-400 italic">Managers 2 and 3 follow the same pattern: Manager[X]!Hub</p>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      <div className="hidden lg:flex w-1/2 bg-slate-950 p-20 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#grid)" />
          </svg>
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-4 text-white mb-12">
            <div className="bg-blue-600 p-4 rounded-3xl shadow-2xl">
              <ICONS.Inventory className="w-8 h-8" />
            </div>
            <div>
              <span className="text-4xl font-black tracking-tighter leading-none block">HZ<span className="text-blue-500">IMS</span></span>
              <span className="text-xs font-black text-slate-500 uppercase tracking-[0.4em]">Terminal Access</span>
            </div>
          </div>
          <h2 className="text-6xl font-black text-white tracking-tighter leading-[1] max-w-sm mt-20">
            Secure Command & Logistics Registry.
          </h2>
        </div>
      </div>
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          <form onSubmit={handleSubmit}>
            {renderFormContent()}
          </form>
        </div>
      </div>
    </div>
  );
};

export default Auth;
