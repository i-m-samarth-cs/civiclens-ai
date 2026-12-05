export type UserRole = 'citizen' | 'officer';

export type SupportedLanguage = 'en' | 'hi' | 'mr';

export type IssueCategory =
  | 'roads_potholes'
  | 'garbage_sanitation'
  | 'water_leakage'
  | 'drainage_flooding'
  | 'streetlights_lighting'
  | 'footpaths_walkways'
  | 'public_transport'
  | 'safety_hazards'
  | 'accessibility_barriers'
  | 'other';

export type IssueStatus =
  | 'reported'
  | 'under_review'
  | 'assigned'
  | 'in_progress'
  | 'repair_submitted'
  | 'resolved';

export type PriorityLevel = 'low' | 'moderate' | 'high' | 'critical';

export type AffectedCommunity =
  | 'women'
  | 'senior_citizens'
  | 'persons_with_disabilities'
  | 'children'
  | 'commuters'
  | 'general_public';

export type EvidenceQuality = 'high' | 'medium' | 'low';

export type VerificationVerdict =
  | 'appears_resolved'
  | 'appears_partially_resolved'
  | 'appears_unresolved'
  | 'unable_to_verify';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  preferredLanguage: SupportedLanguage;
  department?: string;
  createdAt: string;
}

export interface PriorityWeights {
  severity: number;
  support: number;
  safety: number;
  vulnerable: number;
  time: number;
  evidence: number;
}

export interface PriorityFactors {
  severityScore: number; // 0-100
  publicSafetyRiskScore: number; // 0-100
  vulnerableImpactScore: number; // 0-100
  evidenceConfidenceScore: number; // 0-100
  urgentHazard: boolean;
}

export interface PriorityResult {
  score: number; // 0-100
  level: PriorityLevel;
  explanation: string;
  breakdown: {
    severityContribution: number;
    supportContribution: number;
    safetyContribution: number;
    vulnerableContribution: number;
    timeContribution: number;
    evidenceContribution: number;
  };
  isOverridden: boolean;
  overrideReason?: string;
  overriddenByName?: string;
  overriddenAt?: string;
}

export interface AIAnalysisResult {
  title: string;
  description: string;
  category: IssueCategory;
  recommendedDepartment: string;
  severityScore: number;
  publicSafetyRiskScore: number;
  vulnerableImpactScore: number;
  affectedCommunities: AffectedCommunity[];
  humanImpactSummary: string;
  suggestedAction: string;
  explanation: string;
  evidenceQuality: EvidenceQuality;
  uncertaintyNote: string;
  urgentHazard: boolean;
  isValidCivicIssue: boolean;
  source: 'gemini' | 'unavailable';
  model?: string;
  language: SupportedLanguage;
}

export interface EvidenceItem {
  id: string;
  issueId: string;
  imageUrl: string;
  type: 'initial' | 'citizen_supplement' | 'repair_after';
  caption?: string;
  uploadedByUid: string;
  uploadedByLabel: string;
  createdAt: string;
}

export interface StatusHistoryEntry {
  id: string;
  issueId: string;
  fromStatus: IssueStatus | null;
  toStatus: IssueStatus;
  changedByUid: string;
  changedByName: string;
  changedByRole: UserRole;
  department?: string;
  reason?: string;
  createdAt: string;
}

export interface RepairVerification {
  id: string;
  issueId: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  verdict: VerificationVerdict;
  explanation: string;
  uncertaintyNote: string;
  confidence: number; // 0-100
  source: 'gemini' | 'unavailable';
  uploadedByUid: string;
  uploadedByName: string;
  citizenConfirmations: number;
  citizenDisputes: number;
  disputeFlagged: boolean;
  lastDisputeReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CitizenVerificationVote {
  id: string; // `${verificationId}_${uid}`
  verificationId: string;
  issueId: string;
  uid: string;
  decision: 'confirm' | 'dispute';
  reason?: string;
  createdAt: string;
}

export interface IssueLocation {
  lat: number;
  lng: number;
  geohash: string;
  addressLabel: string;
  wardOrArea?: string;
}

export interface CivicIssue {
  id: string;
  title: string;
  description: string;
  language: SupportedLanguage;
  category: IssueCategory;
  department: string;
  status: IssueStatus;
  location: IssueLocation;
  primaryImageUrl: string;
  reporterUid: string; // Kept server-side or masked in public responses
  reporterLabel: string; // Public safe label, e.g. "Aarav K. (Citizen)"
  aiAnalysis: AIAnalysisResult;
  priorityFactors: PriorityFactors;
  priority: PriorityResult;
  affectedCommunities: AffectedCommunity[];
  humanImpactSummary: string;
  supportCount: number;
  duplicateReportsPrevented: number;
  evidenceCount: number;
  followerCount: number;
  clientSubmissionId?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface PublicCivicIssue extends Omit<CivicIssue, 'reporterUid'> {
  isMine: boolean;
  hasSupported: boolean;
  isFollowing: boolean;
  evidence?: EvidenceItem[];
  statusHistory?: StatusHistoryEntry[];
  latestRepairVerification?: RepairVerification | null;
  myVerificationVote?: 'confirm' | 'dispute' | null;
}

export interface DuplicateMatchCandidate {
  issue: PublicCivicIssue;
  distanceMeters: number;
  categoryMatch: boolean;
  similarityScore: number; // 0-100
  visualMatchConfidence?: number;
  matchReason: string;
  recommendedAction: 'support_existing' | 'possible_duplicate' | 'distinct';
}

export interface NotificationItem {
  id: string;
  issueId: string;
  issueTitle: string;
  toStatus: IssueStatus;
  reason?: string;
  actorName: string;
  createdAt: string;
}

export interface DashboardStats {
  totalIssues: number;
  activeIssues: number;
  resolvedIssues: number;
  disputedRepairs: number;
  duplicatesPrevented: number;
  totalCommunitySupports: number;
  inclusiveSafetyIssues: number;
  criticalPriorityIssues: number;
  byCategory: Record<string, number>;
  byStatus: Record<IssueStatus, number>;
  byPriority: Record<PriorityLevel, number>;
  byDepartment: Record<string, number>;
}
