export type UserRole =
  | 'Proposal Manager'
  | 'Subject Matter Expert (SME)'
  | 'Compliance / Legal Reviewer'
  | 'Executive Approver'
  | 'Super Admin';

export type VaultLifecycleState = 'Approved' | 'Draft' | 'Deprecated';

export type DocumentCategory =
  | 'Proposal'
  | 'Certificate'
  | 'CV'
  | 'Case Study'
  | 'Financial'
  | 'Legal SLA';

export type ClientSizeTier =
  | 'SMB'
  | 'Mid-Market'
  | 'Enterprise'
  | 'Government / Public Tender';

export interface VaultDocument {
  id: string;
  fileName: string;
  category: DocumentCategory;
  lifecycleState: VaultLifecycleState;
  targetSectors: string[];
  clientSizeTier: ClientSizeTier;
  dealValueRange: string;
  domainTags: string[];
  expiresAt?: string;
  daysUntilExpiry?: number;
  pageNumber: number;
  paragraphNumber: number;
  excerpt: string;
}

export type TenderSection =
  | 'Technical Specifications'
  | 'Mandatory Qualifications'
  | 'Commercial Terms'
  | 'SLA Requirements';

export type ComplianceStatus =
  | 'Compliant'
  | 'Partially Compliant'
  | 'Non-Compliant'
  | 'Needs Verification';

export type ResponseTone =
  | 'Executive Summary'
  | 'Detailed Technical'
  | 'Structured Matrix Cell';

export type ApprovalStage =
  | 'SME Draft Completion'
  | 'Compliance / Legal Sign-off'
  | 'Executive Approval Gate'
  | 'Ready for Export';

export interface CitationFragment {
  fileName: string;
  pageNumber: number;
  paragraphNumber: number;
  relevanceScore: number;
}

export interface AuditEntry {
  id: string;
  actor: string;
  role: string;
  message: string;
  version: string;
  timestampUtc: string;
}

export interface ComplianceRequirement {
  id: string;
  referenceCode: string;
  section: TenderSection;
  requirementText: string;
  status: ComplianceStatus;
  matchScore: number;
  matchedSource: string;
  flaggedForAddendumReReview: boolean;
  assignedSme: string;
  dueDate: string;
  escalationTriggered: boolean;
  tone: ResponseTone;
  draftedResponse: string;
  confidenceScore: number;
  abstained: boolean;
  citations: CitationFragment[];
  approvalStage: ApprovalStage;
  auditTrail: AuditEntry[];
}

export interface AddendumDiffItem {
  id: string;
  addendumTitle: string;
  referenceCode: string;
  changeType: 'Edited' | 'Inserted' | 'Deleted';
  previousText: string;
  updatedText: string;
  applied: boolean;
}

export interface ComplianceGapItem {
  id: string;
  mandatoryRequirement: string;
  identifiedVaultMatch: string;
  expiryOrStatus: string;
  actionRequired: string;
  resolved: boolean;
}

export type SubscriptionTier = 'Starter' | 'Professional' | 'Enterprise';

export interface TenantWorkspace {
  id: string;
  name: string;
  tier: SubscriptionTier;
  seatsUsed: number;
  seatsLimit: number;
  monthlyRfpsParsed: number;
  monthlyRfpLimit: number;
  storageUsedGb: number;
  storageLimitGb: number;
  ssoProvider: string;
}
