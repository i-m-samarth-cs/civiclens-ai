import type {
  AffectedCommunity,
  IssueCategory,
  IssueStatus,
  PriorityLevel,
  SupportedLanguage,
  VerificationVerdict,
} from '@shared/types';

export interface AppStrings {
  appName: string;
  tagline: string;
  nav: {
    home: string;
    explore: string;
    report: string;
    myReports: string;
    profile: string;
  };
  header: {
    signIn: string;
    dayMode: string;
    nightMode: string;
    municipalView: string;
    citizenView: string;
    notifications: string;
    noNotifications: string;
  };
  hero: {
    badge: string;
    headlineA: string;
    headlineB: string;
    subtitle: string;
    promptPrefix: string;
    reportCta: string;
    exploreCta: string;
    examples: string[];
  };
  home: {
    activeIssues: string;
    duplicatesPrevented: string;
    resolved: string;
    safetyAccess: string;
    emptyTitle: string;
    emptySubtitle: string;
    nearbyTitle: string;
    nearbyGpsSub: string;
    nearbyNoGpsSub: string;
    useGps: string;
    openMap: string;
    priorityTitle: string;
    prioritySub: string;
    recentlyResolved: string;
    viewAll: string;
    safetyShortcut: string;
    accessShortcut: string;
  };
  explore: {
    searchPlaceholder: string;
    locateMe: string;
    both: string;
    map: string;
    list: string;
    statusFilter: string;
    all: string;
    active: string;
    urgent: string;
    safety: string;
    accessibility: string;
    categoryFilter: string;
    allCategories: string;
    sortBy: string;
    sortPriority: string;
    sortDistance: string;
    sortSupport: string;
    sortRecent: string;
    noMatches: string;
    complaintsCount: string;
    legendCritical: string;
    legendHigh: string;
    legendModerate: string;
    legendLow: string;
    legendResolved: string;
  };
  report: {
    title: string;
    step1: string;
    step2: string;
    step3: string;
    offlineBadge: string;
    photoLabel: string;
    takePhoto: string;
    chooseGallery: string;
    languageLabel: string;
    noteLabel: string;
    notePlaceholder: string;
    voiceStart: string;
    voiceListening: string;
    locationLabel: string;
    useGps: string;
    addressPlaceholder: string;
    analyzeBtn: string;
    analyzingBtn: string;
    manualBtn: string;
    saveOfflineBtn: string;
    backToCapture: string;
    backToReview: string;
    retryAiBtn: string;
    fieldTitle: string;
    fieldCategory: string;
    fieldDepartment: string;
    fieldDescription: string;
    whoAffected: string;
    humanImpactLabel: string;
    urgentCheck: string;
    checkDuplicatesBtn: string;
    checkingDuplicatesBtn: string;
    duplicateBanner: string;
    supportExistingBtn: string;
    inspectBtn: string;
    recurringTitle: string;
    recurringDesc: string;
    submitSeparateBtn: string;
    submittingBtn: string;
    awaySuffix: string;
    supportsSuffix: string;
  };
  myReports: {
    title: string;
    subtitle: string;
    reported: string;
    supported: string;
    following: string;
    drafts: string;
    signInPrompt: string;
    emptyList: string;
    noDrafts: string;
    draftBadge: string;
    resumeDraft: string;
  };
  profile: {
    title: string;
    subtitle: string;
    signedInAs: string;
    guestLabel: string;
    citizenRole: string;
    officerRole: string;
    languageTitle: string;
    appearanceTitle: string;
    dayLabel: string;
    nightLabel: string;
    accessibilityTitle: string;
    largeTextLabel: string;
    largeTextDesc: string;
    municipalTitle: string;
    openMunicipalBtn: string;
    installTitle: string;
    installBtn: string;
    installAndroid: string;
    installIos: string;
    emergencyTitle: string;
    emergencyDesc: string;
    call112: string;
    privacyTitle: string;
    privacyDesc: string;
    signOut: string;
    signInBtn: string;
  };
  card: {
    support: string;
    supported: string;
    merged: string;
    details: string;
  };
  detail: {
    recordLabel: string;
    share: string;
    print: string;
    copyComplaint: string;
    copiedNotice: string;
    follow: string;
    following: string;
    addPhoto: string;
    evidenceTitle: string;
    descriptionTitle: string;
    suggestedAction: string;
    humanImpactTitle: string;
    priorityTitle: string;
    advisoryNote: string;
    locationTitle: string;
    timelineTitle: string;
    relatedHintTitle: string;
    beforeLabel: string;
    afterLabel: string;
    repairTitle: string;
    confirmResolved: string;
    disputeBtn: string;
    disputePrompt: string;
    submitDispute: string;
    cancel: string;
  };
  auth: {
    title: string;
    subtitle: string;
    googleBtn: string;
    googleRedirectBtn: string;
    orDivider: string;
    namePlaceholder: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    signInEmail: string;
    createAccount: string;
    needAccount: string;
    haveAccount: string;
    forgotPassword: string;
  };
  categories: Record<IssueCategory, string>;
  statuses: Record<IssueStatus, string>;
  priorities: Record<PriorityLevel, string>;
  communities: Record<AffectedCommunity, string>;
  verdicts: Record<VerificationVerdict, string>;
}

