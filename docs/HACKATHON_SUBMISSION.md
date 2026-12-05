# Hackathon Submission — CivicLens AI

**Title:** CivicLens AI  
**Tagline:** Beyond Reporting. Towards Resolution.

## Description (< 250 Words)

Indian cities receive thousands of civic complaints daily, yet broken footpaths, dark streets, and open drains persist because duplicate reports bury critical hazards and repairs are closed without verification. **CivicLens AI** is a mobile-first Progressive Web App that transforms civic reporting from isolated ticket filing into collaborative, inclusive resolution.

With **CivicSnap**, a citizen takes one photo in English, Hindi, or Marathi; Google Gemini (`@google/genai`) structures the issue, estimates severity, and flags **CivicShield** impacts on women pedestrians, senior citizens, and persons with disabilities. Before creating a duplicate ticket, **CivicMerge** checks a 100 m radius using geospatial proximity and Gemini visual comparison, allowing citizens to support existing complaints with one tap and attach extra photo angles. **CivicPulse** computes an explainable 0–100 priority score where dangerous hazards for vulnerable citizens outrank high-volume minor littering via diminishing vote returns. **CivicRadar** maps issues on Leaflet/OpenStreetMap with inclusive safety filters, while offline drafts save locally in IndexedDB. Finally, in the Municipal Dashboard, officers update lifecycle statuses and upload after-repair photos—**CivicVerify** compares before-and-after evidence with Gemini while citizens confirm or dispute repairs, preventing premature closures.

## Google Technologies Used

- Google Gemini API (`@google/genai` SDK, Flash models)
- Google Cloud Run & Cloud Build
- Google Secret Manager & Artifact Registry
- Firebase Authentication, Cloud Firestore & Firebase Cloud Storage
