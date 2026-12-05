import React, { useEffect, useState } from 'react';
import {
  AFFECTED_COMMUNITY_LABELS,
  CATEGORY_OPTIONS,
  LANGUAGE_LABELS,
  PUNE_DEFAULT_COORDS,
} from '@shared/constants';
import type {
  AIAnalysisResult,
  AffectedCommunity,
  DuplicateMatchCandidate,
  IssueCategory,
  PublicCivicIssue,
  SupportedLanguage,
} from '@shared/types';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  History,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Navigation,
  Save,
  ThumbsUp,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { compressAndStripImage } from '../lib/imageUtils';
import {
  deleteOfflineDraft,
  saveOfflineDraft,
  type OfflineIssueDraft,
} from '../lib/offlineDrafts';
import { PriorityBadge } from '../components/Badges';
import { LeafletMap } from '../components/LeafletMap';

interface ReportPageProps {
  initialLocation: { lat: number; lng: number } | null;
  pendingDraft?: OfflineIssueDraft | null;
  onDraftConsumed?: () => void;
  onCreatedOrSupported: (issue: PublicCivicIssue) => void;
  onOpenIssue: (issueId: string) => void;
}

const COMMUNITY_OPTIONS: AffectedCommunity[] = [
  'senior_citizens',
  'persons_with_disabilities',
  'women',
  'children',
  'commuters',
  'general_public',
];