const EN: AppStrings = {
  appName: 'CivicLens AI',
  tagline: 'Beyond Reporting. Towards Resolution.',
  nav: {
    home: 'Home',
    explore: 'Explore',
    report: 'Report',
    myReports: 'My Reports',
    profile: 'Profile',
  },
  header: {
    signIn: 'Sign In',
    dayMode: 'Day mode',
    nightMode: 'Night mode',
    municipalView: 'Municipal Portal',
    citizenView: 'Citizen App',
    notifications: 'Updates',
    noNotifications: 'No status updates on your reported or followed issues yet.',
  },
  hero: {
    badge: 'Pune Civic Safety & Resolution',
    headlineA: 'See the problem.',
    headlineB: 'Verify the change.',
    subtitle:
      'Snap one photo to document hazards, support existing nearby complaints instead of duplicating, and verify repairs together.',
    promptPrefix: 'Spotted a',
    reportCta: 'Report an Issue',
    exploreCta: 'Explore Map',
    examples: [
      'broken footpath',
      'unlit streetlight',
      'blocked wheelchair ramp',
      'water pipeline leak',
      'open drain',
    ],
  },
  home: {
    activeIssues: 'Active Issues',
    duplicatesPrevented: 'Duplicates Prevented',
    resolved: 'Resolved',
    safetyAccess: 'Safety & Access',
    emptyTitle: 'No civic complaints recorded yet.',
    emptySubtitle:
      'Use Report to submit the first photograph-verified infrastructure issue.',
    nearbyTitle: 'Nearby Issues',
    nearbyGpsSub: 'Sorted by distance from your GPS location.',
    nearbyNoGpsSub: 'Enable GPS to sort issues closest to you.',
    useGps: 'Use My GPS',
    openMap: 'Open Map',
    priorityTitle: 'High-Priority Inspections',
    prioritySub:
      'Ranked by CivicPulse using severity, safety risk, vulnerable impact, and community support.',
    recentlyResolved: 'Recently Resolved',
    viewAll: 'View All',
    safetyShortcut: 'Women & Night Safety',
    accessShortcut: 'Senior & Disability Access',
  },
  explore: {
    searchPlaceholder: 'Search street, landmark, issue, or department...',
    locateMe: 'Locate Me',
    both: 'Both',
    map: 'Map',
    list: 'List',
    statusFilter: 'Status',
    all: 'All',
    active: 'Active',
    urgent: 'Urgent',
    safety: 'Safety',
    accessibility: 'Accessibility',
    categoryFilter: 'Category',
    allCategories: 'All Categories',
    sortBy: 'Sort',
    sortPriority: 'Priority',
    sortDistance: 'Nearest',
    sortSupport: 'Support',
    sortRecent: 'Recent',
    noMatches: 'No civic complaints match the selected filters.',
    complaintsCount: 'complaints',
    legendCritical: 'Critical',
    legendHigh: 'High',
    legendModerate: 'Moderate',
    legendLow: 'Low',
    legendResolved: 'Resolved',
  },
  report: {
    title: 'Report a Civic Issue',
    step1: 'Step 1 of 3: Capture photo and set location',
    step2: 'Step 2 of 3: Review and edit structured report',
    step3: 'Step 3 of 3: CivicMerge nearby duplicate check',
    offlineBadge: 'Offline Mode',
    photoLabel: '1. Infrastructure Photograph',
    takePhoto: 'Take Photo (Camera)',
    chooseGallery: 'Choose from Gallery',
    languageLabel: 'Report Language',
    noteLabel: 'Short Note (Optional)',
    notePlaceholder: 'e.g., Broken slab outside metro lift gate 2',
    voiceStart: 'Voice Note',
    voiceListening: 'Listening...',
    locationLabel: '2. Exact Location (GPS or Tap Map)',
    useGps: 'Use My GPS',
    addressPlaceholder: 'Street name / Landmark / Metro station nearby',
    analyzeBtn: 'Analyze with Gemini',
    analyzingBtn: 'Analyzing photograph...',
    manualBtn: 'Enter Manually',
    saveOfflineBtn: 'Save Offline',
    backToCapture: 'Back to photo & location',
    backToReview: 'Back to edit details',
    retryAiBtn: 'Retry Gemini Analysis',
    fieldTitle: 'Complaint Title',
    fieldCategory: 'Category',
    fieldDepartment: 'Recommended Department',
    fieldDescription: 'Description',
    whoAffected: 'Who could be affected? (CivicShield Inclusive Safety)',
    humanImpactLabel: 'Human Impact Summary',
    urgentCheck: 'Urgent physical hazard (open drain, live wire, collapsed slab)',
    checkDuplicatesBtn: 'Check Nearby Duplicates & Continue',
    checkingDuplicatesBtn: 'Checking nearby complaints...',
    duplicateBanner:
      'This issue may already have been reported nearby. Supporting it increases priority without creating duplicate paperwork.',
    supportExistingBtn: 'Support Existing Issue (+ Attach Photo)',
    inspectBtn: 'Inspect',
    recurringTitle: 'Recurring Infrastructure Notice',
    recurringDesc:
      'A similar issue was previously marked resolved nearby. Submitting this marks a potential recurrence:',
    submitSeparateBtn: 'Report as a Different Issue — Submit',
    submittingBtn: 'Submitting complaint...',
    awaySuffix: 'm away',
    supportsSuffix: 'supports',
  },
  myReports: {
    title: 'My Reports & Activity',
    subtitle:
      'Track complaints you reported, supported, or follow, plus offline drafts.',
    reported: 'Reported',
    supported: 'Supported',
    following: 'Following',
    drafts: 'Offline Drafts',
    signInPrompt:
      'Sign in to view complaints you have reported, supported, or followed.',
    emptyList: 'No complaints in this list yet.',
    noDrafts: 'No offline drafts saved on this device.',
    draftBadge: 'Saved Offline — Not Yet Submitted',
    resumeDraft: 'Review & Submit',
  },
  profile: {
    title: 'Profile & Preferences',
    subtitle: 'Manage language, day/night display, accessibility, and account.',
    signedInAs: 'Signed in as',
    guestLabel: 'Not signed in',
    citizenRole: 'Verified Citizen',
    officerRole: 'Municipal Officer',
    languageTitle: 'App & Report Language',
    appearanceTitle: 'Display Mode',
    dayLabel: 'Day (Light)',
    nightLabel: 'Night (Dark)',
    accessibilityTitle: 'Accessibility',
    largeTextLabel: 'Larger Text Mode',
    largeTextDesc: 'Increases text and button readability for senior citizens.',
    municipalTitle: 'Municipal Authority Access',
    openMunicipalBtn: 'Open Municipal Dashboard',
    installTitle: 'Install Mobile App (PWA)',
    installBtn: 'Install CivicLens App',
    installAndroid: 'Android Chrome: Menu (⋮) → Install app.',
    installIos: 'iPhone Safari: Share → Add to Home Screen.',
    emergencyTitle: 'Emergency Notice',
    emergencyDesc:
      'CivicLens is not an emergency service. For immediate danger, call 112.',
    call112: 'Call 112 Helpline',
    privacyTitle: 'Privacy & Data',
    privacyDesc:
      'EXIF camera metadata is stripped before storage and reporter emails/UIDs are never shown publicly.',
    signOut: 'Sign Out',
    signInBtn: 'Sign In',
  },
  card: {
    support: 'Support',
    supported: 'Supported',
    merged: 'merged',
    details: 'Details',
  },
  detail: {
    recordLabel: 'Complaint Record',
    share: 'Share',
    print: 'Print',
    copyComplaint: 'Copy Summary',
    copiedNotice: 'Structured complaint summary copied.',
    follow: 'Follow',
    following: 'Following',
    addPhoto: 'Add Photo Evidence',
    evidenceTitle: 'Evidence Photographs',
    descriptionTitle: 'Issue Description',
    suggestedAction: 'Suggested Action',
    humanImpactTitle: 'Human Impact & Inclusive Safety',
    priorityTitle: 'CivicPulse Priority Breakdown',
    advisoryNote:
      'Advisory prototype priority score — not an official structural safety certification or emergency service.',
    locationTitle: 'Location',
    timelineTitle: 'Status Timeline',
    relatedHintTitle: 'CivicConnect Inspection Note',
    beforeLabel: 'Before (Original Report)',
    afterLabel: 'After (Repair Evidence)',
    repairTitle: 'Repair Verification (Before & After)',
    confirmResolved: 'Confirm Resolved',
    disputeBtn: 'Dispute',
    disputePrompt: 'Why does this issue remain unresolved?',
    submitDispute: 'Submit Dispute',
    cancel: 'Cancel',
  },
  auth: {
    title: 'Sign in to CivicLens AI',
    subtitle: 'Report issues, support nearby complaints, and verify repairs.',
    googleBtn: 'Continue with Google',
    googleRedirectBtn: 'Trouble with popup? Sign in with Google via page redirect',
    orDivider: 'or',
    namePlaceholder: 'Full name',
    emailPlaceholder: 'Email address',
    passwordPlaceholder: 'Password',
    signInEmail: 'Sign in with Email',
    createAccount: 'Create Account',
    needAccount: 'Need an account? Sign up',
    haveAccount: 'Already have an account? Sign in',
    forgotPassword: 'Forgot password?',
  },
  categories: {
    roads_potholes: 'Roads & Potholes',
    footpaths_walkways: 'Footpaths & Walkways',
    streetlights_lighting: 'Streetlights & Lighting',
    garbage_sanitation: 'Garbage & Sanitation',
    water_leakage: 'Water Leakage',
    drainage_flooding: 'Drainage & Open Drains',
    public_transport: 'Public Transport & Metro',
    accessibility_barriers: 'Accessibility Barriers',
    safety_hazards: 'Public Safety Hazards',
    other: 'Other Infrastructure',
  },
  statuses: {
    reported: 'Reported',
    under_review: 'Under Review',
    assigned: 'Assigned',
    in_progress: 'In Progress',
    repair_submitted: 'Repair Submitted',
    resolved: 'Resolved',
  },
  priorities: {
    low: 'Low',
    moderate: 'Moderate',
    high: 'High',
    critical: 'Critical Inspection',
  },
  communities: {
    women: 'Women & Night Pedestrians',
    senior_citizens: 'Senior Citizens',
    persons_with_disabilities: 'Persons with Disabilities',
    children: 'Children & School Commuters',
    commuters: 'Daily & Metro Commuters',
    general_public: 'General Public',
  },
  verdicts: {
    appears_resolved: 'Appears Resolved',
    appears_partially_resolved: 'Appears Partially Resolved',
    appears_unresolved: 'Appears Unresolved',
    unable_to_verify: 'Unable to Verify',
  },
};

