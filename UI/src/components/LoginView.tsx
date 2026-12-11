import { FormEvent, useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, Row } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, registerUser } from '../store/authSlice';
import type { AppDispatch, RootState } from '../store/store';
import type { UserRole } from '../types/rfp';

export function LoginView() {
  const dispatch = useDispatch<AppDispatch>();
  const { loading, error } = useSelector((state: RootState) => state.auth);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('ProposalManager');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      dispatch(loginUser({ email, password }));
    } else {
      dispatch(registerUser({ email, fullName, password, role }));
    }
  };

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={6} lg={5}>
          <Card className="border shadow-sm">
            <Card.Header className="bg-white py-3">
              <h5 className="mb-0 fw-semibold">
                {mode === 'login' ? 'Sign In to TenderForge' : 'Create Tenant Account'}
              </h5>
              <small className="text-muted">
                JWT Bearer authentication with multi-tenant isolation
              </small>
            </Card.Header>
            <Card.Body className="p-4">
              {error && <Alert variant="danger">{error}</Alert>}
              <Form onSubmit={handleSubmit}>
                {mode === 'register' && (
                  <>
                    <Form.Group className="mb-3">
                      <Form.Label>Full Name</Form.Label>
                      <Form.Control
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Label>Persona Role</Form.Label>
                      <Form.Select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                      >
                        <option value="ProposalManager">Proposal Manager</option>
                        <option value="SubjectMatterExpert">Subject Matter Expert</option>
                        <option value="ComplianceLegalReviewer">Compliance / Legal Reviewer</option>
                        <option value="ExecutiveApprover">Executive Approver</option>
                        <option value="SuperAdmin">Super Admin</option>
                      </Form.Select>
                    </Form.Group>
                  </>
                )}
                <Form.Group className="mb-3">
                  <Form.Label>Work Email</Form.Label>
                  <Form.Control
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Form.Group>
                <Form.Group className="mb-4">
                  <Form.Label>Password</Form.Label>
                  <Form.Control
                    type="password"
                    required
                    minLength={10}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Form.Group>
                <Button type="submit" variant="dark" className="w-100" disabled={loading}>
                  {loading
                    ? 'Authenticating...'
                    : mode === 'login'
                    ? 'Sign In'
                    : 'Register & Sign In'}
                </Button>
              </Form>
              <div className="text-center mt-3">
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                >
                  {mode === 'login'
                    ? 'Need an enterprise account? Register'
                    : 'Already have an account? Sign In'}
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
