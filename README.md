# CivicLens AI — Beyond Reporting. Towards Resolution.

**CivicLens AI** is a mobile-first, installable Progressive Web App (PWA) for civic infrastructure reporting, community participation, inclusive safety analysis, and repair verification—built for the **Build with Gemini: Pune Metro Edition Hackathon**.

---

## Problem Statement

Municipal complaint portals suffer from three systemic gaps:
1. **Fragmented duplicates:** Multiple citizens photograph the same pothole or broken streetlight, creating duplicate tickets that dilute urgency.
2. **Blind prioritization:** Minor cosmetic complaints often bury dangerous hazards affecting senior citizens, women pedestrians, and persons with disabilities.
3. **Unverified closures:** Complaints are marked "Resolved" without visual evidence or citizen confirmation.

## Solution

CivicLens AI answers six core civic questions inside one streamlined workflow:
1. **What is the problem?** — **CivicSnap** uses Google Gemini (`@google/genai`) multimodal analysis to inspect a photo and structure category, severity, department, and evidence quality in English, Hindi, or Marathi.
2. **Has someone already reported it?** — **CivicMerge** searches active issues within a configurable 100 m radius using geographic proximity, category matching, and Gemini image comparison so citizens can support and add photo angles instead of duplicating.
3. **Who could be affected?** — **CivicShield** integrates inclusive safety for women pedestrians, senior citizens, and persons with disabilities directly into analysis, filtering, and scoring.
4. **How urgently should it be addressed?** — **CivicPulse** computes an explainable 0–100 priority score using configurable weights with diminishing returns on votes.
5. **Where is it?** — **CivicRadar** provides an interactive Leaflet + OpenStreetMap map and searchable list with safety and accessibility filters.
6. **Has it actually been resolved?** — **CivicVerify** compares before-and-after repair photographs with Gemini, displays honest uncertainty notes, and lets citizens confirm or dispute repairs.

---

## Implemented vs. Planned Features

### Implemented in This Repository
- **Mobile-first Installable PWA:** Manifest, service worker (`public/sw.js`), app icons, camera/gallery capture, GPS with interactive map pin fallback, and IndexedDB offline complaint drafts (`client/lib/offlineDrafts.ts`).
- **Four-Tab Citizen Interface:** `Home`, `Explore`, `Report`, `My Issues`, plus a compact top-right profile menu (account, English/Hindi/Marathi language preference, sign out).
- **CivicSnap:** Gemini multimodal analysis (`@google/genai`), editable review form, English/Hindi/Marathi descriptions, and manual entry fallback if Gemini fails.
- **CivicMerge:** 100 m configurable radius search, Gemini visual comparison across top candidates, atomic Firestore one-user-one-vote support, duplicate-prevented tracking, and supplemental angle photo attachment.
- **CivicPulse:** Deterministic 0–100 priority scoring (Severity 25%, Community Support 20%, Public Safety Risk 20%, Vulnerable Impact 20%, Time Unresolved 10%, Evidence Confidence 5%), diminishing vote returns, urgent hazard floor, and officer override with reason.
- **CivicShield:** Inclusive risk assessment and Safety & Accessibility filters embedded in reporting and exploration.
- **CivicRadar:** Interactive Leaflet + OpenStreetMap map with priority markers, popups, search, filters, sorting, printable view, and sharing.
- **CivicVerify & Municipal Dashboard:** Protected officer dashboard (`Overview`, `Complaints`, `Map`, `Resolutions`), lifecycle status transitions with timestamped history, after-repair upload with Gemini before/after comparison, and citizen confirm/dispute flagging.
- **Security & Cloud Persistence:** Firebase Authentication (Google Sign-In + Email/Password + password reset), Cloud Firestore, Firebase Cloud Storage, Firebase Admin SDK via Application Default Credentials (ADC), server-side Gemini key isolation, magic-byte image validation, JPEG EXIF metadata stripping, HTML sanitization, and rate limiting.

### Planned / Future Enhancements
- Push notifications (Web Push / FCM) when a followed issue changes status.
- Automated municipal SLA escalation alerts and ward-level CSV/GeoJSON exports.
- Native reverse-geocoding integration with municipal ward GIS polygons.

---

## Technical Architecture

```mermaid
flowchart TB
    subgraph Client["Citizen & Officer PWA (React + Vite + Tailwind + Leaflet)"]
        UI["4-Tab Citizen App & Municipal Dashboard"]
        IDB["IndexedDB Offline Drafts"]
        SW["Service Worker (App Shell Cache)"]
        FBClient["Firebase Web Auth SDK"]
    end

    subgraph Server["Single Full-Stack Backend (Node.js + Express + TypeScript)"]
        API["REST API + Static SPA Serving (/api/*)"]
        AuthMW["Firebase ID Token & Officer Claim Middleware"]
        Pulse["CivicPulse Priority Engine (shared/priority.ts)"]
        GeminiSvc["Gemini Service (@google/genai)"]
        Sanitize["Image Magic-Byte & EXIF Stripper"]
    end

    subgraph Cloud["Google Cloud & Firebase Services"]
        GeminiAPI["Google Gemini Flash API (gemini-3.5-flash)"]
        Firestore["Cloud Firestore"]
        Storage["Firebase Cloud Storage"]
    end

    UI --> API
    UI --> IDB
    UI --> SW
    UI --> FBClient
    API --> AuthMW
    API --> Pulse
    API --> Sanitize
    API --> GeminiSvc
    GeminiSvc --> GeminiAPI
    API --> Firestore
    API --> Storage
```

