import type { ReactNode } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/rfpStore';
import type { UserRole } from '../types/rfp';
import { LoginView } from './LoginView';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { accessToken, user } = useSelector((state: RootState) => state.auth);
  const activeRole = useSelector((state: RootState) => state.rfp.activeRole);

  if (!accessToken || !user) {
    return <LoginView />;
  }

  if (allowedRoles && !allowedRoles.includes(activeRole)) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-700">
        <div className="font-semibold text-slate-900">Access Restricted by RBAC Policy</div>
        <p className="mt-1 text-slate-600">
          Your active persona role ({activeRole}) does not permit access to this module. Required
          roles: {allowedRoles.join(', ')}.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
