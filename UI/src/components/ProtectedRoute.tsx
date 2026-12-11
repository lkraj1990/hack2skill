import type { ReactNode } from 'react';
import { Alert, Container } from 'react-bootstrap';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import type { UserRole } from '../types/rfp';
import { LoginView } from './LoginView';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { accessToken, user } = useSelector((state: RootState) => state.auth);

  if (!accessToken || !user) {
    return <LoginView />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <Container className="py-5">
        <Alert variant="warning">
          Access restricted: role <strong>{user.role}</strong> does not have permission for this
          workspace section.
        </Alert>
      </Container>
    );
  }

  return <>{children}</>;
}