---

## Prerequisites

- **Node.js** 20+ (tested on Node 24) and **npm** 10+
- **Firebase Project** with Authentication (Google + Email/Password), Cloud Firestore, and Cloud Storage enabled
- **Google Application Default Credentials (ADC)** (`gcloud auth application-default login` locally, or Cloud Run's attached service account)
- **Google Gemini API Key**

---

## Local Setup & Execution

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Fill in `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_*`, and `GEMINI_API_KEY` in `.env` (gitignored).

3. **Authenticate Application Default Credentials (once per machine):**
   ```bash
   gcloud auth application-default login
   ```

4. **Run development servers (Express API on `:8080` + Vite PWA on `:5173`):**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`.

5. **Root commands:**
   - `npm run build` — Builds production frontend (`dist/`) and compiles server (`dist-server/`)
   - `npm start` — Starts the production Express server serving `/api/*` and `dist/`
   - `npm run typecheck` — Runs TypeScript checks for client and server
   - `npm run lint` — Runs ESLint across `client`, `server`, `shared`, and `tests`
   - `npm test` — Runs Vitest unit and Supertest API workflow tests
   - `npm run officer:grant -- <email-or-uid>` — Grants `role: 'officer'` Firebase custom claim via ADC

---

## Environment Variables

| Variable | Required | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `8080` | HTTP listen port (bound to `0.0.0.0`) |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `APP_ORIGIN` | Prod | `http://localhost:5173` | Allowed CORS origin in production |
| `GEMINI_API_KEY` | Yes | — | Server-only Google Gemini API key |
| `GEMINI_MODEL` | No | `gemini-3.5-flash` | Gemini model ID |
| `DUPLICATE_RADIUS_METERS` | No | `100` | CivicMerge search radius in meters |
| `FIREBASE_PROJECT_ID` | Yes | — | Firebase Admin project ID |
| `FIREBASE_STORAGE_BUCKET` | Yes | `<project>.firebasestorage.app` | Firebase Cloud Storage bucket name |
| `MUNICIPAL_OFFICER_EMAILS` | Optional | — | Comma-separated verified emails granted officer role |
| `VITE_FIREBASE_*` | Yes | — | Public Firebase Web SDK config baked into Vite build |

---

## Municipal Officer Authorization & Firebase Rules

Officer privileges cannot be self-assigned by clients. An authenticated user receives the `officer` role only if:
1. Their Firebase ID token carries custom claim `role: "officer"` (granted via `npm run officer:grant -- officer@yourdomain.com`), **or**
2. Their email is verified (`email_verified === true`) and listed in `MUNICIPAL_OFFICER_EMAILS`.

Deploy security rules and indexes:
```bash
firebase login --reauth
firebase deploy --only firestore:rules,firestore:indexes,storage --project civiclens-ai-f028f
```

---

## Installing CivicLens as a Mobile PWA

- **Android (Chrome):** Open the deployed HTTPS URL → tap **⋮** → **Install app** (or **Add to Home screen**).
- **iOS (Safari):** Open the deployed HTTPS URL in Safari → tap **Share** → **Add to Home Screen** → **Add**.

---

## Google Cloud Run Deployment

CivicLens AI uses a single multi-stage `Dockerfile` that builds the Vite frontend and Express backend, runs as non-root `node`, and listens on `0.0.0.0:$PORT`.

### 1. Store Gemini API Key in Secret Manager
```bash
export PROJECT_ID="civiclense-ai-f028f"
export REGION="asia-south1"

gcloud config set project $PROJECT_ID

printf "%s" "YOUR_GEMINI_API_KEY" | gcloud secrets create gemini-api-key --data-file=-

PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
gcloud secrets add-iam-policy-binding gemini-api-key \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### 2. Build and Deploy to Cloud Run
Pass the public `VITE_FIREBASE_*` build args when building the container image so Vite embeds the Firebase Web SDK configuration:
```bash
gcloud builds submit \
  --tag gcr.io/$PROJECT_ID/civiclens-ai \
  --build-arg VITE_FIREBASE_API_KEY="YOUR_VITE_API_KEY" \
  --build-arg VITE_FIREBASE_AUTH_DOMAIN="${PROJECT_ID}.firebaseapp.com" \
  --build-arg VITE_FIREBASE_PROJECT_ID="$PROJECT_ID" \
  --build-arg VITE_FIREBASE_STORAGE_BUCKET="${PROJECT_ID}.firebasestorage.app" \
  --build-arg VITE_FIREBASE_MESSAGING_SENDER_ID="YOUR_SENDER_ID" \
  --build-arg VITE_FIREBASE_APP_ID="YOUR_APP_ID"

gcloud run deploy civiclens-ai \
  --image gcr.io/$PROJECT_ID/civiclens-ai \
  --region $REGION \
  --platform managed \
  --allow-unauthenticated \
  --min-instances 0 \
  --max-instances 1 \
  --cpu 1 \
  --memory 512Mi \
  --port 8080 \
  --set-env-vars "NODE_ENV=production,GOOGLE_CLOUD_PROJECT=$PROJECT_ID,FIREBASE_PROJECT_ID=$PROJECT_ID,FIREBASE_STORAGE_BUCKET=${PROJECT_ID}.firebasestorage.app,GEMINI_MODEL=gemini-3.5-flash" \
  --set-secrets "GEMINI_API_KEY=gemini-api-key:latest"
```

### 3. Verify Deployment & Authorized Domains
```bash
curl https://<your-cloud-run-service-url>/api/health
```
Add `<your-cloud-run-service-url>` in Firebase Console → Authentication → Settings → **Authorized domains**, and set `APP_ORIGIN` on Cloud Run to match your HTTPS URL.

---

## Security & Limitations

- **Server-side Secrets:** `GEMINI_API_KEY` and Firebase Admin credentials stay exclusively on the server; `.env` is excluded via `.gitignore`, `.dockerignore`, and `.gcloudignore`.
- **Untrusted Inputs:** Uploaded images undergo magic-byte validation (`JPEG`, `PNG`, `WebP`), client-side canvas re-encoding, and server-side JPEG EXIF stripping.
- **Privacy:** Public issue responses mask reporter UIDs/emails and strip camera EXIF coordinates.
- **Disclaimers:** CivicPulse scores and CivicVerify visual assessments are **advisory tools**—they do not certify structural engineering safety, guarantee safe areas, or replace emergency services (`112`).

---

## Hackathon Submission Summary (< 250 Words)

**CivicLens AI — Beyond Reporting. Towards Resolution.**

Indian cities receive thousands of civic complaints daily, yet broken footpaths, dark streets, and open drains persist because duplicate reports bury critical hazards and repairs are closed without verification. **CivicLens AI** is a mobile-first Progressive Web App that transforms civic reporting from isolated ticket filing into collaborative, inclusive resolution.

With **CivicSnap**, a citizen takes one photo in English, Hindi, or Marathi; Google Gemini (`@google/genai`) structures the issue, estimates severity, and flags **CivicShield** impacts on women pedestrians, senior citizens, and persons with disabilities. Before creating a duplicate ticket, **CivicMerge** checks a 100 m radius using geospatial proximity and Gemini visual comparison, allowing citizens to support existing complaints with one tap and attach extra photo angles. **CivicPulse** computes an explainable 0–100 priority score where dangerous hazards for vulnerable citizens outrank high-volume minor littering via diminishing vote returns. **CivicRadar** maps issues on Leaflet/OpenStreetMap with inclusive safety filters, while offline drafts save locally in IndexedDB. Finally, in the Municipal Dashboard, officers update lifecycle statuses and upload after-repair photos—**CivicVerify** compares before-and-after evidence with Gemini while citizens confirm or dispute repairs, preventing premature closures.

---

## Two-Minute Live Demo Script

1. **0:00–0:25 | Home & CivicPulse:** Open CivicLens AI on mobile view. Point out the calm, senior-friendly layout, real database statistics, and transparent priority explanations.
2. **0:25–0:55 | Citizen A — CivicSnap + CivicShield:** Sign in via Firebase Auth. Go to **Report**, upload a damaged footpath photo, select English/Hindi/Marathi, confirm GPS/map pin, and run Gemini analysis. Show how CivicShield identifies senior-citizen fall hazards and accessibility risks. Submit the complaint.
3. **0:55–1:25 | Citizen B — CivicMerge:** With a second citizen account, report the same spot from another angle within 100 m. **CivicMerge** detects the existing complaint. Click **Support Existing (+ Attach Photo)** instead of duplicating—observe support count, duplicates prevented, and CivicPulse score recalculate live.
4. **1:25–2:00 | Officer — CivicVerify & Citizen Dispute:** Sign in as an authorized municipal officer, open the **Municipal Dashboard**, upload an after-repair photo, and show Gemini's side-by-side **Before & After** comparison with honest uncertainty notes. Demonstrate **Confirm / Dispute** citizen accountability.

---

## License

MIT License — see [LICENSE](./LICENSE).
#   c i v i c l e n s - a i  
 