const HI: AppStrings = {
  appName: 'CivicLens AI',
  tagline: 'शिकायत से आगे, समाधान की ओर।',
  nav: {
    home: 'होम',
    explore: 'खोजें',
    report: 'रिपोर्ट',
    myReports: 'मेरी रिपोर्ट',
    profile: 'प्रोफ़ाइल',
  },
  header: {
    signIn: 'साइन इन',
    dayMode: 'दिन मोड',
    nightMode: 'रात मोड',
    municipalView: 'नगरपालिका पोर्टल',
    citizenView: 'नागरिक ऐप',
    notifications: 'अपडेट',
    noNotifications: 'आपकी रिपोर्ट या फ़ॉलो की गई समस्याओं पर अभी कोई नया अपडेट नहीं है।',
  },
  hero: {
    badge: 'पुणे नागरिक सुरक्षा और समाधान',
    headlineA: 'समस्या दिखाएं।',
    headlineB: 'सुधार की पुष्टि करें।',
    subtitle:
      'खतरे की एक फ़ोटो लें, डुप्लिकेट बनाने के बजाय पास की मौजूदा शिकायत का समर्थन करें और मरम्मत की जांच साथ करें।',
    promptPrefix: 'क्या आपने देखा',
    reportCta: 'समस्या रिपोर्ट करें',
    exploreCta: 'मैप देखें',
    examples: [
      'टूटा हुआ फुटपाथ',
      'बंद स्ट्रीटलाइट',
      'बाधित व्हीलचेयर रैंप',
      'पानी की पाइप लीकेज',
      'खुली नाली',
    ],
  },
  home: {
    activeIssues: 'सक्रिय समस्याएं',
    duplicatesPrevented: 'रोके गए डुप्लिकेट',
    resolved: 'हल हुईं',
    safetyAccess: 'सुरक्षा और सुगमता',
    emptyTitle: 'अभी डेटाबेस में कोई सक्रिय शिकायत दर्ज नहीं है।',
    emptySubtitle: 'पहली फ़ोटो-सत्यापित समस्या दर्ज करने के लिए रिपोर्ट टैब का उपयोग करें।',
    nearbyTitle: 'आसपास की समस्याएं',
    nearbyGpsSub: 'आपके GPS स्थान से दूरी के अनुसार क्रमबद्ध।',
    nearbyNoGpsSub: 'नज़दीकी समस्याएं देखने के लिए GPS चालू करें।',
    useGps: 'मेरा GPS उपयोग करें',
    openMap: 'मैप खोलें',
    priorityTitle: 'उच्च प्राथमिकता जांच',
    prioritySub:
      'गंभीरता, सुरक्षा जोखिम, संवेदनशील प्रभाव और जन समर्थन के आधार पर क्रमबद्ध।',
    recentlyResolved: 'हाल ही में हल हुईं',
    viewAll: 'सभी देखें',
    safetyShortcut: 'महिला व रात्रि सुरक्षा',
    accessShortcut: 'वरिष्ठ व दिव्यांग सुगमता',
  },
  explore: {
    searchPlaceholder: 'सड़क, स्थान, समस्या या विभाग खोजें...',
    locateMe: 'मेरा स्थान',
    both: 'दोनों',
    map: 'मैप',
    list: 'सूची',
    statusFilter: 'स्थिति',
    all: 'सभी',
    active: 'सक्रिय',
    urgent: 'अत्यावश्यक',
    safety: 'सुरक्षा',
    accessibility: 'सुगमता',
    categoryFilter: 'श्रेणी',
    allCategories: 'सभी श्रेणियां',
    sortBy: 'क्रम',
    sortPriority: 'प्राथमिकता',
    sortDistance: 'सबसे नज़दीक',
    sortSupport: 'समर्थन',
    sortRecent: 'नवीनतम',
    noMatches: 'चयनित फ़िल्टर से कोई शिकायत मेल नहीं खाती।',
    complaintsCount: 'शिकायतें',
    legendCritical: 'अति गंभीर',
    legendHigh: 'उच्च',
    legendModerate: 'मध्यम',
    legendLow: 'कम',
    legendResolved: 'हल हुई',
  },
  report: {
    title: 'नागरिक समस्या रिपोर्ट करें',
    step1: 'चरण 1/3: फ़ोटो लें और स्थान चुनें',
    step2: 'चरण 2/3: विवरण जांचें और संपादित करें',
    step3: 'चरण 3/3: CivicMerge नज़दीकी डुप्लिकेट जांच',
    offlineBadge: 'ऑफ़लाइन मोड',
    photoLabel: '1. समस्या की फ़ोटो',
    takePhoto: 'कैमरा से फ़ोटो लें',
    chooseGallery: 'गैलरी से चुनें',
    languageLabel: 'रिपोर्ट की भाषा',
    noteLabel: 'संक्षिप्त टिप्पणी (वैकल्पिक)',
    notePlaceholder: 'उदा., मेट्रो लिफ्ट गेट 2 के बाहर टूटा स्लैब',
    voiceStart: 'आवाज़ से लिखें',
    voiceListening: 'सुन रहा है...',
    locationLabel: '2. सटीक स्थान (GPS या मैप पर टैप करें)',
    useGps: 'मेरा GPS उपयोग करें',
    addressPlaceholder: 'सड़क का नाम / लैंडमार्क / नज़दीकी मेट्रो स्टेशन',
    analyzeBtn: 'Gemini से विश्लेषण करें',
    analyzingBtn: 'फ़ोटो का विश्लेषण हो रहा है...',
    manualBtn: 'स्वयं दर्ज करें',
    saveOfflineBtn: 'ऑफ़लाइन सहेजें',
    backToCapture: 'फ़ोटो और स्थान पर वापस जाएं',
    backToReview: 'विवरण संपादन पर वापस जाएं',
    retryAiBtn: 'Gemini विश्लेषण पुनः प्रयास करें',
    fieldTitle: 'शिकायत शीर्षक',
    fieldCategory: 'श्रेणी',
    fieldDepartment: 'सुझावित विभाग',
    fieldDescription: 'विवरण',
    whoAffected: 'कौन प्रभावित हो सकता है? (CivicShield समावेशी सुरक्षा)',
    humanImpactLabel: 'मानवीय प्रभाव सारांश',
    urgentCheck: 'तत्काल भौतिक खतरा (खुली नाली, खुला तार, टूटा फुटपाथ)',
    checkDuplicatesBtn: 'नज़दीकी डुप्लिकेट जांचें और आगे बढ़ें',
    checkingDuplicatesBtn: '100 मीटर में शिकायतें जांची जा रही हैं...',
    duplicateBanner:
      'संभव है कि यह समस्या पहले ही पास में रिपोर्ट की जा चुकी हो। मौजूदा शिकायत का समर्थन करने से प्राथमिकता बढ़ती है।',
    supportExistingBtn: 'मौजूदा शिकायत का समर्थन करें (+ फ़ोटो जोड़ें)',
    inspectBtn: 'देखें',
    recurringTitle: 'बार-बार होने वाली समस्या सूचना',
    recurringDesc:
      'इसी श्रेणी की एक समस्या पहले भी पास में हल घोषित की गई थी:',
    submitSeparateBtn: 'यह अलग समस्या है — नई शिकायत दर्ज करें',
    submittingBtn: 'शिकायत दर्ज हो रही है...',
    awaySuffix: 'मी दूर',
    supportsSuffix: 'समर्थन',
  },
  myReports: {
    title: 'मेरी रिपोर्ट और गतिविधि',
    subtitle: 'आपकी दर्ज, समर्थित, फ़ॉलो की गई शिकायतें और ऑफ़लाइन ड्राफ्ट।',
    reported: 'मेरी दर्ज',
    supported: 'समर्थित',
    following: 'फ़ॉलो की गईं',
    drafts: 'ऑफ़लाइन ड्राफ्ट',
    signInPrompt:
      'अपनी दर्ज, समर्थित या फ़ॉलो की गई शिकायतें देखने के लिए साइन इन करें।',
    emptyList: 'इस सूची में अभी कोई शिकायत नहीं है।',
    noDrafts: 'इस डिवाइस पर कोई ऑफ़लाइन ड्राफ्ट सहेजा नहीं गया है।',
    draftBadge: 'ऑफ़लाइन सहेजा गया — अभी सबमिट नहीं',
    resumeDraft: 'समीक्षा करें व सबमिट करें',
  },
  profile: {
    title: 'प्रोफ़ाइल और प्राथमिकताएं',
    subtitle: 'भाषा, दिन/रात थीम, सुगमता और खाता प्रबंधित करें।',
    signedInAs: 'साइन इन खाता',
    guestLabel: 'साइन इन नहीं है',
    citizenRole: 'सत्यापित नागरिक',
    officerRole: 'नगरपालिका अधिकारी',
    languageTitle: 'ऐप और रिपोर्ट भाषा',
    appearanceTitle: 'डिस्प्ले मोड',
    dayLabel: 'दिन (हल्का)',
    nightLabel: 'रात (डार्क)',
    accessibilityTitle: 'सुगमता (Accessibility)',
    largeTextLabel: 'बड़ा टेक्स्ट मोड',
    largeTextDesc: 'वरिष्ठ नागरिकों के लिए बड़े अक्षर और स्पष्ट बटन।',
    municipalTitle: 'नगरपालिका अधिकारी डैशबोर्ड',
    openMunicipalBtn: 'नगरपालिका डैशबोर्ड खोलें',
    installTitle: 'मोबाइल ऐप इंस्टॉल करें (PWA)',
    installBtn: 'CivicLens ऐप इंस्टॉल करें',
    installAndroid: 'Android Chrome: मेन्यू (⋮) → Install app।',
    installIos: 'iPhone Safari: Share → Add to Home Screen।',
    emergencyTitle: 'आपातकालीन सूचना',
    emergencyDesc:
      'CivicLens आपातकालीन सेवा नहीं है। तत्काल खतरे के लिए 112 पर कॉल करें।',
    call112: '112 हेल्पलाइन पर कॉल करें',
    privacyTitle: 'गोपनीयता और डेटा',
    privacyDesc:
      'फ़ोटो से EXIF मेटाडेटा हटाया जाता है और रिपोर्टकर्ता का ईमेल सार्वजनिक नहीं दिखता।',
    signOut: 'साइन आउट',
    signInBtn: 'साइन इन करें',
  },
  card: {
    support: 'समर्थन',
    supported: 'समर्थित',
    merged: 'मर्ज',
    details: 'विवरण',
  },
  detail: {
    recordLabel: 'शिकायत रिकॉर्ड',
    share: 'शेयर',
    print: 'प्रिंट',
    copyComplaint: 'सारांश कॉपी करें',
    copiedNotice: 'शिकायत सारांश क्लिपबोर्ड पर कॉपी हो गया।',
    follow: 'फ़ॉलो करें',
    following: 'फ़ॉलो किया',
    addPhoto: 'अतिरिक्त फ़ोटो जोड़ें',
    evidenceTitle: 'प्रमाण फ़ोटो',
    descriptionTitle: 'समस्या विवरण',
    suggestedAction: 'सुझावित कार्रवाई',
    humanImpactTitle: 'मानवीय प्रभाव और समावेशी सुरक्षा',
    priorityTitle: 'CivicPulse प्राथमिकता विवरण',
    advisoryNote:
      'यह एक सलाहकार प्राथमिकता स्कोर है — यह आधिकारिक सुरक्षा प्रमाणन या आपातकालीन सेवा नहीं है।',
    locationTitle: 'स्थान',
    timelineTitle: 'स्थिति समयरेखा',
    relatedHintTitle: 'CivicConnect निरीक्षण नोट',
    beforeLabel: 'पहले (मूल रिपोर्ट)',
    afterLabel: 'बाद में (मरम्मत प्रमाण)',
    repairTitle: 'मरम्मत सत्यापन (पहले और बाद)',
    confirmResolved: 'समाधान की पुष्टि करें',
    disputeBtn: 'विवाद दर्ज करें',
    disputePrompt: 'यह समस्या अभी भी हल क्यों नहीं हुई है?',
    submitDispute: 'विवाद सबमिट करें',
    cancel: 'रद्द करें',
  },
  auth: {
    title: 'CivicLens AI में साइन इन करें',
    subtitle: 'समस्याएं रिपोर्ट करें, समर्थन दें और मरम्मत की पुष्टि करें।',
    googleBtn: 'Google से जारी रखें',
    googleRedirectBtn: 'पॉपअप में समस्या है? पेज रीडायरेक्ट से Google साइन इन करें',
    orDivider: 'या',
    namePlaceholder: 'पूरा नाम',
    emailPlaceholder: 'ईमेल पता',
    passwordPlaceholder: 'पासवर्ड',
    signInEmail: 'ईमेल से साइन इन करें',
    createAccount: 'नया खाता बनाएं',
    needAccount: 'खाता नहीं है? साइन अप करें',
    haveAccount: 'पहले से खाता है? साइन इन करें',
    forgotPassword: 'पासवर्ड भूल गए?',
  },
  categories: {
    roads_potholes: 'सड़कें और गड्ढे',
    footpaths_walkways: 'फुटपाथ और पैदल मार्ग',
    streetlights_lighting: 'स्ट्रीटलाइट और रोशनी',
    garbage_sanitation: 'कचरा और स्वच्छता',
    water_leakage: 'पानी का रिसाव',
    drainage_flooding: 'नाली और जलभराव',
    public_transport: 'सार्वजनिक परिवहन व मेट्रो',
    accessibility_barriers: 'सुगमता बाधाएं',
    safety_hazards: 'सार्वजनिक सुरक्षा खतरे',
    other: 'अन्य बुनियादी ढांचा',
  },
  statuses: {
    reported: 'रिपोर्ट की गई',
    under_review: 'समीक्षाधीन',
    assigned: 'विभाग को सौंपी गई',
    in_progress: 'कार्य प्रगति पर',
    repair_submitted: 'मरम्मत प्रमाण अपलोड',
    resolved: 'हल हो गई',
  },
  priorities: {
    low: 'कम',
    moderate: 'मध्यम',
    high: 'उच्च',
    critical: 'अति गंभीर जांच',
  },
  communities: {
    women: 'महिलाएं व रात्रि पैदल यात्री',
    senior_citizens: 'वरिष्ठ नागरिक',
    persons_with_disabilities: 'दिव्यांगजन',
    children: 'बच्चे व स्कूली छात्र',
    commuters: 'दैनिक व मेट्रो यात्री',
    general_public: 'आम नागरिक',
  },
  verdicts: {
    appears_resolved: 'हल प्रतीत होता है',
    appears_partially_resolved: 'आंशिक रूप से हल प्रतीत',
    appears_unresolved: 'हल नहीं हुआ प्रतीत',
    unable_to_verify: 'सत्यापन करने में असमर्थ',
  },
};

