# AGENTS.md — CivicLens AI Developer & Agent Guide

This repository contains **CivicLens AI**, a single-deployment full-stack Progressive Web App (React + Vite + Tailwind + Express + TypeScript + `@google/genai` + Firebase Auth/Firestore/Storage).

## Repository Layout

- `shared/` — Isomorphic TypeScript types (`types.ts`), enums/translations (`constants.ts`), geo utilities (`geo.ts`), and deterministic `CivicPulse` scoring (`priority.ts`).
- `server/` — Express backend (`app.ts`, `index.ts`), config (`config.ts`), Firebase Admin ADC initialization (`services/firebaseAdmin.ts`), Firebase ID token auth & officer authorization (`middleware/auth.ts`), Gemini integration (`services/gemini.ts`), Firestore repository (`services/store.ts`), Cloud Storage image handler (`services/storage.ts`), sanitization (`utils/sanitize.ts`), and officer custom-claim CLI (`scripts/setOfficerRole.ts`).
- `client/` — React + TypeScript PWA frontend (`App.tsx`, `main.tsx`), Firebase Auth context (`context/AuthContext.tsx`), IndexedDB offline drafts (`lib/offlineDrafts.ts`), canvas EXIF-stripping compressor (`lib/imageUtils.ts`), components (`LeafletMap.tsx`, `IssueCard.tsx`, `IssueDetailModal.tsx`, `AuthModal.tsx`, `CivicLensLogo.tsx`, `Badges.tsx`), and pages (`HomePage.tsx`, `ExplorePage.tsx`, `ReportPage.tsx`, `MyIssuesPage.tsx`, `MunicipalDashboard.tsx`).
- `public/` — PWA manifest (`manifest.webmanifest`), service worker (`sw.js`), and icons (`icons/`).
- `tests/` — Vitest unit and Supertest end-to-end API workflow tests.

## Critical Invariants

1. **UI Restraint & Navigation:** Keep exactly 4 bottom citizen tabs (`Home`, `Explore`, `Report`, `My Issues`) and 4 municipal dashboard sidebar sections (`Overview`, `Complaints`, `Map`, `Resolutions`). Profile/language/logout stay in the top-right menu.
2. **Server-Side Secrets & Real Services:** Never expose `GEMINI_API_KEY` or Firebase Admin credentials to `client/`, and never commit `.env`. All runtime persistence uses Cloud Firestore, Cloud Storage, Firebase Authentication, and live Gemini API (`gemini-3.5-flash` default).
3. **One User, One Vote & Explicit Merge:** Never auto-merge duplicate complaints without user confirmation; keep voting atomic (`votes/{issueId}_{uid}`).
4. **No Privacy Leaks:** Never return `reporterUid` or user emails in public `/api/issues` responses.
5. **No Fabricated AI Claims:** Always preserve honest uncertainty notes and graceful manual entry when Gemini is unavailable or errors.

## Verification Commands

- `npm run typecheck` — Typecheck client and server
- `npm run lint` — ESLint check
- `npm test` — Vitest + Supertest suite
- `npm run build` — Production Vite + TypeScript build
