import { useState } from 'react';
import { Badge, Button, Card, Form, Table } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, persistVaultLifecycle, RootState } from '../store/store';
import type { VaultLifecycleState } from '../types/rfp';

export function VaultRepositoryView() {
  const dispatch = useDispatch<AppDispatch>();
  const documents = useSelector((state: RootState) => state.rfpEngine.vaultDocuments);
  const [filter, setFilter] = useState<'ALL' | VaultLifecycleState>('ALL');

  const filtered = documents.filter((d) =>
    filter === 'ALL' ? true : d.lifecycleState === filter
  );

  return (
    <Card className="border shadow-sm">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center py-3">
        <div>
          <h5 className="mb-0 fw-semibold">Company Knowledge Vault & Certificate Repository</h5>
          <small className="text-muted">
            RAG strictly indexes Approved assets and excludes Draft or Deprecated files.
          </small>
        </div>
        <Form.Select
          size="sm"
          style={{ width: '180px' }}
          value={filter}
          onChange={(e) => setFilter(e.target.value as 'ALL' | VaultLifecycleState)}
        >
          <option value="ALL">All States</option>
          <option value="Approved">Approved</option>
          <option value="Draft">Draft</option>
          <option value="Deprecated">Deprecated</option>
        </Form.Select>
      </Card.Header>
      <Card.Body className="p-0">
        <Table responsive hover className="mb-0 align-middle">
          <thead className="table-light">
            <tr>
              <th>Document</th>
              <th>Category</th>
              <th>Lifecycle</th>
              <th>Client Tier</th>
              <th>Expiry Alert</th>
              <th className="text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((doc) => (
              <tr key={doc.id}>
                <td className="fw-medium">{doc.fileName}</td>
                <td>{doc.category}</td>
                <td>
                  <Badge
                    bg={
                      doc.lifecycleState === 'Approved'
                        ? 'success'
                        : doc.lifecycleState === 'Draft'
                        ? 'warning'
                        : 'secondary'
                    }
                  >
                    {doc.lifecycleState}
                  </Badge>
                </td>
                <td>{doc.clientSizeTier}</td>
                <td>
                  {doc.daysUntilExpiry !== undefined
                    ? `${doc.daysUntilExpiry}d remaining`
                    : 'No expiry'}
                </td>
                <td className="text-end">
                  <Button
                    size="sm"
                    variant="outline-primary"
                    onClick={() =>
                      dispatch(
                        persistVaultLifecycle({
                          id: doc.id,
                          lifecycleState:
                            doc.lifecycleState === 'Approved' ? 'Deprecated' : 'Approved',
                        })
                      )
                    }
                  >
                    {doc.lifecycleState === 'Approved' ? 'Deprecate' : 'Approve'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card.Body>
    </Card>
  );
}