const MR: AppStrings = {
  appName: 'CivicLens AI',
  tagline: 'तक्रारीपलीकडे, समाधानाकडे.',
  nav: {
    home: 'मुख्यपृष्ठ',
    explore: 'शोध',
    report: 'तक्रार',
    myReports: 'माझ्या तक्रारी',
    profile: 'प्रोफाइल',
  },
  header: {
    signIn: 'साइन इन',
    dayMode: 'दिवस मोड',
    nightMode: 'रात्र मोड',
    municipalView: 'महापालिका पोर्टल',
    citizenView: 'नागरिक अ‍ॅप',
    notifications: 'अपडेट्स',
    noNotifications: 'तुमच्या तक्रारींवर अद्याप नवीन अपडेट नाही.',
  },
  hero: {
    badge: 'पुणे नागरी सुरक्षा व समाधान',
    headlineA: 'समस्या दाखवा.',
    headlineB: 'बदलाची पडताळणी करा.',
    subtitle:
      'धोक्याचा एक फोटो काढा, डुप्लिकेट करण्याऐवजी जवळच्या तक्रारीला पाठिंबा द्या आणि दुरुस्तीची एकत्र पडताळणी करा.',
    promptPrefix: 'तुम्हाला दिसली का',
    reportCta: 'तक्रार नोंदवा',
    exploreCta: 'नकाशा पहा',
    examples: [
      'तुटलेला फूटपाथ',
      'बंद स्ट्रीटलाइट',
      'अडवलेला व्हीलचेअर रॅम्प',
      'पाण्याची पाईप गळती',
      'उघडे गटार',
    ],
  },
  home: {
    activeIssues: 'सक्रिय तक्रारी',
    duplicatesPrevented: 'टाळलेले डुप्लिकेट',
    resolved: 'सोडवलेल्या',
    safetyAccess: 'सुरक्षा व सुगमता',
    emptyTitle: 'डेटाबेसमध्ये अद्याप सक्रिय तक्रार नाही.',
    emptySubtitle: 'पहिली फोटो-पडताळणी तक्रार नोंदवण्यासाठी तक्रार टॅब वापरा.',
    nearbyTitle: 'जवळपासच्या समस्या',
    nearbyGpsSub: 'तुमच्या GPS ठिकाणापासूनच्या अंतरानुसार.',
    nearbyNoGpsSub: 'जवळपासच्या तक्रारी पाहण्यासाठी GPS सुरू करा.',
    useGps: 'माझा GPS वापरा',
    openMap: 'नकाशा उघडा',
    priorityTitle: 'प्राधान्य तपासणी तक्रारी',
    prioritySub:
      'तीव्रता, सुरक्षा धोका, असुरक्षित गटांवरील परिणाम आणि लोकसमर्थनानुसार क्रमवारी.',
    recentlyResolved: 'अलीकडे सोडवलेल्या',
    viewAll: 'सर्व पहा',
    safetyShortcut: 'महिला व रात्र सुरक्षा',
    accessShortcut: 'ज्येष्ठ व दिव्यांग सुगमता',
  },
  explore: {
    searchPlaceholder: 'रस्ता, ठिकाण, तक्रार किंवा विभाग शोधा...',
    locateMe: 'माझे ठिकाण',
    both: 'दोन्ही',
    map: 'नकाशा',
    list: 'यादी',
    statusFilter: 'स्थिती',
    all: 'सर्व',
    active: 'सक्रिय',
    urgent: 'तातडीचे',
    safety: 'सुरक्षा',
    accessibility: 'सुगमता',
    categoryFilter: 'प्रकार',
    allCategories: 'सर्व प्रकार',
    sortBy: 'क्रम',
    sortPriority: 'प्राधान्य',
    sortDistance: 'जवळचे',
    sortSupport: 'पाठिंबा',
    sortRecent: 'नवीनतम',
    noMatches: 'निवडलेल्या फिल्टरनुसार कोणतीही तक्रार सापडली नाही.',
    complaintsCount: 'तक्रारी',
    legendCritical: 'अति गंभीर',
    legendHigh: 'उच्च',
    legendModerate: 'मध्यम',
    legendLow: 'कमी',
    legendResolved: 'सोडवलेली',
  },
  report: {
    title: 'नागरी तक्रार नोंदवा',
    step1: 'पायरी 1/3: फोटो काढा आणि ठिकाण निवडा',
    step2: 'पायरी 2/3: तपशील तपासा आणि बदला',
    step3: 'पायरी 3/3: CivicMerge जवळच्या तक्रारींची तपासणी',
    offlineBadge: 'ऑफलाइन मोड',
    photoLabel: '1. समस्येचा फोटो',
    takePhoto: 'कॅमेऱ्याने फोटो काढा',
    chooseGallery: 'गॅलरीमधून निवडा',
    languageLabel: 'तक्रारीची भाषा',
    noteLabel: 'थोडक्यात टीप (ऐच्छिक)',
    notePlaceholder: 'उदा., मेट्रो लिफ्ट गेट 2 बाहेर तुटलेला स्लॅब',
    voiceStart: 'आवाजाने लिहा',
    voiceListening: 'ऐकत आहे...',
    locationLabel: '2. अचूक ठिकाण (GPS किंवा नकाशावर टॅप करा)',
    useGps: 'माझा GPS वापरा',
    addressPlaceholder: 'रस्त्याचे नाव / खूण / जवळचे मेट्रो स्टेशन',
    analyzeBtn: 'Gemini द्वारे विश्लेषण करा',
    analyzingBtn: 'फोटोचे विश्लेषण सुरू आहे...',
    manualBtn: 'स्वतः भरा',
    saveOfflineBtn: 'ऑफलाइन जतन करा',
    backToCapture: 'फोटो व ठिकाणाकडे परत',
    backToReview: 'तपशील बदलाकडे परत',
    retryAiBtn: 'Gemini विश्लेषण पुन्हा प्रयत्न करा',
    fieldTitle: 'तक्रारीचे शीर्षक',
    fieldCategory: 'प्रकार',
    fieldDepartment: 'सुचवलेला विभाग',
    fieldDescription: 'वर्णन',
    whoAffected: 'कोणावर परिणाम होऊ शकतो? (CivicShield समावेशक सुरक्षा)',
    humanImpactLabel: 'मानवी परिणाम सारांश',
    urgentCheck: 'तातडीचा धोका (उघडे गटार, उघडी तार, कोसळलेला फूटपाथ)',
    checkDuplicatesBtn: 'जवळचे डुप्लिकेट तपासा व पुढे जा',
    checkingDuplicatesBtn: '100 मीटरमधील तक्रारी तपासत आहे...',
    duplicateBanner:
      'ही समस्या आधीच जवळपास नोंदवली गेली असू शकते. विद्यमान तक्रारीला पाठिंबा दिल्यास प्राधान्य वाढते.',
    supportExistingBtn: 'विद्यमान तक्रारीला पाठिंबा द्या (+ फोटो जोडा)',
    inspectBtn: 'पहा',
    recurringTitle: 'पुन्हा उद्भवलेली समस्या सूचना',
    recurringDesc:
      'याच प्रकारची समस्या यापूर्वी जवळपास सोडवली गेली होती:',
    submitSeparateBtn: 'ही वेगळी समस्या आहे — नवीन तक्रार नोंदवा',
    submittingBtn: 'तक्रार नोंदवली जात आहे...',
    awaySuffix: 'मी दूर',
    supportsSuffix: 'पाठिंबा',
  },
  myReports: {
    title: 'माझ्या तक्रारी व घडामोडी',
    subtitle: 'तुम्ही नोंदवलेल्या, पाठिंबा दिलेल्या व फॉलो केलेल्या तक्रारी आणि ऑफलाइन मसुदे.',
    reported: 'नोंदवलेल्या',
    supported: 'पाठिंबा दिलेल्या',
    following: 'फॉलो केलेल्या',
    drafts: 'ऑफलाइन मसुदे',
    signInPrompt:
      'तुमच्या नोंदवलेल्या किंवा पाठिंबा दिलेल्या तक्रारी पाहण्यासाठी साइन इन करा.',
    emptyList: 'या यादीत अद्याप तक्रारी नाहीत.',
    noDrafts: 'या डिव्हाइसवर कोणतेही ऑफलाइन मसुदे नाहीत.',
    draftBadge: 'ऑफलाइन जतन — अद्याप सबमिट नाही',
    resumeDraft: 'तपासा व सबमिट करा',
  },
  profile: {
    title: 'प्रोफाइल आणि प्राधान्ये',
    subtitle: 'भाषा, दिवस/रात्र मोड, सुगमता आणि खाते व्यवस्थापित करा.',
    signedInAs: 'साइन इन खाते',
    guestLabel: 'साइन इन नाही',
    citizenRole: 'पडताळलेला नागरिक',
    officerRole: 'महापालिका अधिकारी',
    languageTitle: 'अ‍ॅप व तक्रार भाषा',
    appearanceTitle: 'डिस्प्ले मोड',
    dayLabel: 'दिवस (उजेड)',
    nightLabel: 'रात्र (गडद)',
    accessibilityTitle: 'सुगमता (Accessibility)',
    largeTextLabel: 'मोठा मजकूर मोड',
    largeTextDesc: 'ज्येष्ठ नागरिकांसाठी मोठे अक्षर आणि स्पष्ट बटणे.',
    municipalTitle: 'महापालिका अधिकारी डॅशबोर्ड',
    openMunicipalBtn: 'महापालिका डॅशबोर्ड उघडा',
    installTitle: 'मोबाईल अ‍ॅप इन्स्टॉल करा (PWA)',
    installBtn: 'CivicLens अ‍ॅप इन्स्टॉल करा',
    installAndroid: 'Android Chrome: मेन्यू (⋮) → Install app.',
    installIos: 'iPhone Safari: Share → Add to Home Screen.',
    emergencyTitle: 'आणीबाणी सूचना',
    emergencyDesc:
      'CivicLens ही आणीबाणी सेवा नाही. तात्काळ धोक्यासाठी 112 वर कॉल करा.',
    call112: '112 हेल्पलाइनवर कॉल करा',
    privacyTitle: 'गोपनीयता आणि डेटा',
    privacyDesc:
      'फोटोमधून EXIF माहिती काढली जाते आणि तक्रारदाराचा ईमेल सार्वजनिक केला जात नाही.',
    signOut: 'साइन आउट',
    signInBtn: 'साइन इन करा',
  },
  card: {
    support: 'पाठिंबा',
    supported: 'पाठिंबा दिला',
    merged: 'एकत्रित',
    details: 'तपशील',
  },
  detail: {
    recordLabel: 'तक्रार नोंद',
    share: 'शेअर',
    print: 'प्रिंट',
    copyComplaint: 'सारांश कॉपी करा',
    copiedNotice: 'तक्रार सारांश क्लिपबोर्डवर कॉपी झाला.',
    follow: 'फॉलो करा',
    following: 'फॉलो केले',
    addPhoto: 'अतिरिक्त फोटो जोडा',
    evidenceTitle: 'पुरावा छायाचित्रे',
    descriptionTitle: 'समस्येचे वर्णन',
    suggestedAction: 'सुचवलेली कार्यवाही',
    humanImpactTitle: 'मानवी परिणाम व समावेशक सुरक्षा',
    priorityTitle: 'CivicPulse प्राधान्य तपशील',
    advisoryNote:
      'हा सल्लागार प्राधान्य स्कोर आहे — ही अधिकृत सुरक्षा तपासणी किंवा आणीबाणी सेवा नाही.',
    locationTitle: 'ठिकाण',
    timelineTitle: 'स्थिती कालक्रम',
    relatedHintTitle: 'CivicConnect तपासणी टीप',
    beforeLabel: 'पूर्वी (मूळ तक्रार)',
    afterLabel: 'नंतर (दुरुस्ती पुरावा)',
    repairTitle: 'दुरुस्ती पडताळणी (पूर्वी आणि नंतर)',
    confirmResolved: 'दुरुस्ती मान्य करा',
    disputeBtn: 'आक्षेप नोंदवा',
    disputePrompt: 'ही समस्या अद्याप का सुटलेली नाही?',
    submitDispute: 'आक्षेप नोंदवा',
    cancel: 'रद्द करा',
  },
  auth: {
    title: 'CivicLens AI मध्ये साइन इन करा',
    subtitle: 'तक्रारी नोंदवा, पाठिंबा द्या आणि दुरुस्ती तपासा.',
    googleBtn: 'Google सह सुरू ठेवा',
    googleRedirectBtn: 'पॉपअप उघडत नाही का? पेज रीडायरेक्टने Google साइन इन करा',
    orDivider: 'किंवा',
    namePlaceholder: 'पूर्ण नाव',
    emailPlaceholder: 'ईमेल पत्ता',
    passwordPlaceholder: 'पासवर्ड',
    signInEmail: 'ईमेलने साइन इन करा',
    createAccount: 'नवीन खाते तयार करा',
    needAccount: 'खाते नाही का? साइन अप करा',
    haveAccount: 'आधीच खाते आहे का? साइन इन करा',
    forgotPassword: 'पासवर्ड विसरलात?',
  },
  categories: {
    roads_potholes: 'रस्ते आणि खड्डे',
    footpaths_walkways: 'फूटपाथ आणि पादचारी मार्ग',
    streetlights_lighting: 'स्ट्रीटलाइट आणि प्रकाश',
    garbage_sanitation: 'कचरा आणि स्वच्छता',
    water_leakage: 'पाणी गळती',
    drainage_flooding: 'गटार आणि पाणी साचणे',
    public_transport: 'सार्वजनिक वाहतूक व मेट्रो',
    accessibility_barriers: 'सुगमता अडथळे',
    safety_hazards: 'सार्वजनिक सुरक्षा धोके',
    other: 'इतर पायाभूत सुविधा',
  },
  statuses: {
    reported: 'नोंदवली',
    under_review: 'तपासणीखाली',
    assigned: 'विभागाला दिली',
    in_progress: 'काम सुरू आहे',
    repair_submitted: 'दुरुस्ती फोटो अपलोड',
    resolved: 'सोडवली',
  },
  priorities: {
    low: 'कमी',
    moderate: 'मध्यम',
    high: 'उच्च',
    critical: 'अति तातडीची तपासणी',
  },
  communities: {
    women: 'महिला व रात्रीचे पादचारी',
    senior_citizens: 'ज्येष्ठ नागरिक',
    persons_with_disabilities: 'दिव्यांग व्यक्ती',
    children: 'मुले व शालेय विद्यार्थी',
    commuters: 'दैनिक व मेट्रो प्रवासी',
    general_public: 'सर्वसामान्य नागरिक',
  },
  verdicts: {
    appears_resolved: 'सोडवल्याचे दिसते',
    appears_partially_resolved: 'अंशतः सोडवल्याचे दिसते',
    appears_unresolved: 'न सोडवल्याचे दिसते',
    unable_to_verify: 'पडताळणी करता आली नाही',
  },
};

export const STRINGS: Record<SupportedLanguage, AppStrings> = {
  en: EN,
  hi: HI,
  mr: MR,
};
