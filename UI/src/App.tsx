import { useEffect, useState } from 'react';
import { Button, Container, Form, Nav, Navbar, Tab, Tabs } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { ComplianceAndDraftingView } from './components/ComplianceAndDraftingView';
import { ProtectedRoute } from './components/ProtectedRoute';
import { VaultRepositoryView } from './components/VaultRepositoryView';
import { logout } from './store/authSlice';
import { AppDispatch, fetchWorkspaceFromSqlDb, RootState, setActiveRole } from './store/store';
import type { UserRole } from './types/rfp';

export default function App() {
  const dispatch = useDispatch<AppDispatch>();
  const { activeRole, tenantName, subscriptionTier } = useSelector(
    (state: RootState) => state.rfpEngine
  );
  const { user, accessToken } = useSelector((state: RootState) => state.auth);
  const [tab, setTab] = useState('matrix');

  useEffect(() => {
    if (accessToken) {
      dispatch(fetchWorkspaceFromSqlDb());
    }
  }, [accessToken, dispatch]);

  return (
    <div className="min-vh-100 bg-light">
      <Navbar bg="dark" variant="dark" expand="lg" className="px-4 py-2">
        <Navbar.Brand className="fw-bold">TenderForge RFP Engine</Navbar.Brand>
        {accessToken && user && (
          <Nav className="ms-auto d-flex align-items-center gap-3">
            <span className="text-light small">
              {user.fullName} · {tenantName} ({subscriptionTier})
            </span>
            <Form.Select
              size="sm"
              value={activeRole}
              onChange={(e) => dispatch(setActiveRole(e.target.value as UserRole))}
            >
              <option value="ProposalManager">Proposal Manager</option>
              <option value="SubjectMatterExpert">Subject Matter Expert</option>
              <option value="ComplianceLegalReviewer">Compliance / Legal Reviewer</option>
              <option value="ExecutiveApprover">Executive Approver</option>
              <option value="SuperAdmin">Super Admin</option>
            </Form.Select>
            <Button size="sm" variant="outline-light" onClick={() => dispatch(logout())}>
              Sign Out
            </Button>
          </Nav>
        )}
      </Navbar>

      <ProtectedRoute>
        <Container fluid className="p-4">
          <Tabs activeKey={tab} onSelect={(k) => k && setTab(k)} className="mb-4">
            <Tab eventKey="matrix" title="Compliance Matrix & RAG Drafting">
              <ComplianceAndDraftingView />
            </Tab>
            <Tab eventKey="vault" title="Knowledge Vault & Certificates">
              <ProtectedRoute
                allowedRoles={['ProposalManager', 'ComplianceLegalReviewer', 'SuperAdmin']}
              >
                <VaultRepositoryView />
              </ProtectedRoute>
            </Tab>
          </Tabs>
        </Container>
      </ProtectedRoute>
    </div>
  );
}
