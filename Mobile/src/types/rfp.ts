export type ApprovalGate =
  | 'SmeDraftCompletion'
  | 'ComplianceLegalSignOff'
  | 'ExecutiveApprovalGate'
  | 'ReadyForExport';

export interface SmeTaskItem {
  id: string;
  projectTitle: string;
  referenceCode: string;
  requirementSummary: string;
  dueDate: string;
  confidenceScore: number;
  flaggedByAddendum: boolean;
  stage: ApprovalGate;
}

export interface ExpiryAlertItem {
  id: string;
  documentName: string;
  category: string;
  daysRemaining: number;
  thresholdBucket: '7d' | '30d' | '60d';
}

export interface ExecutiveBidSummary {
  id: string;
  title: string;
  buyer: string;
  dealValueUsd: number;
  compliancePercent: number;
  openGapCount: number;
  readyForSignOff: boolean;
}
