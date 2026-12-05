$ErrorActionPreference = 'Continue'

if (-not (Test-Path '.env')) {
  Write-Error '.env file not found. Copy .env.example to .env and fill in your Firebase and Gemini settings first.'
  exit 1
}

# Parse .env without printing secret values
$envMap = @{}
Get-Content '.env' | ForEach-Object {
  $line = $_.Trim()
  if ($line -and -not $line.StartsWith('#') -and $line.Contains('=')) {
    $idx = $line.IndexOf('=')
    $k = $line.Substring(0, $idx).Trim()
    $v = $line.Substring($idx + 1).Trim()
    $envMap[$k] = $v
  }
}

$projectId = $envMap['FIREBASE_PROJECT_ID']
if (-not $projectId) { $projectId = $envMap['GOOGLE_CLOUD_PROJECT'] }
if (-not $projectId) { Write-Error 'FIREBASE_PROJECT_ID is missing from .env'; exit 1 }

$bucket = $envMap['FIREBASE_STORAGE_BUCKET']
$geminiKey = $envMap['GEMINI_API_KEY']
$geminiModel = if ($envMap['GEMINI_MODEL']) { $envMap['GEMINI_MODEL'] } else { 'gemini-3.5-flash' }
$region = 'asia-south1'
$serviceName = 'civiclens-ai'
$repoName = 'civiclens'
$imageTag = "$region-docker.pkg.dev/$projectId/$repoName/$serviceName`:latest"

Write-Host "Using project: $projectId (region: $region)" -ForegroundColor Cyan

gcloud config set project $projectId | Out-Null

# Enable required Google Cloud APIs
Write-Host 'Enabling required Cloud Run, Cloud Build, Artifact Registry, and Secret Manager APIs...'
gcloud services enable run.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com artifactregistry.googleapis.com --project $projectId
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# Ensure Artifact Registry Docker repo exists
Write-Host "Ensuring Artifact Registry repository '$repoName' exists..."
gcloud artifacts repositories describe $repoName --location=$region --project=$projectId *> $null
if ($LASTEXITCODE -ne 0) {
  gcloud artifacts repositories create $repoName --repository-format=docker --location=$region --project=$projectId --description="CivicLens AI container images"
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

# Store Gemini API key in Secret Manager (create or add new version without trailing newline)
if ($geminiKey) {
  Write-Host 'Syncing GEMINI_API_KEY to Google Secret Manager...'
  $tmpSecret = [System.IO.Path]::GetTempFileName()
  try {
    [System.IO.File]::WriteAllText($tmpSecret, $geminiKey.Trim(), (New-Object System.Text.UTF8Encoding($false)))
    gcloud secrets describe gemini-api-key --project $projectId *> $null
    if ($LASTEXITCODE -ne 0) {
      gcloud secrets create gemini-api-key --data-file="$tmpSecret" --project $projectId
    } else {
      gcloud secrets versions add gemini-api-key --data-file="$tmpSecret" --project $projectId
    }
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  } finally {
    Remove-Item -Path $tmpSecret -Force -ErrorAction SilentlyContinue
  }

  $projectNumber = gcloud projects describe $projectId --format="value(projectNumber)"
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  gcloud secrets add-iam-policy-binding gemini-api-key `
    --project $projectId `
    --member="serviceAccount:${projectNumber}-compute@developer.gserviceaccount.com" `
    --role="roles/secretmanager.secretAccessor" | Out-Null
}

# Build container image via Cloud Build with public VITE_FIREBASE_* build args
Write-Host 'Building container image with Cloud Build...'
$subs = @(
  "_IMAGE=$imageTag",
  "_VITE_FIREBASE_API_KEY=$($envMap['VITE_FIREBASE_API_KEY'])",
  "_VITE_FIREBASE_AUTH_DOMAIN=$($envMap['VITE_FIREBASE_AUTH_DOMAIN'])",
  "_VITE_FIREBASE_PROJECT_ID=$($envMap['VITE_FIREBASE_PROJECT_ID'])",
  "_VITE_FIREBASE_STORAGE_BUCKET=$($envMap['VITE_FIREBASE_STORAGE_BUCKET'])",
  "_VITE_FIREBASE_MESSAGING_SENDER_ID=$($envMap['VITE_FIREBASE_MESSAGING_SENDER_ID'])",
  "_VITE_FIREBASE_APP_ID=$($envMap['VITE_FIREBASE_APP_ID'])"
) -join ','

gcloud builds submit --project $projectId --config cloudbuild.yaml --substitutions="$subs"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# Deploy economically to Cloud Run
Write-Host 'Deploying to Google Cloud Run...'
$officerEmails = $envMap['MUNICIPAL_OFFICER_EMAILS']
$envVars = "NODE_ENV=production,GOOGLE_CLOUD_PROJECT=$projectId,FIREBASE_PROJECT_ID=$projectId,FIREBASE_STORAGE_BUCKET=$bucket,GEMINI_MODEL=$geminiModel"
if ($officerEmails) {
  $envVars = "$envVars,MUNICIPAL_OFFICER_EMAILS=$officerEmails"
}

gcloud run deploy $serviceName `
  --project $projectId `
  --image $imageTag `
  --region $region `
  --platform managed `
  --allow-unauthenticated `
  --min-instances 0 `
  --max-instances 1 `
  --cpu 1 `
  --memory 512Mi `
  --port 8080 `
  --set-env-vars "$envVars" `
  --set-secrets "GEMINI_API_KEY=gemini-api-key:latest"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$url = gcloud run services describe $serviceName --project $projectId --region $region --format="value(status.url)"
Write-Host ""
Write-Host "Deployed CivicLens AI successfully!" -ForegroundColor Green
Write-Host "Mobile HTTPS URL: $url" -ForegroundColor Green
Write-Host ""
Write-Host "IMPORTANT: Add this domain to Firebase Console -> Authentication -> Settings -> Authorized domains:" -ForegroundColor Yellow
Write-Host "  $($url -replace '^https://','')" -ForegroundColor Yellow
