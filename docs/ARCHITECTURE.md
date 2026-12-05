# CivicLens AI — System Architecture

## Overview

CivicLens AI uses a unified full-stack single-service architecture designed for economical Google Cloud Run deployment:

- **Frontend (`client/`):** React 18, TypeScript, Vite, Tailwind CSS (Day & Night mode), Leaflet + OpenStreetMap, Firebase Web Auth SDK, IndexedDB (`idb`) offline drafts, and PWA Service Worker (`public/sw.js`).
- **Backend (`server/`):** Express.js + TypeScript REST API serving both `/api/*` and the production `dist/` SPA bundle on `0.0.0.0:$PORT`.
- **Shared (`shared/`):** Isomorphic types, constants, Haversine/geohash utilities (`geo.ts`), and deterministic `CivicPulse` scoring engine (`priority.ts`).

## Data Flow

1. **CivicSnap Reporting:** Client compresses and strips EXIF metadata via canvas → uploads image to `POST /api/ai/analyze-issue` → backend validates magic bytes, strips JPEG EXIF, saves to Firebase Cloud Storage, and invokes Gemini Flash (`@google/genai`) with structured JSON schema and model fallback (`gemini-3.5-flash` → `gemini-3.5-flash-lite` → `gemini-flash-latest`).
2. **CivicMerge Duplicate Detection:** Before submission, `POST /api/issues/check-duplicates` queries nearby active and resolved issues within 100 m via latitude bounding box + Haversine distance and optional Gemini visual comparison.
3. **Idempotent Creation & Atomic Voting:** `POST /api/issues` uses `clientSubmissionId` idempotency to prevent accidental double submissions. `POST /api/issues/:id/support` executes a Firestore transaction on `votes/{issueId}_{uid}` and recalculates `CivicPulse` priority.
4. **CivicVerify:** Municipal officers upload after-repair photos via `POST /api/municipal/issues/:id/verify-repair`; Gemini compares before and after photos side by side with uncertainty notes, and citizens can confirm or dispute via `POST /api/issues/:id/verification-vote`.
