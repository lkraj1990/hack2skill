import { Alert, Badge, Button, Card, Col, Row, Table } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { advanceApprovalStage, RootState, selectRequirement } from '../store/store';
import type { ApprovalStage } from '../types/rfp';

const NEXT_STAGE: Record<ApprovalStage, ApprovalStage> = {
  SmeDraftCompletion: 'ComplianceLegalSignOff',
  ComplianceLegalSignOff: 'ExecutiveApprovalGate',
  ExecutiveApprovalGate: 'ReadyForExport',
  ReadyForExport: 'ReadyForExport',
};

export function ComplianceAndDraftingView() {
  const dispatch = useDispatch();
  const { requirements, selectedRequirementId } = useSelector(
    (state: RootState) => state.rfpEngine
  );
  const selected = requirements.find((r) => r.id === selectedRequirementId) ?? requirements[0];

  return (
    <Row className="g-4">
      <Col lg={7}>
        <Card className="border shadow-sm h-100">
          <Card.Header className="bg-white py-3">
            <h5 className="mb-0 fw-semibold">Automated Compliance Matrix</h5>
          </Card.Header>
          <Card.Body className="p-0">
            <Table hover responsive className="mb-0 align-middle">
              <thead className="table-light">
                <tr>
                  <th>Ref</th>
                  <th>Requirement</th>
                  <th>Status</th>
                  <th className="text-end">Score</th>
                </tr>
              </thead>
              <tbody>
                {requirements.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => dispatch(selectRequirement(row.id))}
                    style={{ cursor: 'pointer' }}
                    className={row.id === selected?.id ? 'table-primary' : undefined}
                  >
                    <td className="font-monospace">{row.referenceCode}</td>
                    <td>{row.requirementText}</td>
                    <td>
                      <Badge
                        bg={
                          row.status === 'Compliant'
                            ? 'success'
                            : row.status === 'PartiallyCompliant'
                            ? 'warning'
                            : 'danger'
                        }
                      >
                        {row.status}
                      </Badge>
                    </td>
                    <td className="text-end font-monospace">{row.matchScore}%</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card.Body>
        </Card>
      </Col>
      <Col lg={5}>
        {selected && (
          <Card className="border shadow-sm h-100">
            <Card.Header className="bg-white py-3 d-flex justify-content-between align-items-center">
              <h5 className="mb-0 fw-semibold">Grounded RAG Drafting ({selected.referenceCode})</h5>
              <Badge bg="info">{selected.approvalStage}</Badge>
            </Card.Header>
            <Card.Body>
              <p className="text-muted small mb-2">{selected.requirementText}</p>
              {selected.draftedResponse ? (
                <Alert variant="light" className="border">
                  {selected.draftedResponse}
                </Alert>
              ) : (
                <Alert variant="warning">[MISSING EVIDENCE GAP FLAGGED]</Alert>
              )}
              <div className="d-flex justify-content-between align-items-center mt-3">
                <span className="small text-muted">SME: {selected.assignedSme}</span>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={selected.approvalStage === 'ReadyForExport'}
                  onClick={() =>
                    dispatch(
                      advanceApprovalStage({
                        id: selected.id,
                        nextStage: NEXT_STAGE[selected.approvalStage],
                      })
                    )
                  }
                >
                  Advance Approval Gate
                </Button>
              </div>
            </Card.Body>
          </Card>
        )}
      </Col>
    </Row>
  );
}
