import type {
  AffectedCommunity,
  IssueCategory,
  IssueStatus,
  PriorityLevel,
  PriorityWeights,
  SupportedLanguage,
  VerificationVerdict,
} from './types.js';

export const DEFAULT_PRIORITY_WEIGHTS: PriorityWeights = {
  severity: 0.25,
  support: 0.2,
  safety: 0.2,
  vulnerable: 0.2,
  time: 0.1,
  evidence: 0.05,
};

export const DEFAULT_DUPLICATE_RADIUS_METERS = 100;

export const CATEGORY_OPTIONS: Array<{
  value: IssueCategory;
  label: string;
  department: string;
}> = [
  {
    value: 'roads_potholes',
    label: 'Roads & Potholes',
    department: 'Roads & Traffic',
  },
  {
    value: 'footpaths_walkways',
    label: 'Footpaths & Walkways',
    department: 'Footpaths & Pedestrian Safety',
  },
  {
    value: 'streetlights_lighting',
    label: 'Streetlights & Lighting',
    department: 'Street Lighting & Electrical',
  },
  {
    value: 'garbage_sanitation',
    label: 'Garbage & Sanitation',
    department: 'Solid Waste Management',
  },
  {
    value: 'water_leakage',
    label: 'Water Leakage',
    department: 'Water Supply',
  },
  {
    value: 'drainage_flooding',
    label: 'Drainage & Open Drains',
    department: 'Stormwater & Drainage',
  },
  {
    value: 'public_transport',
    label: 'Public Transport & Metro Access',
    department: 'Public Transport & Metro Access',
  },
  {
    value: 'accessibility_barriers',
    label: 'Accessibility Barriers',
    department: 'Accessibility & Civic Safety',
  },
  {
    value: 'safety_hazards',
    label: 'Public Safety Hazards',
    department: 'Accessibility & Civic Safety',
  },
  {
    value: 'other',
    label: 'Other Infrastructure',
    department: 'General Civic Maintenance',
  },
];

export const DEPARTMENT_OPTIONS = [
  'Roads & Traffic',
  'Footpaths & Pedestrian Safety',
  'Street Lighting & Electrical',
  'Solid Waste Management',
  'Water Supply',
  'Stormwater & Drainage',
  'Public Transport & Metro Access',
  'Accessibility & Civic Safety',
  'General Civic Maintenance',
] as const;

export const STATUS_ORDER: IssueStatus[] = [
  'reported',
  'under_review',
  'assigned',
  'in_progress',
  'repair_submitted',
  'resolved',
];

export const STATUS_LABELS: Record<IssueStatus, string> = {
  reported: 'Reported',
  under_review: 'Under Review',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  repair_submitted: 'Repair Submitted',
  resolved: 'Resolved',
};

export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
  critical: 'Critical Inspection',
};

export const AFFECTED_COMMUNITY_LABELS: Record<AffectedCommunity, string> = {
  women: 'Women & Night Pedestrians',
  senior_citizens: 'Senior Citizens',
  persons_with_disabilities: 'Persons with Disabilities',
  children: 'Children & School Commuters',
  commuters: 'Daily & Metro Commuters',
  general_public: 'General Public',
};

export const VERIFICATION_VERDICT_LABELS: Record<VerificationVerdict, string> = {
  appears_resolved: 'Appears Resolved',
  appears_partially_resolved: 'Appears Partially Resolved',
  appears_unresolved: 'Appears Unresolved',
  unable_to_verify: 'Unable to Verify',
};

export const SAFETY_ACCESSIBILITY_COMMUNITIES: AffectedCommunity[] = [
  'women',
  'senior_citizens',
  'persons_with_disabilities',
];

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  mr: 'मराठी (Marathi)',
};

// Default center: Pune, Maharashtra (for Pune Metro Edition fallback when GPS unavailable)
export const PUNE_DEFAULT_COORDS = {
  lat: 18.5204,
  lng: 73.8567,
};

export const UI_TRANSLATIONS: Record<
  SupportedLanguage,
  {
    tagline: string;
    home: string;
    explore: string;
    report: string;
    myIssues: string;
    reportIssue: string;
    nearbyIssues: string;
    priorityIssues: string;
    supportIssue: string;
    supported: string;
    follow: string;
    following: string;
    humanImpact: string;
    safetyAdvisory: string;
  }
> = {
  en: {
    tagline: 'Beyond Reporting. Towards Resolution.',
    home: 'Home',
    explore: 'Explore',
    report: 'Report',
    myIssues: 'My Issues',
    reportIssue: 'Report an Issue',
    nearbyIssues: 'Nearby Issues',
    priorityIssues: 'Priority Inspection Issues',
    supportIssue: 'Support Issue',
    supported: 'Supported',
    follow: 'Follow',
    following: 'Following',
    humanImpact: 'Human Impact & Inclusive Safety',
    safetyAdvisory:
      'Advisory prototype priority score — not an emergency service or official structural certification.',
  },
  hi: {
    tagline: 'शिकायत से आगे, समाधान की ओर।',
    home: 'होम',
    explore: 'खोजें',
    report: 'रिपोर्ट',
    myIssues: 'मेरी शिकायतें',
    reportIssue: 'समस्या रिपोर्ट करें',
    nearbyIssues: 'आसपास की समस्याएं',
    priorityIssues: 'उच्च प्राथमिकता वाली समस्याएं',
    supportIssue: 'समर्थन करें',
    supported: 'समर्थित',
    follow: 'फॉलो करें',
    following: 'फॉलो किया',
    humanImpact: 'मानवीय प्रभाव और समावेशी सुरक्षा',
    safetyAdvisory:
      'यह एक सलाहकार प्राथमिकता स्कोर है — यह आपातकालीन सेवा या आधिकारिक सुरक्षा प्रमाणन नहीं है।',
  },
  mr: {
    tagline: 'तक्रारीपलीकडे, समाधानाकडे.',
    home: 'मुख्यपृष्ठ',
    explore: 'शोध',
    report: 'तक्रार',
    myIssues: 'माझ्या तक्रारी',
    reportIssue: 'समस्या नोंदवा',
    nearbyIssues: 'जवळपासच्या समस्या',
    priorityIssues: 'प्राधान्य तपासणी समस्या',
    supportIssue: 'समर्थन द्या',
    supported: 'समर्थित',
    follow: 'फॉलो करा',
    following: 'फॉलो केले',
    humanImpact: 'मानवी परिणाम आणि समावेशक सुरक्षा',
    safetyAdvisory:
      'हा सल्लागार प्राधान्य स्कोर आहे — ही आपत्कालीन सेवा किंवा अधिकृत सुरक्षा प्रमाणपत्र नाही.',
  },
};
