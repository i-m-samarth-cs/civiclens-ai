# Security Policy — CivicLens AI

## Architecture & Secret Isolation

- **Server-side secrets:** `GEMINI_API_KEY` and Google Cloud credentials reside exclusively on the Express backend (`server/config.ts`) and Google Secret Manager. They are never prefixed with `VITE_` or bundled into the client.
- **No committed credentials:** `.env`, service account JSONs, and local keys are excluded via `.gitignore`, `.dockerignore`, and `.gcloudignore`. `.env.example` contains placeholders only.

## Authentication & Authorization

- All protected endpoints verify Firebase ID tokens via `firebase-admin` (`server/middleware/auth.ts`).
- `officer` privileges cannot be self-assigned by client requests. Officer access is granted only via Firebase custom claims (`role: 'officer'`) set via `server/scripts/setOfficerRole.ts` or verified allowlisted emails (`MUNICIPAL_OFFICER_EMAILS` with `email_verified === true`).
- Firestore and Storage security rules (`firestore.rules`, `storage.rules`) deny direct client mutations to protected collections; all state transitions, atomic votes, and priority calculations execute through validated server endpoints.

## Input Validation & Privacy

- **Image uploads:** Verified via magic-byte inspection (JPEG, PNG, WebP only), size-capped (`8 MB`), re-encoded client-side via `<canvas>`, and stripped of JPEG `APP1` (EXIF/XMP) and `COM` metadata server-side (`server/utils/sanitize.ts`).
- **Prompt injection defense:** User notes are sanitized, length-bounded, and wrapped inside `<untrusted_user_input>` delimiters; Gemini responses are validated strictly against Zod schemas.
- **Public privacy:** Public `/api/issues` responses mask reporter UIDs and never expose user emails.

## Known Limitations

- CivicPulse scores and CivicVerify visual comparisons are advisory tools, not official structural engineering certifications or emergency response services.
- For immediate emergencies in India, citizens should contact `112`.
