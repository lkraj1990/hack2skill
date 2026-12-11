import { AlertCircle, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, registerUser } from '../store/authSlice';
import { AppDispatch, RootState, setActiveRole } from '../store/rfpStore';
import type { UserRole } from '../types/rfp';

export function LoginView() {
  const dispatch = useDispatch<AppDispatch>();
  const { loading, error } = useSelector((state: RootState) => state.auth);

  const [hasUsers, setHasUsers] = useState<boolean | null>(null);
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Proposal Manager');

  useEffect(() => {
    fetch('/api/auth/bootstrap-status')
      .then((r) => r.json())
      .then((data) => {
        const exists = Boolean(data.hasUsers);
        setHasUsers(exists);
        setMode(exists ? 'login' : 'register');
      })
      .catch(() => {
        setHasUsers(false);
        setMode('register');
      });
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      const action = await dispatch(loginUser({ email, password }));
      if (loginUser.fulfilled.match(action)) {
        dispatch(setActiveRole(action.payload.user.role));
      }
    } else {
      const action = await dispatch(registerUser({ email, fullName, password, role }));
      if (registerUser.fulfilled.match(action)) {
        dispatch(setActiveRole(action.payload.user.role));
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>JWT Bearer Authentication · Multi-Tenant Workspace</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            {mode === 'register' && hasUsers === false
              ? 'Create First Workspace Account'
              : mode === 'register'
              ? 'Register Enterprise Account'
              : 'Sign In to TenderForge'}
          </h1>
          <p className="text-sm text-slate-600">
            {mode === 'register' && hasUsers === false
              ? 'Claim the initial workspace account to issue a signed JWT session and unlock protected endpoints.'
              : 'Authenticate to receive a short-lived Bearer JWT and rotating refresh token.'}
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Alex Rivera"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Enterprise Persona Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Proposal Manager">Proposal Manager</option>
                  <option value="Subject Matter Expert (SME)">Subject Matter Expert (SME)</option>
                  <option value="Compliance / Legal Reviewer">Compliance / Legal Reviewer</option>
                  <option value="Executive Approver">Executive Approver</option>
                  <option value="Super Admin">Super Admin</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Work Email</label>
            <input
              type="email"
              required
              placeholder="alex.rivera@apexglobal.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Password (minimum 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              placeholder="Enter a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <KeyRound className="w-4 h-4" />
            )}
            <span>
              {loading
                ? 'Issuing JWT...'
                : mode === 'register'
                ? 'Create Account & Sign In'
                : 'Sign In'}
            </span>
          </button>
        </form>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500">Tokens stored in memory only</span>
          <button
            type="button"
            onClick={() => setMode((prev) => (prev === 'login' ? 'register' : 'login'))}
            className="font-medium text-blue-700 hover:text-blue-800"
          >
            {mode === 'login' ? 'Create Account' : 'Sign In Instead'}
          </button>
        </div>
      </div>
    </div>
  );
}
