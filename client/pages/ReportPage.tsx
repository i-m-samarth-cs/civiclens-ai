import React, { useEffect, useRef, useState } from 'react';
import {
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
  Mic,
  MicOff,
  Navigation,
  Save,
  ThumbsUp,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { compressAndStripImage } from '../lib/imageUtils';
import { STRINGS } from '../lib/i18n';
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

function createUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ReportPage({
  initialLocation,
  pendingDraft = null,
  onDraftConsumed,
  onCreatedOrSupported,
  onOpenIssue,
}: ReportPageProps) {
  const { user, language, setLanguage, openAuthModal } = useAuth();
  const s = STRINGS[language];
  const r = s.report;

  // Synchronous mutex & idempotency ID so double taps can never submit twice
  const submitLockRef = useRef(false);
  const submissionIdRef = useRef(createUuid());

  const [step, setStep] = useState<'capture' | 'review' | 'duplicates'>('capture');
  const [reportLang, setReportLang] = useState<SupportedLanguage>(language);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [listening, setListening] = useState(false);

  const [coords, setCoords] = useState<{ lat: number; lng: number }>(
    initialLocation || PUNE_DEFAULT_COORDS
  );
  const [gpsStatus, setGpsStatus] = useState<string>(
    initialLocation
      ? `${initialLocation.lat.toFixed(5)}, ${initialLocation.lng.toFixed(5)}`
      : `${PUNE_DEFAULT_COORDS.lat.toFixed(4)}, ${PUNE_DEFAULT_COORDS.lng.toFixed(4)}`
  );
  const [addressLabel, setAddressLabel] = useState('');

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

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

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

  useEffect(() => {
    if (!pendingDraft) return;
    const file = new File([pendingDraft.imageBlob], pendingDraft.imageName, {
      type: pendingDraft.imageBlob.type || 'image/jpeg',
    });
    submissionIdRef.current = createUuid();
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
      submissionIdRef.current = createUuid();
      setSelectedFile(compressed);
      setPreviewUrl(URL.createObjectURL(compressed));
      setUploadedImageUrl(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid image file.');
    }
  };

  const handleVoiceNote = () => {
    if (!speechSupported || listening) return;
    type SpeechRecCtor = new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang =
      reportLang === 'hi' ? 'hi-IN' : reportLang === 'mr' ? 'mr-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setNote((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const requestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS unavailable — tap map.');
      return;
    }
    setGpsStatus('...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCoords({ lat, lng });
        setGpsStatus(
          `${lat.toFixed(5)}, ${lng.toFixed(5)} (±${Math.round(
            pos.coords.accuracy
          )}m)`
        );
      },
      () => {
        setGpsStatus('Tap map to place pin.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveOfflineDraft = async () => {
    if (!selectedFile || submitLockRef.current) return;
    submitLockRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await saveOfflineDraft({
        imageBlob: selectedFile,
        imageName: selectedFile.name,
        note,
        title: title || note.slice(0, 70) || 'Offline Draft',
        description: description || note || 'Saved offline.',
        category,
        language: reportLang,
        lat: coords.lat,
        lng: coords.lng,
        addressLabel:
          addressLabel.trim() ||
          `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
      });
      setNotice(s.myReports.draftBadge);
      setSelectedFile(null);
      setPreviewUrl(null);
      setNote('');
    } catch {
      setError('Could not save offline draft.');
    } finally {
      setBusy(false);
      submitLockRef.current = false;
    }
  };

  const handleAnalyzeWithGemini = async () => {
    if (submitLockRef.current) return;
    if (!selectedFile) {
      setError('Please capture or choose a photograph first.');
      return;
    }
    if (!isOnline) {
      setError(r.offlineBadge);
      return;
    }
    if (!user) {
      openAuthModal();
      return;
    }

    submitLockRef.current = true;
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
        if (res.aiError) setNotice(res.aiError);
      }
      setStep('review');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not analyze image.'
      );
    } finally {
      setBusy(false);
      submitLockRef.current = false;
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

  const submitNewComplaint = async (alreadyLocked = false) => {
    if (!alreadyLocked && submitLockRef.current) return;
    if (!user) {
      openAuthModal();
      return;
    }
    submitLockRef.current = true;
    setBusy(true);
    setError(null);

    try {
      let createdRes: { issue: PublicCivicIssue };
      const payloadCommon = {
        clientSubmissionId: submissionIdRef.current,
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

      submissionIdRef.current = createUuid();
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
      submitLockRef.current = false;
    }
  };

  const handleCheckDuplicates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    if (title.trim().length < 4 || description.trim().length < 8) {
      setError('Please enter a clear title and description.');
      return;
    }

    submitLockRef.current = true;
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
        setBusy(false);
        submitLockRef.current = false;
      } else {
        await submitNewComplaint(true);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Duplicate check failed.'
      );
      setBusy(false);
      submitLockRef.current = false;
    }
  };

  const handleSupportExisting = async (candidate: DuplicateMatchCandidate) => {
    if (submitLockRef.current) return;
    if (!user) {
      openAuthModal();
      return;
    }
    submitLockRef.current = true;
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
      if (uploadedImageUrl) {
        const evRes = await apiFetch<{ issue: PublicCivicIssue }>(
          `/api/issues/${candidate.issue.id}/evidence`,
          {
            method: 'POST',
            body: JSON.stringify({
              imageUrl: uploadedImageUrl,
              caption:
                note.trim() ||
                'Additional angle contributed via CivicMerge',
            }),
          }
        );
        latestIssue = evRes.issue;
      }

      if (activeDraftId) {
        await deleteOfflineDraft(activeDraftId).catch(() => {});
        setActiveDraftId(null);
      }

      submissionIdRef.current = createUuid();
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
      submitLockRef.current = false;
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
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#161D26] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {r.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {step === 'capture' && r.step1}
              {step === 'review' && r.step2}
              {step === 'duplicates' && r.step3}
            </p>
          </div>

          {!isOnline && (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
              <WifiOff className="h-3.5 w-3.5" />
              {r.offlineBadge}
            </span>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
            {error}
          </div>
        )}

        {notice && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            {notice}
          </div>
        )}

        {/* STEP 1 */}
        {step === 'capture' && (
          <div className="mt-4 space-y-5">
            <div className="space-y-2.5">
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                {r.photoLabel}
              </label>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-civic-500 bg-civic-50 px-4 py-3 text-sm font-medium text-civic-700 hover:bg-civic-100 dark:border-civic-400 dark:bg-civic-800/40 dark:text-civic-200">
                  <Camera className="h-5 w-5 text-civic-500 dark:text-civic-300" />
                  <span>{r.takePhoto}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>

                <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                  <ImageIcon className="h-5 w-5 text-slate-600 dark:text-slate-300" />
                  <span>{r.chooseGallery}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>
              </div>

              {previewUrl && (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="max-h-64 w-full object-contain"
                  />
                </div>
              )}
            </div>

            {/* Language & Optional Note + Voice */}
            <div className="space-y-3">
              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {r.languageLabel}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['en', 'hi', 'mr'] as SupportedLanguage[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => {
                        setReportLang(l);
                        setLanguage(l);
                      }}
                      className={`min-h-[40px] rounded-lg border px-2 text-xs font-medium ${
                        reportLang === l
                          ? 'border-civic-500 bg-civic-500 text-white dark:border-civic-400 dark:bg-civic-400 dark:text-slate-950'
                          : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {LANGUAGE_LABELS[l]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="report-note"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {r.noteLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="report-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={r.notePlaceholder}
                    className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-civic-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={handleVoiceNote}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                        listening
                          ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-200'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {listening ? (
                        <MicOff className="h-4 w-4" />
                      ) : (
                        <Mic className="h-4 w-4 text-civic-500 dark:text-blue-400" />
                      )}
                      <span className="hidden sm:inline">
                        {listening ? r.voiceListening : r.voiceStart}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* GPS + Map Pin */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {r.locationLabel}
                </label>
                <button
                  type="button"
                  onClick={requestGps}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Navigation className="h-3.5 w-3.5 text-civic-500 dark:text-blue-400" />
                  {r.useGps}
                </button>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400">
                {gpsStatus}
              </p>

              <LeafletMap
                center={coords}
                selectablePin={coords}
                onPinChange={(lat, lng) => {
                  setCoords({ lat, lng });
                  setGpsStatus(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
                }}
                zoom={15}
                heightClass="h-52"
              />

              <input
                type="text"
                value={addressLabel}
                onChange={(e) => setAddressLabel(e.target.value)}
                placeholder={r.addressPlaceholder}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-civic-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
              <button
                type="button"
                disabled={busy || !selectedFile}
                onClick={handleAnalyzeWithGemini}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-civic-500 px-5 py-3 text-sm font-semibold text-white hover:bg-civic-600 disabled:opacity-50 dark:bg-civic-400 dark:text-slate-950 dark:hover:bg-civic-300"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{r.analyzingBtn}</span>
                  </>
                ) : (
                  <span>{r.analyzeBtn}</span>
                )}
              </button>

              <button
                type="button"
                disabled={busy || !selectedFile}
                onClick={handleContinueToManual}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {r.manualBtn}
              </button>

              <button
                type="button"
                disabled={busy || !selectedFile}
                onClick={handleSaveOfflineDraft}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Save className="h-4 w-4" />
                <span>{r.saveOfflineBtn}</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 'review' && (
          <form onSubmit={handleCheckDuplicates} className="mt-4 space-y-4">
            <button
              type="button"
              onClick={() => setStep('capture')}
              className="inline-flex items-center gap-1 text-xs font-medium text-civic-500 hover:underline dark:text-blue-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {r.backToCapture}
            </button>

            {!analysis && selectedFile && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                <span>{r.manualBtn}</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleAnalyzeWithGemini}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-civic-500 px-3 py-1 font-semibold text-white hover:bg-civic-600 disabled:opacity-50 dark:bg-blue-600"
                >
                  {busy ? r.analyzingBtn : r.retryAiBtn}
                </button>
              </div>
            )}

            {analysis && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-950 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100">
                <div className="font-semibold">
                  Gemini ({analysis.model || 'Flash'}) · {analysis.evidenceQuality}
                </div>
                <p className="mt-0.5">{analysis.explanation}</p>
                {analysis.uncertaintyNote && (
                  <p className="mt-1 opacity-85">{analysis.uncertaintyNote}</p>
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {r.fieldTitle}
              </label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-civic-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {r.fieldCategory}
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const val = e.target.value as IssueCategory;
                    setCategory(val);
                    const found = CATEGORY_OPTIONS.find((c) => c.value === val);
                    if (found) setDepartment(found.department);
                  }}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {s.categories[c.value]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {r.fieldDepartment}
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {r.fieldDescription}
              </label>
              <textarea
                required
                minLength={8}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm focus:border-civic-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {r.whoAffected}
              </div>
              <div className="flex flex-wrap gap-2">
                {COMMUNITY_OPTIONS.map((cm) => {
                  const selected = affectedCommunities.includes(cm);
                  return (
                    <button
                      key={cm}
                      type="button"
                      onClick={() => toggleCommunity(cm)}
                      className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        selected
                          ? 'border-civic-500 bg-civic-500 text-white dark:border-blue-600 dark:bg-blue-600'
                          : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                      }`}
                    >
                      {s.communities[cm]}
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {r.humanImpactLabel}
                </label>
                <input
                  type="text"
                  value={humanImpactSummary}
                  onChange={(e) => setHumanImpactSummary(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={urgentHazard}
                  onChange={(e) => setUrgentHazard(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-red-600"
                />
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <span>{r.urgentCheck}</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-civic-500 px-5 py-3 text-sm font-semibold text-white hover:bg-civic-600 disabled:opacity-50 dark:bg-civic-400 dark:text-slate-950 dark:hover:bg-civic-300"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{r.checkingDuplicatesBtn}</span>
                </>
              ) : (
                <span>{r.checkDuplicatesBtn}</span>
              )}
            </button>
          </form>
        )}

        {/* STEP 3 */}
        {step === 'duplicates' && (
          <div className="mt-4 space-y-4">
            <button
              type="button"
              onClick={() => setStep('review')}
              className="inline-flex items-center gap-1 text-xs font-medium text-civic-500 hover:underline dark:text-blue-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {r.backToReview}
            </button>

            {duplicates.length > 0 && (
              <div className="space-y-3">
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-950 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100">
                  {r.duplicateBanner} ({radiusMeters}m)
                </div>

                {duplicates.map((cand) => (
                  <div
                    key={cand.issue.id}
                    className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <div className="flex gap-3">
                      <img
                        src={cand.issue.primaryImageUrl}
                        alt={cand.issue.title}
                        className="h-20 w-20 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <PriorityBadge
                            level={cand.issue.priority.level}
                            score={cand.issue.priority.score}
                          />
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                            {cand.distanceMeters} {r.awaySuffix}
                          </span>
                          <span className="text-xs text-slate-600 dark:text-slate-300">
                            {cand.issue.supportCount} {r.supportsSuffix}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {cand.issue.title}
                        </h3>
                        <p className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {cand.issue.location.addressLabel}
                        </p>
                        <p className="text-xs text-civic-500 dark:text-blue-400">
                          {cand.matchReason}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSupportExisting(cand)}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-civic-500 px-4 py-2 text-xs font-semibold text-white hover:bg-civic-600 disabled:opacity-50 dark:bg-blue-600"
                      >
                        <ThumbsUp className="h-4 w-4" />
                        <span>{r.supportExistingBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenIssue(cand.issue.id)}
                        className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                      >
                        {r.inspectBtn}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {recurringMatches.length > 0 && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <History className="h-4 w-4 text-civic-500 dark:text-blue-400" />
                  <span>{r.recurringTitle}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {r.recurringDesc}
                </p>
                {recurringMatches.map((rm) => (
                  <div
                    key={rm.issue.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {rm.issue.title} ({rm.distanceMeters}m)
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenIssue(rm.issue.id)}
                      className="text-civic-500 hover:underline dark:text-blue-400"
                    >
                      {r.inspectBtn}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                disabled={busy}
                onClick={() => submitNewComplaint(false)}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <CheckCircle2 className="h-4 w-4 text-civic-500 dark:text-blue-400" />
                <span>{busy ? r.submittingBtn : r.submitSeparateBtn}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