export function ReportPage({
  initialLocation,
  pendingDraft = null,
  onDraftConsumed,
  onCreatedOrSupported,
  onOpenIssue,
}: ReportPageProps) {
  const { user, language, setLanguage, openAuthModal } = useAuth();

  const [step, setStep] = useState<'capture' | 'review' | 'duplicates'>('capture');
  const [reportLang, setReportLang] = useState<SupportedLanguage>(language);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const [coords, setCoords] = useState<{ lat: number; lng: number }>(
    initialLocation || PUNE_DEFAULT_COORDS
  );
  const [gpsStatus, setGpsStatus] = useState<string>(
    initialLocation
      ? 'GPS location detected.'
      : 'Tap "Use My GPS" or tap the map to pin the exact spot.'
  );
  const [addressLabel, setAddressLabel] = useState('');

  // Editable AI-assisted fields
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IssueCategory>('footpaths_walkways');
  const [department, setDepartment] = useState('Footpaths & Pedestrian Safety');
  const [affectedCommunities, setAffectedCommunities] = useState<
    AffectedCommunity[]
  >(['general_public']);
  const [humanImpactSummary, setHumanImpactSummary] = useState('');
  const [urgentHazard, setUrgentHazard] = useState(false);

  // CivicMerge results
  const [duplicates, setDuplicates] = useState<DuplicateMatchCandidate[]>([]);
  const [recurringMatches, setRecurringMatches] = useState<
    Array<{ issue: PublicCivicIssue; distanceMeters: number }>
  >([]);
  const [radiusMeters, setRadiusMeters] = useState(100);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    setReportLang(language);
  }, [language]);

  // Restore offline draft if navigated from My Issues -> Offline Drafts
  useEffect(() => {
    if (!pendingDraft) return;
    const file = new File([pendingDraft.imageBlob], pendingDraft.imageName, {
      type: pendingDraft.imageBlob.type || 'image/jpeg',
    });
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setUploadedImageUrl(null);
    setNote(pendingDraft.note);
    setTitle(pendingDraft.title);
    setDescription(pendingDraft.description);
    setCategory(pendingDraft.category);
    setReportLang(pendingDraft.language);
    setCoords({ lat: pendingDraft.lat, lng: pendingDraft.lng });
    setAddressLabel(pendingDraft.addressLabel);
    setActiveDraftId(pendingDraft.id);
    setStep('capture');
    setNotice('Loaded offline draft. Analyze or submit now that you are ready.');
    onDraftConsumed?.();
  }, [pendingDraft, onDraftConsumed]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.files?.[0];
    e.target.value = '';
    if (!raw) return;
    setError(null);
    setNotice(null);
    try {
      const compressed = await compressAndStripImage(raw);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(compressed);
      setPreviewUrl(URL.createObjectURL(compressed));
      setUploadedImageUrl(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid image file.');
    }
  };

  const requestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS is not supported on this device. Please tap the map.');
      return;
    }
    setGpsStatus('Detecting GPS coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCoords({ lat, lng });
        setGpsStatus(
          `GPS locked (${lat.toFixed(5)}, ${lng.toFixed(5)}, ±${Math.round(
            pos.coords.accuracy
          )}m).`
        );
      },
      () => {
        setGpsStatus(
          'Location permission unavailable. Tap anywhere on the map below to set the location.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveOfflineDraft = async () => {
    if (!selectedFile) {
      setError('Please capture or upload a photo before saving a draft.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await saveOfflineDraft({
        imageBlob: selectedFile,
        imageName: selectedFile.name,
        note,
        title: title || note.slice(0, 70) || 'Offline Civic Draft',
        description: description || note || 'Pending internet connection for AI analysis.',
        category,
        language: reportLang,
        lat: coords.lat,
        lng: coords.lng,
        addressLabel:
          addressLabel.trim() ||
          `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
      });
      setNotice(
        'Saved as an Offline Draft on this device. Open "My Issues → Offline Drafts" when online to submit.'
      );
      setSelectedFile(null);
      setPreviewUrl(null);
      setNote('');
    } catch {
      setError('Could not save offline draft in browser storage.');
    } finally {
      setBusy(false);
    }
  };

  const handleAnalyzeWithGemini = async () => {
    if (!selectedFile) {
      setError('Please capture or choose a photograph first.');
      return;
    }
    if (!isOnline) {
      setError(
        'You appear to be offline. Gemini analysis requires internet connectivity — use "Save Offline Draft" below.'
      );
      return;
    }
    if (!user) {
      openAuthModal();
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const fd = new FormData();
      fd.append('image', selectedFile);
      fd.append('note', note);
      fd.append('language', reportLang);

      const res = await apiFetch<{
        imageUrl: string;
        analysis: AIAnalysisResult | null;
        aiError?: string;
      }>('/api/ai/analyze-issue', {
        method: 'POST',
        body: fd,
      });

      setUploadedImageUrl(res.imageUrl);
      if (res.analysis) {
        setAnalysis(res.analysis);
        setTitle(res.analysis.title);
        setDescription(res.analysis.description);
        setCategory(res.analysis.category);
        setDepartment(res.analysis.recommendedDepartment);
        setAffectedCommunities(res.analysis.affectedCommunities);
        setHumanImpactSummary(res.analysis.humanImpactSummary);
        setUrgentHazard(res.analysis.urgentHazard);
      } else {
        setAnalysis(null);
        setTitle(note.slice(0, 72) || '');
        setDescription(note);
        setHumanImpactSummary(
          'Pedestrians or commuters in this location may be affected.'
        );
        setNotice(
          res.aiError ||
            'Gemini analysis was unavailable. Your photo is uploaded — please enter the complaint details manually.'
        );
      }
      setStep('review');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not analyze image. You can save an offline draft or try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleContinueToManual = () => {
    if (!selectedFile) {
      setError('Please capture or upload a photograph first.');
      return;
    }
    if (!user) {
      openAuthModal();
      return;
    }
    setAnalysis(null);
    setTitle(note.slice(0, 72) || '');
    setDescription(note);
    setHumanImpactSummary(
      'Pedestrians or commuters in this location may be affected.'
    );
    setStep('review');
  };

  const handleCheckDuplicates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4 || description.trim().length < 8) {
      setError('Please enter a clear title and description.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{
        radiusMeters: number;
        candidates: DuplicateMatchCandidate[];
        recurringHistorical: Array<{
          issue: PublicCivicIssue;
          distanceMeters: number;
        }>;
      }>('/api/issues/check-duplicates', {
        method: 'POST',
        body: JSON.stringify({
          lat: coords.lat,
          lng: coords.lng,
          category,
          title,
          imageUrl: uploadedImageUrl || undefined,
        }),
      });

      setRadiusMeters(res.radiusMeters);
      setDuplicates(res.candidates);
      setRecurringMatches(res.recurringHistorical || []);

      if (
        res.candidates.length > 0 ||
        (res.recurringHistorical && res.recurringHistorical.length > 0)
      ) {
        setStep('duplicates');
      } else {
        await submitNewComplaint();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Duplicate check failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  const submitNewComplaint = async () => {
    if (!user) {
      openAuthModal();
      return;
    }
    setBusy(true);
    setError(null);

    try {
      let createdRes: { issue: PublicCivicIssue };
      const payloadCommon = {
        title: title.trim(),
        description: description.trim(),
        language: reportLang,
        category,
        department,
        lat: coords.lat,
        lng: coords.lng,
        addressLabel:
          addressLabel.trim() ||
          `Location (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
        affectedCommunities,
        humanImpactSummary: humanImpactSummary.trim(),
        urgentHazard,
        severityScore: analysis?.severityScore ?? (urgentHazard ? 80 : 55),
        publicSafetyRiskScore:
          analysis?.publicSafetyRiskScore ?? (urgentHazard ? 85 : 50),
        vulnerableImpactScore:
          analysis?.vulnerableImpactScore ??
          (affectedCommunities.some(
            (c) =>
              c === 'senior_citizens' ||
              c === 'persons_with_disabilities' ||
              c === 'women'
          )
            ? 80
            : 40),
        aiAnalysis: analysis || undefined,
      };

      if (uploadedImageUrl) {
        createdRes = await apiFetch<{ issue: PublicCivicIssue }>('/api/issues', {
          method: 'POST',
          body: JSON.stringify({
            ...payloadCommon,
            imageUrl: uploadedImageUrl,
          }),
        });
      } else if (selectedFile) {
        const fd = new FormData();
        fd.append('image', selectedFile);
        Object.entries(payloadCommon).forEach(([k, v]) => {
          if (v !== undefined) {
            fd.append(
              k,
              typeof v === 'object' ? JSON.stringify(v) : String(v)
            );
          }
        });
        createdRes = await apiFetch<{ issue: PublicCivicIssue }>('/api/issues', {
          method: 'POST',
          body: fd,
        });
      } else {
        throw new Error('Complaint photograph is missing.');
      }

      if (activeDraftId) {
        await deleteOfflineDraft(activeDraftId).catch(() => {});
        setActiveDraftId(null);
      }

      // Reset form & notify parent
      setStep('capture');
      setSelectedFile(null);
      setPreviewUrl(null);
      setUploadedImageUrl(null);
      setNote('');
      setTitle('');
      setDescription('');
      setAddressLabel('');
      onCreatedOrSupported(createdRes.issue);
      onOpenIssue(createdRes.issue.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to submit complaint.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSupportExisting = async (candidate: DuplicateMatchCandidate) => {
    if (!user) {
      openAuthModal();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const supportRes = await apiFetch<{ issue: PublicCivicIssue }>(
        `/api/issues/${candidate.issue.id}/support`,
        {
          method: 'POST',
          body: JSON.stringify({
            action: 'support',
            preventedDuplicate: true,
          }),
        }
      );

      let latestIssue = supportRes.issue;

      // Also attach citizen's photo as additional angle evidence if available
      if (uploadedImageUrl) {
        const evRes = await apiFetch<{ issue: PublicCivicIssue }>(
          `/api/issues/${candidate.issue.id}/evidence`,
          {
            method: 'POST',
            body: JSON.stringify({
              imageUrl: uploadedImageUrl,
              caption:
                note.trim() ||
                'Additional angle contributed via CivicMerge duplicate check',
            }),
          }
        );
        latestIssue = evRes.issue;
      }

      if (activeDraftId) {
        await deleteOfflineDraft(activeDraftId).catch(() => {});
        setActiveDraftId(null);
      }

      setStep('capture');
      setSelectedFile(null);
      setPreviewUrl(null);
      setUploadedImageUrl(null);
      setNote('');
      onCreatedOrSupported(latestIssue);
      onOpenIssue(latestIssue.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to support existing complaint.'
      );
    } finally {
      setBusy(false);
    }
  };

  const toggleCommunity = (c: AffectedCommunity) => {
    setAffectedCommunities((prev) => {
      if (prev.includes(c)) {
        return prev.length > 1 ? prev.filter((x) => x !== c) : prev;
      }
      return [...prev, c];
    });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Report a Civic Issue
            </h1>
            <p className="text-xs text-slate-500">
              {step === 'capture' &&
                'Step 1 of 3: Capture photo and set exact location'}
              {step === 'review' &&
                'Step 2 of 3: Review and edit structured report details'}
              {step === 'duplicates' &&
                'Step 3 of 3: CivicMerge — check nearby complaints before creating a new one'}
            </p>
          </div>

          {!isOnline && (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
              <WifiOff className="h-3.5 w-3.5" />
              Offline Mode
            </span>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
            {error}
          </div>
        )}

        {notice && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
            {notice}
          </div>
        )}

        {/* STEP 1: CAPTURE & LOCATION */}
        {step === 'capture' && (
          <div className="mt-4 space-y-5">
            {/* Photo Capture / Upload */}
            <div className="space-y-2.5">
              <label className="block text-sm font-medium text-slate-800">
                1. Infrastructure Photograph
              </label>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-civic-500 bg-civic-50 px-4 py-3 text-sm font-medium text-civic-800 hover:bg-civic-100">
                  <Camera className="h-5 w-5 text-civic-600" />
                  <span>Take Photo (Camera)</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>

                <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-800 hover:bg-slate-50">
                  <ImageIcon className="h-5 w-5 text-slate-600" />
                  <span>Choose from Gallery</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>
              </div>

              {previewUrl && (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <img
                    src={previewUrl}
                    alt="Selected issue preview"
                    className="max-h-64 w-full object-contain"
                  />
                </div>
              )}
            </div>

            {/* Language & Optional Note */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="report-language"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Report Language
                </label>
                <select
                  id="report-language"
                  value={reportLang}
                  onChange={(e) => {
                    const l = e.target.value as SupportedLanguage;
                    setReportLang(l);
                    setLanguage(l);
                  }}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                >
                  {(['en', 'hi', 'mr'] as SupportedLanguage[]).map((l) => (
                    <option key={l} value={l}>
                      {LANGUAGE_LABELS[l]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="report-note"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Short Note (Optional)
                </label>
                <input
                  id="report-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Broken slab outside metro lift gate 2"
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-civic-500 focus:outline-none"
                />
              </div>
            </div>

            {/* GPS + Map Pin Selection */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-medium text-slate-800">
                  2. Exact Location (GPS or Map Pin)
                </label>
                <button
                  type="button"
                  onClick={requestGps}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Navigation className="h-3.5 w-3.5 text-civic-600" />
                  Use My GPS
                </button>
              </div>

              <p className="text-xs text-slate-600">{gpsStatus}</p>

              <LeafletMap
                center={coords}
                selectablePin={coords}
                onPinChange={(lat, lng) => {
                  setCoords({ lat, lng });
                  setGpsStatus(
                    `Pin placed at ${lat.toFixed(5)}, ${lng.toFixed(5)}.`
                  );
                }}
                zoom={15}
                heightClass="h-52"
              />

              <input
                type="text"
                value={addressLabel}
                onChange={(e) => setAddressLabel(e.target.value)}
                placeholder="Street name / Landmark / Metro station nearby (e.g., FC Road near Gate 2)"
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-civic-500 focus:outline-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
              <button
                type="button"
                disabled={busy || !selectedFile}
                onClick={handleAnalyzeWithGemini}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-civic-500 px-5 py-3 text-sm font-semibold text-white hover:bg-civic-600 disabled:opacity-50"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing photograph...</span>
                  </>
                ) : (
                  <span>Analyze &amp; Draft Report</span>
                )}
              </button>

              <button
                type="button"
                disabled={busy || !selectedFile}
                onClick={handleContinueToManual}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Enter Manually
              </button>

              <button
                type="button"
                disabled={busy || !selectedFile}
                onClick={handleSaveOfflineDraft}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>Save Offline</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: REVIEW & EDIT */}
        {step === 'review' && (
          <form onSubmit={handleCheckDuplicates} className="mt-4 space-y-4">
            <button
              type="button"
              onClick={() => setStep('capture')}
              className="inline-flex items-center gap-1 text-xs font-medium text-civic-600 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to photo &amp; location
            </button>

            {analysis && (
              <div
                className={`rounded-lg border p-3 text-xs ${
                  analysis.source === 'gemini'
                    ? 'border-civic-200 bg-civic-50 text-civic-900'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                <div className="font-semibold">
                  {analysis.source === 'gemini'
                    ? `Structured assessment prepared (${analysis.evidenceQuality} evidence quality)`
                    : 'Manual Review Required'}
                </div>
                <p className="mt-0.5">{analysis.explanation}</p>
                {analysis.uncertaintyNote && (
                  <p className="mt-1 opacity-85">
                    <strong>Note:</strong> {analysis.uncertaintyNote}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Complaint Title
              </label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-civic-500 focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const val = e.target.value as IssueCategory;
                    setCategory(val);
                    const found = CATEGORY_OPTIONS.find((c) => c.value === val);
                    if (found) setDepartment(found.department);
                  }}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Recommended Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Description
              </label>
              <textarea
                required
                minLength={8}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-civic-500 focus:outline-none"
              />
            </div>

            {/* CivicShield Inclusive Impact */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-semibold text-slate-800">
                Who could be affected? (CivicShield Inclusive Safety)
              </div>
              <div className="flex flex-wrap gap-2">
                {COMMUNITY_OPTIONS.map((c) => {
                  const selected = affectedCommunities.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleCommunity(c)}
                      className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        selected
                          ? 'border-civic-500 bg-civic-500 text-white'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {AFFECTED_COMMUNITY_LABELS[c]}
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Human Impact Summary
                </label>
                <input
                  type="text"
                  value={humanImpactSummary}
                  onChange={(e) => setHumanImpactSummary(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={urgentHazard}
                  onChange={(e) => setUrgentHazard(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-red-600"
                />
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <span>
                  Urgent physical hazard (e.g., open drain, live wire, collapsed walkway)
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-civic-500 px-5 py-3 text-sm font-semibold text-white hover:bg-civic-600 disabled:opacity-50"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Checking nearby complaints within 100m...</span>
                </>
              ) : (
                <span>Check Nearby Duplicates &amp; Continue</span>
              )}
            </button>
          </form>
        )}

        {/* STEP 3: CIVICMERGE DUPLICATE DETECTION */}
        {step === 'duplicates' && (
          <div className="mt-4 space-y-4">
            <button
              type="button"
              onClick={() => setStep('review')}
              className="inline-flex items-center gap-1 text-xs font-medium text-civic-600 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to edit details
            </button>

            {duplicates.length > 0 && (
              <div className="space-y-3">
                <div className="rounded-lg border border-civic-200 bg-civic-50 p-3 text-sm text-civic-900">
                  <strong>Possible existing complaints within {radiusMeters}m:</strong>{' '}
                  Supporting an existing issue increases its priority without creating duplicate municipal paperwork.
                </div>

                {duplicates.map((cand) => (
                  <div
                    key={cand.issue.id}
                    className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5"
                  >
                    <div className="flex gap-3">
                      <img
                        src={cand.issue.primaryImageUrl}
                        alt={cand.issue.title}
                        className="h-20 w-20 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <PriorityBadge
                            level={cand.issue.priority.level}
                            score={cand.issue.priority.score}
                          />
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {cand.distanceMeters} m away
                          </span>
                          <span className="text-xs text-slate-600">
                            {cand.issue.supportCount} supports
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {cand.issue.title}
                        </h3>
                        <p className="flex items-center gap-1 text-xs text-slate-600">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {cand.issue.location.addressLabel}
                        </p>
                        <p className="text-xs text-civic-700">
                          {cand.matchReason}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSupportExisting(cand)}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-civic-500 px-4 py-2 text-xs font-semibold text-white hover:bg-civic-600 disabled:opacity-50"
                      >
                        <ThumbsUp className="h-4 w-4" />
                        <span>
                          Support Existing (+ Attach Photo)
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenIssue(cand.issue.id)}
                        className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {recurringMatches.length > 0 && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <History className="h-4 w-4 text-civic-600" />
                  <span>Recurring Infrastructure Spot Notice</span>
                </div>
                <p className="text-xs text-slate-600">
                  A similar issue was previously marked resolved within {radiusMeters}m. Submitting this helps track recurring failures:
                </p>
                {recurringMatches.map((r) => (
                  <div
                    key={r.issue.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-800">
                      {r.issue.title} ({r.distanceMeters}m)
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenIssue(r.issue.id)}
                      className="text-civic-600 hover:underline"
                    >
                      View
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-slate-200 pt-3">
              <button
                type="button"
                disabled={busy}
                onClick={submitNewComplaint}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4 text-civic-600" />
                <span>
                  {busy
                    ? 'Submitting separate complaint...'
                    : 'No, This Is a Separate Issue — Submit Complaint'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
