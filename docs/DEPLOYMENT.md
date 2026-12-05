# Deployment Guide — Google Cloud Run & Firebase

## Prerequisites

- Firebase project with Authentication (Google & Email/Password), Cloud Firestore, and Cloud Storage enabled.
- Google Cloud CLI (`gcloud`), Firebase CLI (`firebase`), and billing enabled on the GCP project.

## 1. Authenticate CLIs

```powershell
gcloud auth login
gcloud auth application-default login
firebase login --reauth
```

## 2. Deploy Firestore & Storage Security Rules

```powershell
firebase deploy --only firestore:rules,firestore:indexes,storage --project YOUR_PROJECT_ID
```

## 3. Deploy to Cloud Run

Configure `.env` (see `.env.example`), then run:

```powershell
.\deploy-cloudrun.ps1
```

The script enables required APIs, stores `GEMINI_API_KEY` in Google Secret Manager, builds the multi-stage Docker image via `cloudbuild.yaml` with `VITE_FIREBASE_*` build arguments, and deploys to Cloud Run (`asia-south1`, `min-instances 0`, `max-instances 1`, `1 vCPU`, `512Mi`).

## 4. Post-Deployment Setup

1. Add the deployed `.run.app` domain in **Firebase Console → Authentication → Settings → Authorized domains**.
2. Verify `https://<your-service>.run.app/api/health`.
3. Grant Municipal Officer role to an existing signed-in user:
   ```powershell
   npm run officer:grant -- officer@yourdomain.com
   ```
