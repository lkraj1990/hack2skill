export type UserRole =
  | 'ProposalManager'
  | 'SubjectMatterExpert'
  | 'ComplianceLegalReviewer'
  | 'ExecutiveApprover'
  | 'SuperAdmin';

export type VaultLifecycleState = 'Draft' | 'Approved' | 'Deprecated';

export type ComplianceStatus =
  | 'Compliant'
  | 'PartiallyCompliant'
  | 'NonCompliant'
  | 'NeedsVerification';

export type ResponseTone =
  | 'ExecutiveSummary'
  | 'DetailedTechnical'
  | 'StructuredMatrixCell';

export type ApprovalStage =
  | 'SmeDraftCompletion'
  | 'ComplianceLegalSignOff'
  | 'ExecutiveApprovalGate'
  | 'ReadyForExport';

export interface VaultDocument {
  id: string;
  fileName: string;
  category: 'Proposal' | 'Certificate' | 'CV' | 'CaseStudy' | 'Financial' | 'LegalSLA';
  lifecycleState: VaultLifecycleState;
  targetSectors: string[];
  clientSizeTier: 'SMB' | 'MidMarket' | 'Enterprise' | 'GovernmentPublicTender';
  dealValueRangeUsd: string;
  domainTags: string[];
  expiresAt?: string;
  daysUntilExpiry?: number;
  excerpt: string;
}

export interface ComplianceRequirement {
  id: string;
  referenceCode: string;
  section: 'Technical Specifications' | 'Mandatory Qualifications' | 'Commercial Terms' | 'SLA Requirements';
  requirementText: string;
  status: ComplianceStatus;
  matchScore: number;
  matchedSource?: string;
  flaggedForAddendumReReview: boolean;
  assignedSme: string;
  dueDate: string;
  draftedResponse?: string;
  confidenceScore?: number;
  approvalStage: ApprovalStage;
}
