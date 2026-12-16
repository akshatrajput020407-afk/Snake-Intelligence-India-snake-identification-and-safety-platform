import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Compass,
  Eye,
  ImagePlus,
  Info,
  ListChecks,
  MinusCircle,
  RefreshCw,
  RotateCcw,
  ScanLine,
  ShieldAlert,
  Sparkles,
  SwitchCamera,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  ExperimentalPhotoFeatures,
  FieldGuideSpeciesRecord,
  MatchCandidate,
  ScannerClassificationStatus,
  SightingFormState,
  SpeciesRecord,
} from "../types";
import {
  COLOUR_OPTIONS,
  HABITAT_OPTIONS,
  INDIAN_STATES_AND_UTS,
  MAJOR_DISTRICTS_BY_STATE,
  PATTERN_OPTIONS,
  SIZE_OPTIONS,
  TIME_OPTIONS,
  UNVERIFIED_TEXT,
  WHERE_SEEN_OPTIONS,
} from "../data/starterData";
import { evaluateSightingMatches } from "../utils/matchingAndCsv";
import { InlineSnakeProgressTrack } from "./SnakeLoadingTracker";
import { SpeciesCardThumbnail } from "./SpeciesMediaBlocks";

interface IdentifyViewProps {
  species: SpeciesRecord[];
  fieldGuideSpecies?: FieldGuideSpeciesRecord[];
  demoMode: boolean;
  onEnableDemoMode: () => void;
  onOpenSpeciesDetail: (speciesId: string) => void;
  onOpenFieldGuideDetail?: (fieldGuideId: string) => void;
  onOpenSos: () => void;
}

interface LocalPhotoMeta {
  name: string;
  sizeBytes: number;
  originalSizeBytes: number;
  width: number | null;
  height: number | null;
  preprocessingMs: number;
  source: "upload" | "camera";
}

interface ClientTimingSummary {
  preprocessingMs: number;
  roundTripMs: number;
  serverTotalMs: number | null;
  geminiApiMs: number | null;
  catalogPrepMs: number | null;
  catalogMatchMs: number | null;
  cacheHit: boolean;
  analyzedModel?: string;
  fallbackUsed?: boolean;
}

const MAX_SCANNER_EDGE = 768;
const CLIENT_JPEG_QUALITY = 0.8;
const CLIENT_TIMEOUT_MS = 32000;

const INITIAL_FORM: SightingFormState = {
  pathMode: "guided",
  state: "",
  district: "",
  habitat: "Not sure",
  sizeCategory: "Not sure",
  visibleColours: [],
  visiblePatterns: [],
  whereSeen: "Not sure",
  timeOfSighting: "Not sure",
  additionalNotes: "",
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function quickBase64Fingerprint(b64: string): string {
  const len = b64.length;
  const head = b64.slice(0, 64);
  const mid = b64.slice(Math.floor(len / 2), Math.floor(len / 2) + 64);
  const tail = b64.slice(-64);
  return `${len}:${head}:${mid}:${tail}`;
}

interface ResolvedClassificationMeta {
  status: ScannerClassificationStatus;
  badgeText: string;
  badgeClass: string;
  heading: string;
  subtitle: string;
  emptyMatchesText: string;
}

function resolveScannerClassification(
  features: ExperimentalPhotoFeatures | null
): ResolvedClassificationMeta | null {
  if (!features) return null;

  const hasCandidates =
    Array.isArray(features.possibleCandidates) && features.possibleCandidates.length > 0;

  let status: ScannerClassificationStatus;
  if (features.classificationStatus) {
    status = features.classificationStatus;
  } else if (!features.snakeVisible) {
    status = features.imageTooUnclear ? "IMAGE_TOO_UNCLEAR" : "NO_SNAKE_DETECTED";
  } else if (features.outsideIndianCatalog) {
    status = "SNAKE_DETECTED_NO_INDIAN_MATCH";
  } else if (!features.insufficientInformation && hasCandidates) {
    status = "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION";
  } else if (features.imageTooUnclear) {
    status = "IMAGE_TOO_UNCLEAR";
  } else {
    status = "SNAKE_DETECTED_SPECIES_UNCERTAIN";
  }

  if (status === "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION" && !hasCandidates) {
    status = "SNAKE_DETECTED_SPECIES_UNCERTAIN";
  }

  switch (status) {
    case "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION":
      return {
        status,
        badgeText: "SNAKE DETECTED — POSSIBLE IDENTIFICATION",
        badgeClass: "border-[#34d399]/50 bg-[#10b981]/18 text-[#6ee7b7]",
        heading: "Possible Indian species match",
        subtitle:
          "Closest possible match from the Indian Snake Intelligence catalog (not a definitive identification).",
        emptyMatchesText: "",
      };
    case "SNAKE_DETECTED_NO_INDIAN_MATCH":
      return {
        status,
        badgeText: "SNAKE DETECTED — NO RELIABLE INDIAN DATABASE MATCH",
        badgeClass: "border-[#38bdf8]/45 bg-[#0891b2]/18 text-[#7dd3fc]",
        heading: "Snake detected — outside current Indian database",
        subtitle:
          features.insufficientReason ||
          "A snake is visible, but its visible features do not reliably match species in this Indian database. It may be a species outside India or an uncatalogued taxon — no Indian species was forced, and no non-Indian species is claimed with certainty.",
        emptyMatchesText:
          features.insufficientReason ||
          "Snake detected — no reliable Indian database match. The observed snake appears outside the current Indian geographic catalog, so no Indian species match was forced and no non-Indian identification is claimed with certainty.",
      };
    case "NO_SNAKE_DETECTED":
      return {
        status,
        badgeText: "NO SNAKE DETECTED",
        badgeClass: "border-[#fb7185]/45 bg-[#e11d48]/16 text-[#fda4af]",
        heading: "No snake detected in this submitted image",
        subtitle:
          "No snake appears visible in this photograph. Do not approach closer to search or retake a shot; if you saw a snake nearby, keep 2–3 metres away.",
        emptyMatchesText:
          "No snake detected in this submitted image. No species matches were generated.",
      };
    case "IMAGE_TOO_UNCLEAR":
      return {
        status,
        badgeText: "IMAGE TOO UNCLEAR TO ANALYSE",
        badgeClass: "border-[#fbbf24]/50 bg-[#f59e0b]/16 text-[#fde68a]",
        heading: "Image too unclear to analyse reliably",
        subtitle:
          features.insufficientReason ||
          "Severe blur, low lighting, distance, glare, or occlusion prevents reliable visual analysis. Do not move closer for a clearer photograph.",
        emptyMatchesText:
          features.insufficientReason ||
          "Image too unclear to analyse reliably — blur, lighting, distance, or occlusion prevents safe species matching.",
      };
    case "SNAKE_DETECTED_SPECIES_UNCERTAIN":
    default:
      return {
        status: "SNAKE_DETECTED_SPECIES_UNCERTAIN",
        badgeText: "SNAKE DETECTED — SPECIES UNCERTAIN",
        badgeClass: "border-[#f59e0b]/50 bg-[#f59e0b]/16 text-[#fcd34d]",
        heading: "Snake visible — exact species uncertain",
        subtitle:
          features.insufficientReason ||
          "A snake is clearly visible in the frame, but diagnostic features (head scalation, neck/hood markings, or mid-body pattern) are not clear enough from this angle or lighting to narrow safely to a catalog species.",
        emptyMatchesText:
          features.insufficientReason ||
          "Snake detected — species uncertain. Diagnostic traits cannot be narrowed safely to one loaded species from this photograph alone.",
      };
  }
}

export function IdentifyView({
  species,
  fieldGuideSpecies = [],
  demoMode,
  onEnableDemoMode,
  onOpenSpeciesDetail,
  onOpenFieldGuideDetail,
  onOpenSos,
}: IdentifyViewProps) {
  const [form, setForm] = useState<SightingFormState>(INITIAL_FORM);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string>("");
  const [photoBase64, setPhotoBase64] = useState<string>("");
  const [photoMimeType, setPhotoMimeType] = useState<string>("");
  const [photoMeta, setPhotoMeta] = useState<LocalPhotoMeta | null>(null);
  const [photoError, setPhotoError] = useState<string>("");
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Live safe-distance browser camera modal state
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [cameraError, setCameraError] = useState("");
  const [cameraReady, setCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const analysisRequestIdRef = useRef<number>(0);
  const analysisAbortRef = useRef<AbortController | null>(null);
  const analysisCacheRef = useRef<
    Map<
      string,
      {
        features: ExperimentalPhotoFeatures;
        disclaimer: string;
      }
    >
  >(new Map());

  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [analysisStage, setAnalysisStage] = useState<string>("");
  const [experimentalDisclaimer, setExperimentalDisclaimer] = useState<string>("");
  const [photoFeatures, setPhotoFeatures] =
    useState<ExperimentalPhotoFeatures | null>(null);
  const [photoApiError, setPhotoApiError] = useState<string>("");
  const [clientTimings, setClientTimings] = useState<ClientTimingSummary | null>(
    null
  );

  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [submitValidationError, setSubmitValidationError] = useState("");
  const [matchResult, setMatchResult] = useState<{
    candidates: MatchCandidate[];
    insufficientReason: string | null;
    eligibleRecordCount: number;
  } | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);

  const districtSuggestions = form.state
    ? MAJOR_DISTRICTS_BY_STATE[form.state] ?? []
    : [];

  // Grounded catalog of existing Snake Intelligence records passed to server-side Gemini vision
  const visionCatalog = useMemo(() => {
    const inferFieldGuideMedical = (tag: string | null | undefined) => {
      const low = (tag || "").toLowerCase();
      if (low.includes("non-venomous") || low.includes("harmless")) {
        return {
          level: "NON_VENOMOUS",
          warning: "Field Guide notes non-venomous; still maintain safe distance.",
        };
      }
      if (low.includes("mildly venomous") || low.includes("rear-fanged")) {
        return {
          level: "MILDLY_VENOMOUS",
          warning: "Field Guide notes mildly venomous; avoid handling and seek medical evaluation for bites.",
        };
      }
      if (low.includes("venomous") || low.includes("dangerously")) {
        return {
          level: "VENOMOUS_MEDICALLY_IMPORTANT",
          warning: "Field Guide notes venomous / medically important; if bitten, seek emergency hospital care immediately (call 112).",
        };
      }
      return {
        level: "UNKNOWN_CAUTION",
        warning: "Treat with caution; confirm medical significance with an expert.",
      };
    };

    const starterEntries = species.map((sp) => {
      const hasRealDescription =
        !sp.isDemoRecord &&
        sp.appearance &&
        sp.appearance !== UNVERIFIED_TEXT;
      return {
        recordId: sp.id,
        collection: "starter" as const,
        commonName: sp.commonEnglishName,
        scientificName: sp.scientificName,
        verificationStatus: sp.isDemoRecord
          ? "STARTER RECORD — NEEDS TAXONOMIC / EXPERT REVIEW"
          : String(sp.verificationStatus),
        family: sp.family,
        medicalSignificance: sp.medicalSignificance,
        venomWarning: sp.venomWarning,
        appearanceSummary: hasRealDescription ? sp.appearance : undefined,
        habitatSummary:
          !sp.isDemoRecord && sp.habitat && sp.habitat !== UNVERIFIED_TEXT
            ? sp.habitat
            : undefined,
        distributionSummary:
          !sp.isDemoRecord &&
          sp.distribution &&
          sp.distribution !== UNVERIFIED_TEXT
            ? sp.distribution
            : undefined,
      };
    });

    const fgEntries = fieldGuideSpecies.map((fg) => {
      const med = inferFieldGuideMedical(fg.bookVenomAndRarityTag);
      return {
        recordId: fg.id,
        collection: "field_guide" as const,
        commonName: fg.commonName,
        scientificName: fg.canonicalScientificName || fg.scientificName,
        verificationStatus: fg.verificationStatus,
        family: fg.family,
        medicalSignificance: med.level,
        venomWarning: med.warning,
        appearanceSummary:
          [fg.appearanceAndColour, fg.bodyPatterns]
            .filter((v) => v && v !== "NOT DOCUMENTED")
            .join("; ")
            .slice(0, 240) || undefined,
        habitatSummary:
          fg.habitat && fg.habitat !== "NOT DOCUMENTED" ? fg.habitat : undefined,
        distributionSummary:
          fg.geographicalDistribution &&
          fg.geographicalDistribution !== "NOT DOCUMENTED"
            ? fg.geographicalDistribution
            : undefined,
        lookAlikesSummary:
          fg.lookAlikesMentionedInBook &&
          fg.lookAlikesMentionedInBook !== "NOT DOCUMENTED"
            ? fg.lookAlikesMentionedInBook
            : undefined,
      };
    });

    return [...starterEntries, ...fgEntries];
  }, [species, fieldGuideSpecies]);

  // Re-evaluate automatically if Demo Mode, species records, or experimental photo features update after submission
  useEffect(() => {
    if (!hasSubmitted) return;
    const evaluated = evaluateSightingMatches(
      species,
      form,
      photoFeatures,
      demoMode,
      fieldGuideSpecies
    );
    setMatchResult(evaluated);
  }, [species, fieldGuideSpecies, demoMode, photoFeatures, hasSubmitted, form]);

  const stopCameraStream = useCallback(() => {
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const closeCameraModal = useCallback(() => {
    stopCameraStream();
    setCameraModalOpen(false);
    setCameraError("");
  }, [stopCameraStream]);

  // Manage live getUserMedia lifecycle when camera viewfinder modal is open
  useEffect(() => {
    if (!cameraModalOpen) return;

    let cancelled = false;
    setCameraError("");
    setCameraReady(false);

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "Live camera preview is not available in this browser. Use the Upload Photo or Device Camera Capture button instead."
        );
        return;
      }

      try {
        stopCameraStream();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: cameraFacingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        mediaStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          if (!cancelled) setCameraReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          const errName = err instanceof Error ? err.name : "";
          if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
            setCameraError(
              "Camera permission was denied or blocked by the browser/embedded frame. Camera access is optional — use Upload Existing Photo instead."
            );
          } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
            setCameraError(
              "No camera device was detected on this device. Use Upload Existing Photo to load a safe-distance photograph."
            );
          } else if (errName === "NotReadableError" || errName === "TrackStartError") {
            setCameraError(
              "Your camera is currently busy in another application. Close the other app or upload an existing photo instead."
            );
          } else {
            setCameraError(
              "Unable to start live camera preview in this environment. Camera access is optional — you can upload an existing safe-distance photograph at any time."
            );
          }
        }
      }
    };

    startCamera();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCameraModal();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKeyDown);
      stopCameraStream();
    };
  }, [cameraModalOpen, cameraFacingMode, stopCameraStream, closeCameraModal]);

  const toggleMultiOption = (
    field: "visibleColours" | "visiblePatterns",
    value: string
  ) => {
    setSubmitValidationError("");
    setForm((prev) => {
      if (value === "Not sure") {
        return {
          ...prev,
          [field]: prev[field].includes("Not sure") ? [] : ["Not sure"],
        };
      }
      const withoutUnsure = prev[field].filter((item) => item !== "Not sure");
      const exists = withoutUnsure.includes(value);
      return {
        ...prev,
        [field]: exists
          ? withoutUnsure.filter((item) => item !== value)
          : [...withoutUnsure, value],
      };
    });
  };

  const processSelectedFile = (file: File, source: "upload" | "camera") => {
    analysisAbortRef.current?.abort();
    analysisRequestIdRef.current += 1;
    setAnalyzingPhoto(false);
    setAnalysisStage("");
    setPhotoError("");
    setPhotoApiError("");
    setSubmitValidationError("");
    setPhotoFeatures(null);
    setExperimentalDisclaimer("");
    setClientTimings(null);

    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setPhotoError("Unsupported file type. Please select a JPEG, PNG, or WebP photograph.");
      return;
    }
    if (file.size === 0) {
      setPhotoError("The selected image file is empty. Please choose another photograph.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setPhotoError("Image exceeds the 12 MB pre-compression limit. Please select a smaller photograph.");
      return;
    }

    const prepStart = performance.now();
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const commaIdx = result.indexOf(",");
      if (commaIdx === -1 || !result.slice(commaIdx + 1)) {
        setPhotoError("Could not decode the selected image file.");
        return;
      }

      const probe = new Image();
      probe.onload = () => {
        const origW = probe.naturalWidth || 0;
        const origH = probe.naturalHeight || 0;
        let finalDataUrl = result;
        let finalMime = file.type;
        let finalW = origW || null;
        let finalH = origH || null;

        // Downscale & compress large camera photos to <= 1024px JPEG so upload + Gemini latency stay low
        if (origW > 0 && origH > 0) {
          const maxDim = Math.max(origW, origH);
          const scale = Math.min(1, MAX_SCANNER_EDGE / maxDim);
          const targetW = Math.max(1, Math.round(origW * scale));
          const targetH = Math.max(1, Math.round(origH * scale));
          const shouldReencode =
            scale < 1 || file.size > 240 * 1024 || file.type !== "image/jpeg";

          if (shouldReencode) {
            const canvas = document.createElement("canvas");
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(probe, 0, 0, targetW, targetH);
              const compressedUrl = canvas.toDataURL("image/jpeg", CLIENT_JPEG_QUALITY);
              const rawBytes = Math.round(((result.length - commaIdx - 1) * 3) / 4);
              const compComma = compressedUrl.indexOf(",");
              const compBytes =
                compComma !== -1
                  ? Math.round(((compressedUrl.length - compComma - 1) * 3) / 4)
                  : rawBytes;
              if (scale < 1 || compBytes < rawBytes) {
                finalDataUrl = compressedUrl;
                finalMime = "image/jpeg";
                finalW = targetW;
                finalH = targetH;
              }
            }
          }
        }

        const outComma = finalDataUrl.indexOf(",");
        const base64Payload = outComma !== -1 ? finalDataUrl.slice(outComma + 1) : "";
        const payloadBytes = Math.round((base64Payload.length * 3) / 4);
        if (!base64Payload || payloadBytes > 5.5 * 1024 * 1024) {
          setPhotoError("Compressed image still exceeds the 5.5 MB upload limit.");
          return;
        }

        const preprocessingMs = Math.max(1, Math.round(performance.now() - prepStart));
        setPhotoPreviewUrl(finalDataUrl);
        setPhotoBase64(base64Payload);
        setPhotoMimeType(finalMime);
        setPhotoMeta({
          name: file.name || (source === "camera" ? "Safe-distance capture" : "Sighting photo"),
          sizeBytes: payloadBytes,
          originalSizeBytes: file.size,
          width: finalW,
          height: finalH,
          preprocessingMs,
          source,
        });
      };
      probe.onerror = () => {
        setPhotoPreviewUrl("");
        setPhotoBase64("");
        setPhotoMimeType("");
        setPhotoMeta(null);
        setPhotoError("This file appears corrupted or is not a valid JPEG, PNG, or WebP image.");
      };
      probe.src = result;
    };
    reader.onerror = () => {
      setPhotoError("Could not read the selected image file.");
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    source: "upload" | "camera" = "upload"
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    processSelectedFile(file, source);
  };

  const handleDropFile = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file, "upload");
    }
  };

  const handleCaptureCameraFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const prepStart = performance.now();
    const scale = Math.min(1, MAX_SCANNER_EDGE / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", CLIENT_JPEG_QUALITY);
    const commaIdx = dataUrl.indexOf(",");
    const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : "";
    const approxBytes = Math.round((base64.length * 3) / 4);
    const preprocessingMs = Math.max(1, Math.round(performance.now() - prepStart));

    analysisAbortRef.current?.abort();
    analysisRequestIdRef.current += 1;
    setAnalyzingPhoto(false);
    setAnalysisStage("");
    setPhotoError("");
    setPhotoApiError("");
    setSubmitValidationError("");
    setPhotoFeatures(null);
    setExperimentalDisclaimer("");
    setClientTimings(null);
    setPhotoPreviewUrl(dataUrl);
    setPhotoBase64(base64);
    setPhotoMimeType("image/jpeg");
    setPhotoMeta({
      name: "Live camera capture",
      sizeBytes: approxBytes,
      originalSizeBytes: approxBytes,
      width,
      height,
      preprocessingMs,
      source: "camera",
    });

    closeCameraModal();
  };

  const clearPhoto = () => {
    analysisAbortRef.current?.abort();
    analysisRequestIdRef.current += 1;
    setAnalyzingPhoto(false);
    setAnalysisStage("");
    setPhotoPreviewUrl("");
    setPhotoBase64("");
    setPhotoMimeType("");
    setPhotoMeta(null);
    setPhotoError("");
    setPhotoApiError("");
    setPhotoFeatures(null);
    setExperimentalDisclaimer("");
    setClientTimings(null);
  };

  const cancelPhotoAnalysis = () => {
    analysisAbortRef.current?.abort();
    analysisRequestIdRef.current += 1;
    setAnalyzingPhoto(false);
    setAnalysisStage("");
    setPhotoApiError(
      "Visual analysis was cancelled. You can re-run it or use the guided observation form below."
    );
  };

  const runExperimentalPhotoAnalysis = async (
    forceRefresh = false
  ): Promise<ExperimentalPhotoFeatures | null> => {
    if (!photoBase64 || !photoMimeType || analyzingPhoto) return null;

    const obsContext = {
      state: form.state || undefined,
      habitat: form.habitat !== "Not sure" ? form.habitat : undefined,
      timeOfSighting:
        form.timeOfSighting !== "Not sure" ? form.timeOfSighting : undefined,
    };
    const cacheKey = `${quickBase64Fingerprint(photoBase64)}|${visionCatalog.length}|${obsContext.state ?? ""}|${obsContext.habitat ?? ""}|${obsContext.timeOfSighting ?? ""}`;

    if (!forceRefresh) {
      const cached = analysisCacheRef.current.get(cacheKey);
      if (cached) {
        setPhotoApiError("");
        setPhotoFeatures(cached.features);
        setExperimentalDisclaimer(cached.disclaimer);
        setClientTimings({
          preprocessingMs: photoMeta?.preprocessingMs ?? 0,
          roundTripMs: 0,
          serverTotalMs: cached.features.timings?.totalServerMs ?? null,
          geminiApiMs: cached.features.timings?.geminiApiMs ?? null,
          catalogPrepMs: cached.features.timings?.catalogPrepMs ?? null,
          catalogMatchMs: cached.features.timings?.catalogMatchMs ?? null,
          cacheHit: true,
          analyzedModel: cached.features.analyzedModel,
          fallbackUsed: cached.features.fallbackUsed,
        });
        return cached.features;
      }
    }

    analysisAbortRef.current?.abort();
    const controller = new AbortController();
    analysisAbortRef.current = controller;
    const reqId = ++analysisRequestIdRef.current;

    setAnalyzingPhoto(true);
    setAnalysisStage("Sending compressed frame to vision server...");
    setPhotoApiError("");
    setPhotoFeatures(null);

    const reqStart = performance.now();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_TIMEOUT_MS);

    const stageTimer1 = window.setTimeout(() => {
      if (reqId === analysisRequestIdRef.current) {
        setAnalysisStage("Running Gemini vision & visible feature extraction...");
      }
    }, 900);
    const stageTimer2 = window.setTimeout(() => {
      if (reqId === analysisRequestIdRef.current) {
        setAnalysisStage("Matching visible traits against loaded species catalog...");
      }
    }, 6500);

    try {
      const res = await fetch("/api/analyze-sighting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: photoBase64,
          mimeType: photoMimeType,
          catalog: visionCatalog,
          observationContext: obsContext,
        }),
      });

      let data: {
        error?: string;
        features?: ExperimentalPhotoFeatures;
        disclaimer?: string;
      } = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (reqId !== analysisRequestIdRef.current) return null;

      if (!res.ok || !data.features) {
        setPhotoApiError(
          data?.error ||
            `Visual analysis returned HTTP ${res.status}. Continue with the safe observation fields below or retry.`
        );
        return null;
      }

      const roundTripMs = Math.round(performance.now() - reqStart);
      const extracted = data.features;
      const disclaimer =
        data.disclaimer ||
        "EXPERIMENTAL VISUAL ANALYSIS ONLY — NOT EXPERT CONFIRMATION. Never assume any snake is safe to approach or handle.";

      if (analysisCacheRef.current.size >= 8) {
        const oldestKey = analysisCacheRef.current.keys().next().value;
        if (oldestKey) analysisCacheRef.current.delete(oldestKey);
      }
      analysisCacheRef.current.set(cacheKey, {
        features: extracted,
        disclaimer,
      });

      setPhotoFeatures(extracted);
      setExperimentalDisclaimer(disclaimer);
      setClientTimings({
        preprocessingMs: photoMeta?.preprocessingMs ?? 0,
        roundTripMs,
        serverTotalMs: extracted.timings?.totalServerMs ?? null,
        geminiApiMs: extracted.timings?.geminiApiMs ?? null,
        catalogPrepMs: extracted.timings?.catalogPrepMs ?? null,
        catalogMatchMs: extracted.timings?.catalogMatchMs ?? null,
        cacheHit: false,
        analyzedModel: extracted.analyzedModel,
        fallbackUsed: extracted.fallbackUsed,
      });
      return extracted;
    } catch (err) {
      if (reqId !== analysisRequestIdRef.current) return null;
      const isAbort = err instanceof Error && err.name === "AbortError";
      if (timedOut) {
        setPhotoApiError(
          `Visual analysis timed out after ${Math.round(CLIENT_TIMEOUT_MS / 1000)}s. Retry or use the guided observation fields below.`
        );
      } else if (isAbort) {
        setPhotoApiError("Visual analysis was cancelled.");
      } else {
        setPhotoApiError(
          "Unable to reach the experimental photo feature service. Check your connection or use the guided form below."
        );
      }
      return null;
    } finally {
      window.clearTimeout(timeoutId);
      window.clearTimeout(stageTimer1);
      window.clearTimeout(stageTimer2);
      if (reqId === analysisRequestIdRef.current) {
        setAnalyzingPhoto(false);
        setAnalysisStage("");
      }
    }
  };

  const scrollToResults = () => {
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitValidationError("");

    let activePhotoFeatures = photoFeatures;

    if (form.pathMode === "photo_only") {
      if (!photoBase64) {
        setSubmitValidationError(
          "Upload or capture a safe-distance photograph first, or switch to the Guided Form or No Photo tab to describe what you saw."
        );
        return;
      }
      if (!activePhotoFeatures) {
        activePhotoFeatures = await runExperimentalPhotoAnalysis(false);
      }
    }

    const evaluated = evaluateSightingMatches(
      species,
      form,
      activePhotoFeatures,
      demoMode,
      fieldGuideSpecies
    );
    setMatchResult(evaluated);
    setHasSubmitted(true);
    scrollToResults();
  };

  const handleLoadDemoSighting = () => {
    setSubmitValidationError("");
    const sampleForm: SightingFormState = {
      pathMode: "guided",
      state: "Karnataka",
      district: "Mysuru",
      habitat: "Wetland / Pond / Stream",
      sizeCategory: "Medium (approx. arm length to 1.5 m)",
      visibleColours: ["Olive / Green", "Tan / Light Brown"],
      visiblePatterns: ["Checkered / Netted"],
      whereSeen: "Water / Wet edge",
      timeOfSighting: "Morning",
      additionalNotes: "Demo walkthrough sighting observed from a safe distance.",
    };
    setForm(sampleForm);
    if (!demoMode) {
      onEnableDemoMode();
    }
    setHasSubmitted(true);
    scrollToResults();
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    clearPhoto();
    setSubmitValidationError("");
    setHasSubmitted(false);
    setMatchResult(null);
  };

  const visionClassification = useMemo(
    () => resolveScannerClassification(photoFeatures),
    [photoFeatures]
  );

  const topVisionCandidate =
    visionClassification?.status === "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION" &&
    photoFeatures?.possibleCandidates &&
    photoFeatures.possibleCandidates.length > 0
      ? photoFeatures.possibleCandidates[0]
      : null;

  const hasResettableState = Boolean(
    photoPreviewUrl ||
      photoFeatures ||
      photoApiError ||
      hasSubmitted ||
      form.state ||
      form.district ||
      form.visibleColours.length > 0 ||
      form.visiblePatterns.length > 0
  );

  const openVisionCandidateDossier = (cand: {
    recordId: string;
    collection: "starter" | "field_guide";
  }) => {
    if (cand.collection === "field_guide" && onOpenFieldGuideDetail) {
      onOpenFieldGuideDetail(cand.recordId);
    } else {
      onOpenSpeciesDetail(cand.recordId);
    }
  };

  return (
    <div className="space-y-7">
      {/* Mandatory Prominent Emergency Safety Banner */}
      <section
        className="glass-panel-sos rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        role="region"
        aria-label="Urgent snakebite safety notice"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="w-5 h-5 text-[#fb7185] shrink-0 mt-1"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#fecdd3]">
              Do not approach the snake — if bitten, seek emergency care immediately
            </h2>
            <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
              Never approach, touch, catch, provoke, measure, or inspect a snake closely. If anyone was bitten or might have been bitten, go directly to an emergency hospital or call 112 — do not wait for app identification.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSos}
          className="shrink-0 whitespace-nowrap min-h-[46px] px-5 py-2.5 rounded-xl btn-sos-primary text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-2"
        >
          <span>Open SOS Now</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>

      {/* Scanner Hero Header */}
      <section className="surface-hero-banner rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <p className="si-kicker">
              Computer Vision · Safe-Distance Observations Only
            </p>
            <h1 className="si-hero-title text-3xl sm:text-4xl text-[#ecfdf5]">
              AI serpent &amp; sighting scanner
            </h1>
            <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
              Upload a safe-distance photograph or record broad field observations for a cautious readout: possible species matches, visible field evidence, identification limitations, and recommended next steps. Certainty scores are never invented and no snake is ever declared safe.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleLoadDemoSighting}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#f59e0b]/45 bg-[#f59e0b]/12 text-sm font-semibold text-[#fbbf24] hover:bg-[#f59e0b]/22 transition-colors cursor-pointer whitespace-nowrap"
            >
              Fill Demo Sample Sighting
            </button>
            {hasResettableState && (
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#34d399]/30 bg-[#07120c]/90 hover:bg-[#10261b] text-sm font-semibold text-[#a7f3d0] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
                <span>Reset scanner</span>
              </button>
            )}
          </div>
        </div>

        {/* Three Explicit Input Paths */}
        <div
          className="flex flex-wrap sm:inline-flex gap-1.5 p-1.5 rounded-2xl bg-[#040a07]/85 border border-[#34d399]/18"
          role="tablist"
          aria-label="Observation input path"
        >
          {[
            { id: "guided", label: "Guided Form + Optional Photo" },
            { id: "photo_only", label: "I Only Have a Photo" },
            { id: "no_photo", label: "No Photo (Observations Only)" },
          ].map((tab) => {
            const active = form.pathMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    pathMode: tab.id as SightingFormState["pathMode"],
                  }))
                }
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap flex-1 sm:flex-initial ${
                  active
                    ? "bg-[#10b981]/20 text-[#ecfdf5] border border-[#34d399]/48 emerald-glow"
                    : "text-[#ecfdf5]/82 hover:bg-[#10261b] hover:text-[#ecfdf5] border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Hidden shared file & mobile rear-camera inputs */}
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => handlePhotoUpload(e, "upload")}
          className="sr-only"
          aria-label="Upload existing safe-distance photograph"
        />
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={(e) => handlePhotoUpload(e, "camera")}
          className="sr-only"
          aria-label="Capture safe-distance photograph with device camera"
        />

        {/* Side-by-Side Desktop / Stacked Mobile AI Scanner Workspace */}
        {form.pathMode !== "no_photo" && (
          <div className="space-y-6">
            <section
              aria-label="AI serpent visual scanner workspace"
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
            >
              {/* LEFT COLUMN (6/12): Viewfinder / Photo Upload + Field Tips */}
              <div className="lg:col-span-6 flex flex-col gap-4">
                <div className="glass-panel-elevated rounded-2xl p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                  {!photoPreviewUrl ? (
                    <div
                      onDragEnter={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsDraggingFile(true);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsDraggingFile(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsDraggingFile(false);
                      }}
                      onDrop={handleDropFile}
                      className={`relative flex-1 min-h-[340px] rounded-2xl border border-dashed px-6 py-10 sm:px-8 flex flex-col items-center justify-center text-center transition-all overflow-hidden ${
                        isDraggingFile
                          ? "border-[#34d399] bg-[#10261b]/75 emerald-glow scale-[1.004]"
                          : "border-[#34d399]/32 bg-[#040a07]/75 hover:border-[#34d399]/54"
                      }`}
                    >
                      {/* Viewfinder Corner Reticles */}
                      <span className="pointer-events-none absolute top-3.5 left-3.5 w-5 h-5 border-t-2 border-l-2 border-[#34d399]/55 rounded-tl-md" />
                      <span className="pointer-events-none absolute top-3.5 right-3.5 w-5 h-5 border-t-2 border-r-2 border-[#34d399]/55 rounded-tr-md" />
                      <span className="pointer-events-none absolute bottom-3.5 left-3.5 w-5 h-5 border-b-2 border-l-2 border-[#34d399]/55 rounded-bl-md" />
                      <span className="pointer-events-none absolute bottom-3.5 right-3.5 w-5 h-5 border-b-2 border-r-2 border-[#34d399]/55 rounded-br-md" />

                      <div className="relative z-10 flex flex-col items-center gap-4 max-w-md mx-auto">
                        <span className="w-14 h-14 rounded-2xl bg-[#0b1a12] border border-[#34d399]/30 flex items-center justify-center text-[#34d399] shadow-[0_0_24px_rgba(16,185,129,0.14)]">
                          <Camera className="w-7 h-7" aria-hidden="true" />
                        </span>

                        <div className="space-y-2">
                          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5]">
                            {isDraggingFile
                              ? "Drop your safe-distance photograph here"
                              : "Upload a field photo or use the camera"}
                          </h2>
                          <p className="text-base text-[#ecfdf5]/86 leading-relaxed">
                            Use only a photo taken from 2–3 metres away (JPEG, PNG, or WebP, max 5.5 MB). Stay well back and never approach to get a closer shot.
                          </p>
                        </div>

                        <div className="w-full pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => uploadInputRef.current?.click()}
                            className="min-h-[46px] px-5 py-2.5 rounded-xl btn-scanner-primary text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                          >
                            <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Choose snake photo</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setCameraModalOpen(true)}
                            className="min-h-[46px] px-5 py-2.5 rounded-xl border border-[#f59e0b]/45 bg-[#f59e0b]/12 hover:bg-[#f59e0b]/22 text-[#fcd34d] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                          >
                            <Camera className="w-4 h-4 text-[#fbbf24] shrink-0" aria-hidden="true" />
                            <span>Live camera</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => nativeCameraInputRef.current?.click()}
                            className="sm:hidden min-h-[46px] px-5 py-2.5 rounded-xl border border-[#34d399]/28 bg-[#07120c] hover:bg-[#10261b] text-[#a7f3d0] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                          >
                            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Device Camera App</span>
                          </button>
                        </div>

                        <span className="text-xs sm:text-sm text-[#a7f3d0]/78">
                          Local browser preview · Never stored on server · Non-diagnostic
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4 animate-panel-enter flex-1 flex flex-col justify-between">
                      {/* Framed Optical Viewfinder Preview */}
                      <div className="rounded-2xl overflow-hidden border border-[#34d399]/30 bg-[#040a07] p-2.5">
                        <div className="relative rounded-xl overflow-hidden bg-black/85 aspect-[16/10] sm:aspect-[4/3] flex items-center justify-center">
                          <img
                            src={photoPreviewUrl}
                            alt="Uploaded or captured sighting photograph"
                            className="w-full h-full object-contain"
                          />

                          {/* Optical Grid Overlay */}
                          <div
                            className={`pointer-events-none absolute inset-0 scanner-grid transition-opacity duration-300 ${
                              analyzingPhoto ? "opacity-90" : "opacity-30"
                            }`}
                            aria-hidden="true"
                          />

                          {/* Viewfinder Corner Reticles */}
                          <span className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-[#34d399]" />
                          <span className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-[#34d399]" />
                          <span className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-[#34d399]" />
                          <span className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-[#34d399]" />

                          {/* Scanner Laser Sweep ONLY while Gemini vision request is actively running */}
                          {analyzingPhoto && (
                            <>
                              <div
                                className="pointer-events-none absolute inset-0 bg-[#10b981]/12"
                                aria-hidden="true"
                              />
                              <div className="scanner-laser-track" aria-hidden="true">
                                <div className="scanner-laser" />
                              </div>
                            </>
                          )}
                        </div>

                        <div className="mt-3 px-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#34d399]">
                          <span>
                            {analyzingPhoto
                              ? "Analysing visible traits..."
                              : photoFeatures
                                ? "AI vision readout complete"
                                : "Local preview ready"}
                          </span>
                          {photoMeta && (
                            <span className="tabular-nums text-[#ecfdf5]/75">
                              {photoMeta.name}
                              {photoMeta.width && photoMeta.height
                                ? ` · ${photoMeta.width}×${photoMeta.height}`
                                : ""}{" "}
                              · {formatFileSize(photoMeta.sizeBytes)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Primary Analysis Trigger + Replace / Retake / Remove Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            runExperimentalPhotoAnalysis(Boolean(photoFeatures))
                          }
                          disabled={analyzingPhoto}
                          className="min-h-[46px] px-5 py-2.5 rounded-xl btn-scanner-primary disabled:opacity-60 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap flex-1 sm:flex-initial"
                        >
                          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            {analyzingPhoto
                              ? "Analysing photo..."
                              : photoFeatures
                                ? "Re-run AI Visual Analysis"
                                : "Run AI Visual Analysis"}
                          </span>
                        </button>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={analyzingPhoto}
                            onClick={() => uploadInputRef.current?.click()}
                            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#34d399]/24 bg-[#0b1a12] hover:bg-[#10261b] disabled:opacity-50 text-sm font-medium text-[#ecfdf5] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-[#34d399]" aria-hidden="true" />
                            <span>Replace</span>
                          </button>
                          <button
                            type="button"
                            disabled={analyzingPhoto}
                            onClick={() => setCameraModalOpen(true)}
                            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#34d399]/24 bg-[#0b1a12] hover:bg-[#10261b] disabled:opacity-50 text-sm font-medium text-[#ecfdf5] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5 text-[#34d399]" aria-hidden="true" />
                            <span>Retake</span>
                          </button>
                          <button
                            type="button"
                            onClick={clearPhoto}
                            disabled={analyzingPhoto}
                            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#34d399]/20 bg-[#07120c] hover:border-[#ef4444]/40 hover:text-[#fca5a5] disabled:opacity-50 text-sm font-medium text-[#ecfdf5]/82 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {photoError && (
                    <p className="text-sm text-[#fca5a5] font-medium" role="alert">
                      {photoError}
                    </p>
                  )}
                </div>

                {/* 3-Column Field Photography & Privacy Notes */}
                <div className="glass-panel rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <p className="text-sm font-bold text-[#7dd3fc]">
                      Head &amp; neck
                    </p>
                    <p className="text-sm text-[#ecfdf5]/80 leading-relaxed">
                      A clear distant view of head shape or neck transition helps most. Keep 2–3 metres back.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-sm font-bold text-[#7dd3fc]">
                      Dorsal pattern
                    </p>
                    <p className="text-sm text-[#ecfdf5]/80 leading-relaxed">
                      Banding, blotches, stripes, or solid colour along mid-body guide comparison.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-sm font-bold text-[#7dd3fc]">
                      Your privacy
                    </p>
                    <p className="text-sm text-[#ecfdf5]/80 leading-relaxed">
                      Photos remain in browser memory and are never stored on the server.
                    </p>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN (6/12): Live AI Vision Summary Verdict */}
              <div className="lg:col-span-6 flex flex-col">
                <div className="glass-panel-elevated rounded-2xl p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                  {/* State 1: Actively Running Real Gemini Vision API */}
                  {analyzingPhoto ? (
                    <div className="space-y-5 flex-1 flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="si-kicker">Live AI Vision · Processing</span>
                          <span className="text-xs font-semibold text-[#6ee7b7] border border-[#34d399]/32 bg-[#07120c] px-3 py-1 rounded-lg">
                            Non-diagnostic
                          </span>
                        </div>

                        <InlineSnakeProgressTrack
                          active={analyzingPhoto}
                          statusMessage={
                            analysisStage ||
                            "Analysing broad visible colours, patterns & setting..."
                          }
                          subtitle="Waiting for real Gemini vision response — never invents certainty or completes early."
                        />

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="font-mono text-xs text-[#a7f3d0]/85">
                            {photoMeta
                              ? `Compressed upload: ${formatFileSize(photoMeta.sizeBytes)} (${photoMeta.preprocessingMs} ms prep)`
                              : "Preparing upload..."}
                          </span>
                          <button
                            type="button"
                            onClick={cancelPhotoAnalysis}
                            className="min-h-[40px] px-4 py-1.5 rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 hover:bg-[#ef4444]/20 text-sm font-semibold text-[#fecaca] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>

                      <div className="surface-triage-amber rounded-xl p-4 text-base text-[#fde68a] leading-relaxed">
                        <strong className="text-[#fbbf24]">Safety first: </strong>
                        never approach, handle, catch, or step closer to photograph any snake. If someone may have been bitten, call 108 or 112 immediately.
                      </div>
                    </div>
                  ) : photoApiError ? (
                    /* State 2: Real API Error */
                    <div className="space-y-5 flex-1 flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="si-kicker">AI Vision Readout</span>
                          <span className="text-xs font-semibold text-[#fca5a5] border border-[#ef4444]/35 bg-[#ef4444]/12 px-3 py-1 rounded-lg">
                            Service unavailable
                          </span>
                        </div>

                        <div
                          className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-4 text-sm sm:text-base text-[#fecaca] leading-relaxed"
                          role="alert"
                        >
                          {photoApiError}
                        </div>

                        <div className="rounded-xl border border-[#34d399]/18 bg-[#040a07]/75 p-4 space-y-2">
                          <p className="text-sm font-semibold text-[#34d399]">
                            Recommended Next Steps
                          </p>
                          <p className="text-base text-[#ecfdf5]/86 leading-relaxed">
                            You can retry AI analysis or use the guided observation fields below to compare broad visual traits safely without waiting.
                          </p>
                        </div>
                      </div>

                      <div className="space-y-3 pt-2">
                        <div className="surface-triage-amber rounded-xl p-4 text-base text-[#fde68a] leading-relaxed">
                          <strong className="text-[#fbbf24]">Safety guidance: </strong>
                          Maintain a safe distance and contact local wildlife rescue professionals if needed. For any suspected bite, seek emergency care immediately.
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => runExperimentalPhotoAnalysis(true)}
                            className="min-h-[46px] px-4 py-2 rounded-xl border border-[#34d399]/30 bg-[#0b1a12] hover:bg-[#10261b] text-sm font-semibold text-[#ecfdf5] cursor-pointer"
                          >
                            Retry Analysis
                          </button>
                          <button
                            type="button"
                            onClick={onOpenSos}
                            className="min-h-[46px] px-4 py-2 rounded-xl btn-sos-primary text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span>Bite protocol</span>
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : photoFeatures && visionClassification ? (
                    /* State 3 Hero Verdict (Spacious Primary Identification & Medical Summary beside Photo) */
                    <div className="space-y-5 flex-1 flex flex-col justify-between animate-panel-enter">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <span className="si-kicker">AI Vision Verdict</span>
                          <span
                            className={`text-xs sm:text-sm font-bold tracking-wide px-3.5 py-1.5 rounded-lg border ${visionClassification.badgeClass}`}
                          >
                            {visionClassification.badgeText}
                          </span>
                        </div>

                        {visionClassification.status === "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION" &&
                        topVisionCandidate ? (
                          <div className="rounded-2xl border border-[#34d399]/45 bg-gradient-to-br from-[#10b981]/15 via-[#071b12]/95 to-[#06100b]/95 p-5 sm:p-6 shadow-[0_12px_36px_rgba(16,185,129,0.12)] space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center rounded-full border border-[#34d399]/45 bg-[#10b981]/16 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#a7f3d0]">
                                Possible catalog match
                              </span>
                              <span className="text-xs font-semibold text-[#fbbf24]">
                                Not an expert-confirmed identification
                              </span>
                            </div>
                            <p className="text-sm sm:text-base font-medium text-[#fcd34d] leading-relaxed">
                              {visionClassification.subtitle}
                            </p>
                            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#ecfdf5] leading-[1.08]">
                              {topVisionCandidate.commonName}
                            </h2>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center rounded-lg border border-[#34d399]/35 bg-[#03110a]/80 px-3 py-1.5 font-mono text-sm sm:text-base italic font-semibold text-[#6ee7b7]">
                                {topVisionCandidate.scientificName}
                              </span>
                              {topVisionCandidate.family && (
                                <span className="text-xs sm:text-sm font-semibold text-[#a7f3d0]/80">
                                  {topVisionCandidate.family}
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className={`rounded-2xl border p-5 sm:p-6 space-y-3 ${
                            visionClassification.status === "SNAKE_DETECTED_NO_INDIAN_MATCH"
                              ? "border-[#38bdf8]/45 bg-gradient-to-br from-[#0891b2]/12 via-[#071722]/95 to-[#06100b]/95"
                              : "border-[#f59e0b]/40 bg-gradient-to-br from-[#f59e0b]/10 via-[#17140a]/95 to-[#06100b]/95"
                          }`}>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                                visionClassification.status === "SNAKE_DETECTED_NO_INDIAN_MATCH"
                                  ? "border-[#38bdf8]/45 bg-[#0891b2]/14 text-[#7dd3fc]"
                                  : "border-[#f59e0b]/45 bg-[#f59e0b]/12 text-[#fcd34d]"
                              }`}>
                                {visionClassification.status === "SNAKE_DETECTED_NO_INDIAN_MATCH"
                                  ? "No species name assigned"
                                  : visionClassification.status === "SNAKE_DETECTED_SPECIES_UNCERTAIN"
                                    ? "Species remains uncertain"
                                    : visionClassification.status === "NO_SNAKE_DETECTED"
                                      ? "No snake detected"
                                      : visionClassification.status === "IMAGE_TOO_UNCLEAR"
                                        ? "Image too unclear"
                                        : "No confirmed identification"}
                              </span>
                              {photoFeatures.broadVisualGroupCue && (
                                <span className="inline-flex items-center rounded-full border border-[#fbbf24]/45 bg-[#f59e0b]/10 px-3 py-1 text-xs font-bold text-[#fde68a]">
                                  Broad cue · unconfirmed
                                </span>
                              )}
                            </div>
                            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#ecfdf5] leading-tight">
                              {visionClassification.heading}
                            </h2>
                            {photoFeatures.broadVisualGroupCue && (
                              <div className="rounded-xl border border-[#fbbf24]/30 bg-[#f59e0b]/8 px-4 py-3 space-y-1">
                                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#fbbf24]">
                                  Broad visual-group cue · not a species identification
                                </p>
                                <p className="font-display text-xl sm:text-2xl font-bold text-[#fde68a]">
                                  {photoFeatures.broadVisualGroupCue}
                                </p>
                                <p className="text-sm text-[#fef3c7]/80 leading-relaxed">
                                  This is an unconfirmed description of broad visible morphology only. It does not establish the snake's species, geographic origin, venom status, or treatment.
                                </p>
                              </div>
                            )}
                            <p className="text-base text-[#ecfdf5]/90 leading-relaxed">
                              {visionClassification.subtitle}
                            </p>
                          </div>
                        )}

                        {/* Immediate Medical Significance & Venom Guidance */}
                        {topVisionCandidate ? (
                          <div
                            className={`rounded-2xl p-4 sm:p-5 border space-y-2 ${
                              topVisionCandidate.medicalSignificance === "NON_VENOMOUS"
                                ? "bg-[#10b981]/14 border-[#34d399]/35 text-[#d1fae5]"
                                : "bg-[#ef4444]/15 border-[#ef4444]/45 text-[#fecaca]"
                            }`}
                          >
                            <p className="font-display text-base sm:text-lg font-bold">
                              Medical Significance:{" "}
                              {(topVisionCandidate.medicalSignificance || "CAUTION").replace(
                                /_/g,
                                " "
                              )}
                            </p>
                            {topVisionCandidate.venomWarning && (
                              <p className="text-base leading-relaxed">
                                {topVisionCandidate.venomWarning}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="surface-triage-amber rounded-2xl p-4 sm:p-5 text-base text-[#fde68a] leading-relaxed">
                            <strong className="text-[#fbbf24]">Safety guidance: </strong>
                            {visionClassification.status === "SNAKE_DETECTED_NO_INDIAN_MATCH"
                              ? "Treat any unidentified or non-Indian snake as potentially venomous. Never approach or handle it, and seek emergency hospital care immediately for any bite."
                              : experimentalDisclaimer ||
                                "Never assume any snake is harmless or approach closely based on an app readout. For any suspected bite, call 108 or 112 immediately."}
                          </div>
                        )}

                        <div className="rounded-xl border border-[#34d399]/18 bg-[#040a07]/72 p-4 space-y-1.5">
                          <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#6ee7b7]">
                            Visible Frame Summary
                          </p>
                          <p className="text-base text-[#ecfdf5]/90 leading-relaxed">
                            {photoFeatures.observationalSummary}
                          </p>
                        </div>
                      </div>

                      {/* Footer Attribution & Timings + Bottom Action Row */}
                      <div className="space-y-4 pt-3 border-t border-[#34d399]/14">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#ecfdf5]/72">
                          <span>
                            Source:{" "}
                            {photoMeta?.source === "camera"
                              ? "live camera"
                              : "uploaded photo"}{" "}
                            · No certainty scores invented
                          </span>
                          {clientTimings && (
                            <span className="font-mono tabular-nums text-[#a7f3d0]/85">
                              {clientTimings.cacheHit
                                ? `Cached (${clientTimings.preprocessingMs} ms prep)`
                                : `Prep ${clientTimings.preprocessingMs} ms · API ${clientTimings.geminiApiMs ?? clientTimings.roundTripMs} ms · Total ${clientTimings.preprocessingMs + clientTimings.roundTripMs} ms`}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {topVisionCandidate ? (
                            <button
                              type="button"
                              onClick={() =>
                                openVisionCandidateDossier(topVisionCandidate)
                              }
                              className="min-h-[46px] px-4 py-2 rounded-xl border border-[#34d399]/38 bg-[#0b1a12] hover:bg-[#10261b] text-sm font-semibold text-[#a7f3d0] inline-flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <span>Open top dossier</span>
                              <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="min-h-[46px] px-4 py-2 rounded-xl border border-[#34d399]/18 bg-[#07120c]/70 text-sm font-medium text-[#ecfdf5]/50 cursor-not-allowed"
                            >
                              No dossier match
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={onOpenSos}
                            className="min-h-[46px] px-4 py-2 rounded-xl btn-sos-primary text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span>Bite protocol</span>
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : photoPreviewUrl ? (
                    /* State 4: Photo Loaded, Ready for User to Trigger Gemini Analysis */
                    <div className="space-y-5 flex-1 flex flex-col justify-between animate-panel-enter">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="si-kicker">Live AI Vision · Ready</span>
                          <span className="text-xs font-semibold text-[#6ee7b7] border border-[#34d399]/32 bg-[#07120c] px-3 py-1 rounded-lg">
                            Photo loaded
                          </span>
                        </div>

                        <div className="rounded-2xl border border-[#34d399]/20 bg-[#040a07]/75 p-5 sm:p-6 space-y-3.5">
                          <span className="w-12 h-12 rounded-xl bg-[#0b1a12] border border-[#34d399]/30 flex items-center justify-center text-[#34d399]">
                            <ScanLine className="w-6 h-6" aria-hidden="true" />
                          </span>
                          <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
                            Ready for cautious visual analysis
                          </h2>
                          <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
                            Select <strong>Run AI Visual Analysis</strong> to inspect visible colours, patterns, setting, and cautious catalog matches using the vision model. No certainty percentages are generated.
                          </p>
                          <button
                            type="button"
                            onClick={() => runExperimentalPhotoAnalysis(false)}
                            className="w-full min-h-[48px] px-5 py-3 rounded-xl btn-scanner-primary text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Run AI Visual Analysis</span>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="surface-triage-amber rounded-xl p-4 text-base text-[#fde68a] leading-relaxed">
                          <strong className="text-[#fbbf24]">Safety first: </strong>
                          never approach, handle, catch, or provoke any snake. If someone was bitten, seek emergency care immediately.
                        </div>
                        <button
                          type="button"
                          onClick={onOpenSos}
                          className="w-full min-h-[46px] px-4 py-2 rounded-xl btn-sos-primary text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>Bite protocol</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* State 5: Waiting for Photo */
                    <div className="space-y-5 flex-1 flex flex-col justify-between">
                      <div className="space-y-4">
                        <span className="si-kicker block">Live AI Vision</span>

                        <div className="rounded-2xl border border-[#34d399]/18 bg-[#040a07]/75 p-5 sm:p-6 space-y-3.5">
                          <span className="w-12 h-12 rounded-xl bg-[#0b1a12] border border-[#38bdf8]/30 flex items-center justify-center text-[#38bdf8]">
                            <ScanLine className="w-6 h-6" aria-hidden="true" />
                          </span>
                          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5]">
                            Waiting for a photo
                          </h2>
                          <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
                            Upload a field image or capture one with the live camera. The vision model inspects the frame and returns possible species matches, visible field evidence, and identification limitations.
                          </p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="surface-triage-amber rounded-xl p-4 text-base text-[#fde68a] leading-relaxed">
                          <strong className="text-[#fbbf24]">Safety first: </strong>
                          never approach, handle, catch, or provoke any snake. If bitten, call 108 or 112 immediately — do not wait for an app result.
                        </div>
                        <button
                          type="button"
                          onClick={onOpenSos}
                          className="w-full min-h-[46px] px-4 py-2 rounded-xl btn-sos-primary text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>Bite protocol</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Full-Width Structured AI Vision Breakdown (Never Squeezed Into Narrow Columns) */}
            {photoFeatures && !analyzingPhoto && (
              <div className="space-y-6 animate-panel-enter">
                {/* 1. Possible Species Matches */}
                <section className="glass-panel-elevated rounded-2xl p-6 sm:p-7 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#34d399]/14">
                    <div>
                      <p className="si-kicker">Catalog Candidates</p>
                      <h2 className="font-display text-2xl font-bold text-[#ecfdf5] mt-1">
                        Possible Species Matches
                      </h2>
                    </div>
                    <span className="text-sm font-medium text-[#ecfdf5]/75">
                      No invented certainty percentages
                    </span>
                  </div>

                  {visionClassification?.status === "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION" &&
                  photoFeatures.possibleCandidates &&
                  photoFeatures.possibleCandidates.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                      {photoFeatures.possibleCandidates.map((cand, idx) => {
                        const sig = cand.medicalSignificance || "";
                        const sigClass =
                          sig === "NON_VENOMOUS"
                            ? "border-[#34d399]/35 bg-[#10b981]/12 text-[#6ee7b7]"
                            : sig === "MILDLY_VENOMOUS"
                              ? "border-[#f59e0b]/40 bg-[#f59e0b]/12 text-[#fcd34d]"
                              : sig.startsWith("VENOMOUS")
                                ? "border-[#ef4444]/45 bg-[#ef4444]/14 text-[#fda4af]"
                                : "border-[#f59e0b]/35 bg-[#f59e0b]/10 text-[#fde68a]";
                        const sigLabel = sig
                          ? sig.replace(/_/g, " ")
                          : "CAUTION";
                        return (
                          <article
                            key={`${cand.collection}-${cand.recordId}`}
                            className="rounded-2xl bg-[#07120c]/92 border border-[#34d399]/24 p-5 sm:p-6 flex flex-col justify-between gap-4"
                          >
                            <div className="space-y-4">
                              <SpeciesCardThumbnail
                                scientificName={cand.scientificName}
                                commonName={cand.commonName}
                                variant="wide"
                              />

                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-bold uppercase tracking-wide text-[#fbbf24]">
                                    Possible match #{idx + 1} ·{" "}
                                    {cand.collection === "field_guide"
                                      ? "Field Guide"
                                      : "Curated Core"}
                                  </span>
                                  <span
                                    className={`text-xs font-bold uppercase px-2 py-0.5 rounded-md border ${sigClass}`}
                                  >
                                    {sigLabel}
                                  </span>
                                </div>
                                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5]">
                                  {cand.commonName}
                                </h3>
                                <p className="font-mono text-sm sm:text-base italic text-[#34d399]">
                                  {cand.scientificName}
                                  {cand.family ? ` · ${cand.family}` : ""}
                                </p>
                              </div>

                              {cand.venomWarning && (
                                <p className="text-base text-[#fecaca] bg-[#ef4444]/12 border border-[#ef4444]/28 rounded-xl p-3.5 leading-relaxed">
                                  {cand.venomWarning}
                                </p>
                              )}

                              <ul className="space-y-2 text-base text-[#ecfdf5]/88">
                                {cand.supportingVisibleFeatures.map((feat) => (
                                  <li key={feat} className="flex items-start gap-2">
                                    <CheckCircle2
                                      className="w-4 h-4 text-[#34d399] shrink-0 mt-1"
                                      aria-hidden="true"
                                    />
                                    <span>{feat}</span>
                                  </li>
                                ))}
                              </ul>

                              {(cand.habitatSummary || cand.distributionSummary) && (
                                <p className="text-base text-[#ecfdf5]/82 leading-relaxed pt-2 border-t border-[#34d399]/12">
                                  {cand.habitatSummary ? `Habitat: ${cand.habitatSummary}` : ""}
                                  {cand.habitatSummary && cand.distributionSummary
                                    ? " · "
                                    : ""}
                                  {cand.distributionSummary
                                    ? `Range: ${cand.distributionSummary}`
                                    : ""}
                                </p>
                              )}

                              {cand.similarLookingAlternatives.length > 0 && (
                                <p className="text-base text-[#ecfdf5]/84">
                                  <span className="font-semibold text-[#fbbf24]">
                                    Look-alikes:{" "}
                                  </span>
                                  {cand.similarLookingAlternatives.join(", ")}
                                </p>
                              )}

                              <p className="text-base text-[#ecfdf5]/78 italic leading-relaxed">
                                {cand.cautionNote}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => openVisionCandidateDossier(cand)}
                              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <span>Open Species Dossier</span>
                              <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#34d399]/18 bg-[#07120c]/85 p-5 space-y-2">
                      <p className="text-base font-semibold text-[#ecfdf5]">
                        {visionClassification?.heading}
                      </p>
                      <p className="text-base text-[#fde68a] leading-relaxed">
                        {visionClassification?.emptyMatchesText ||
                          "No Indian catalog species match could be reliably assigned from this image."}
                      </p>
                    </div>
                  )}
                </section>

                {/* 2. Visible Field Evidence + Identification Limitations Side-by-Side */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <section className="glass-panel rounded-2xl p-6 space-y-4">
                    <div className="flex items-center gap-2 text-base font-bold text-[#34d399]">
                      <Eye className="w-5 h-5" aria-hidden="true" />
                      <span>Visible Field Evidence</span>
                    </div>
                    <p className="text-base text-[#ecfdf5]/90 leading-relaxed">
                      {photoFeatures.observationalSummary}
                    </p>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#34d399]/14 text-sm sm:text-base">
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-[#a7f3d0]/75">
                          Visible Colours
                        </dt>
                        <dd className="font-medium text-[#ecfdf5] mt-0.5">
                          {photoFeatures.visibleColours.join(", ") || "Unclear"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-[#a7f3d0]/75">
                          Visible Patterns
                        </dt>
                        <dd className="font-medium text-[#ecfdf5] mt-0.5">
                          {photoFeatures.visiblePatterns.join(", ") || "Unclear"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-[#a7f3d0]/75">
                          Visible Setting
                        </dt>
                        <dd className="font-medium text-[#ecfdf5] mt-0.5">
                          {photoFeatures.visibleSetting}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-[#a7f3d0]/75">
                          Apparent Build
                        </dt>
                        <dd className="font-medium text-[#ecfdf5] mt-0.5">
                          {photoFeatures.apparentBuild}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <section className="glass-panel rounded-2xl border-[#f59e0b]/28 p-6 space-y-4">
                    <div className="flex items-center gap-2 text-base font-bold text-[#fbbf24]">
                      <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                      <span>Identification Limitations</span>
                    </div>
                    <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
                      {photoFeatures.limitationsNote}
                    </p>
                    {photoFeatures.insufficientReason && (
                      <p className="text-base text-[#fde68a] leading-relaxed">
                        {photoFeatures.insufficientReason}
                      </p>
                    )}
                    {photoFeatures.similarLookingAlternatives &&
                      photoFeatures.similarLookingAlternatives.length > 0 && (
                        <p className="text-base text-[#ecfdf5]/86 leading-relaxed pt-2 border-t border-[#f59e0b]/18">
                          <span className="font-semibold text-[#fbbf24]">
                            Look-alike caution:{" "}
                          </span>
                          {photoFeatures.similarLookingAlternatives.join(", ")}
                        </p>
                      )}
                  </section>
                </div>

                {/* 3. Recommended Next Steps & Critical Safety Protocol */}
                <section className="glass-panel rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-2 text-base font-bold text-[#34d399]">
                    <ListChecks className="w-5 h-5" aria-hidden="true" />
                    <span>Recommended Next Steps &amp; Safety Guidance</span>
                  </div>
                  <ul className="space-y-2.5 text-base text-[#ecfdf5]/88 leading-relaxed list-disc pl-5">
                    <li>
                      Keep a safe distance (2–3 metres or more) and keep children and pets well clear; never try to catch or handle the snake.
                    </li>
                    <li>
                      {!photoFeatures.snakeVisible
                        ? "Do not step closer for another photo; if you witnessed a snake from afar, use the Guided Form below or contact local wildlife rescue."
                        : "Consult a qualified local herpetologist or State Forest Department wildlife rescue team to confirm regional look-alikes."}
                    </li>
                    <li>
                      For any suspected bite or venom exposure, use the emergency Bite Protocol immediately or call 108 / 112.
                    </li>
                  </ul>
                  <div className="surface-triage-amber rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-sm sm:text-base text-[#fde68a]">
                    <span>
                      <strong className="text-[#fbbf24]">Reminder: </strong>
                      {experimentalDisclaimer ||
                        "Never assume any snake is safe to approach or handle based on an app readout."}
                    </span>
                    <button
                      type="button"
                      onClick={onOpenSos}
                      className="shrink-0 min-h-[44px] px-4 py-2 rounded-xl btn-sos-primary text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <span>Open Bite Protocol</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </section>
              </div>
            )}
          </div>
        )}

        {/* Guided Safe-Distance Observation Fields */}
        {form.pathMode !== "photo_only" && (
          <div className="space-y-6">
            {/* Location */}
            <section className="glass-panel rounded-2xl p-6 space-y-4">
              <div>
                <p className="si-kicker">Step 01 · Geographic Context</p>
                <h2 className="font-display text-2xl font-bold text-[#ecfdf5] mt-1">
                  Sighting Location (State &amp; District)
                </h2>
                <p className="text-base text-[#ecfdf5]/80 mt-1">
                  Select a state to see common district suggestions, or type any district or locality freely.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="id-state"
                    className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                  >
                    State / Union Territory
                  </label>
                  <select
                    id="id-state"
                    value={form.state}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        state: e.target.value,
                        district: "",
                      }))
                    }
                    className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5]"
                  >
                    <option value="">Not sure / Skip state</option>
                    {INDIAN_STATES_AND_UTS.map((stateName) => (
                      <option key={stateName} value={stateName}>
                        {stateName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="id-district"
                    className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                  >
                    District / Area (optional)
                  </label>
                  <input
                    id="id-district"
                    type="text"
                    list="id-district-suggestions"
                    value={form.district}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, district: e.target.value }))
                    }
                    placeholder={
                      districtSuggestions.length > 0
                        ? `e.g., ${districtSuggestions.slice(0, 2).join(", ")}`
                        : "e.g., Wayanad, Pune, or leave blank"
                    }
                    className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5] placeholder:text-[#ecfdf5]/45"
                  />
                  <datalist id="id-district-suggestions">
                    {districtSuggestions.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </div>
              </div>
            </section>

            {/* Physical Appearance */}
            <section className="glass-panel rounded-2xl p-6 space-y-6">
              <div>
                <p className="si-kicker">Step 02 · Distant Visual Traits</p>
                <h2 className="font-display text-2xl font-bold text-[#ecfdf5] mt-1">
                  Physical Appearance (Safe Distance Only)
                </h2>
                <p className="text-base text-[#ecfdf5]/80 mt-1">
                  Answer only from what you already saw from afar. Choose “Not sure” whenever details were unclear — never inspect closely.
                </p>
              </div>

              <div className="max-w-md">
                <label
                  htmlFor="id-size"
                  className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                >
                  Approximate Size Category (rough visual estimate)
                </label>
                <select
                  id="id-size"
                  value={form.sizeCategory}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, sizeCategory: e.target.value }))
                  }
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5]"
                >
                  {SIZE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Visible Colours */}
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-semibold text-[#a7f3d0]">
                  Visible Colours (select all that apply, or “Not sure”)
                </legend>
                <div className="flex flex-wrap gap-2.5">
                  {COLOUR_OPTIONS.map((col) => {
                    const selected = form.visibleColours.includes(col);
                    return (
                      <button
                        key={col}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleMultiOption("visibleColours", col)}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                          selected
                            ? "bg-[#10b981] text-[#040a07] border-[#34d399]"
                            : "bg-[#07120c] text-[#ecfdf5]/88 border-[#34d399]/22 hover:border-[#34d399]/50"
                        }`}
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Visible Patterns */}
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-semibold text-[#a7f3d0]">
                  Visible Overall Pattern (from a safe distance — do not inspect scales closely)
                </legend>
                <div className="flex flex-wrap gap-2.5">
                  {PATTERN_OPTIONS.map((pat) => {
                    const selected = form.visiblePatterns.includes(pat);
                    return (
                      <button
                        key={pat}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleMultiOption("visiblePatterns", pat)}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                          selected
                            ? "bg-[#10b981] text-[#040a07] border-[#34d399]"
                            : "bg-[#07120c] text-[#ecfdf5]/88 border-[#34d399]/22 hover:border-[#34d399]/50"
                        }`}
                      >
                        {pat}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </section>

            {/* Quick Identification Questions */}
            <section className="glass-panel rounded-2xl p-6 space-y-5">
              <div>
                <p className="si-kicker">Step 03 · Habitat &amp; Activity</p>
                <h2 className="font-display text-2xl font-bold text-[#ecfdf5] mt-1">
                  Quick Identification Questions
                </h2>
                <p className="text-base text-[#ecfdf5]/80 mt-1">
                  Broad surroundings and timing help narrow possible candidates without approaching the snake.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="id-habitat"
                    className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                  >
                    Habitat / Setting
                  </label>
                  <select
                    id="id-habitat"
                    value={form.habitat}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, habitat: e.target.value }))
                    }
                    className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5]"
                  >
                    {HABITAT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="id-where"
                    className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                  >
                    Where the snake was seen
                  </label>
                  <select
                    id="id-where"
                    value={form.whereSeen}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, whereSeen: e.target.value }))
                    }
                    className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5]"
                  >
                    {WHERE_SEEN_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="id-time"
                    className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                  >
                    Time of Sighting
                  </label>
                  <select
                    id="id-time"
                    value={form.timeOfSighting}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        timeOfSighting: e.target.value,
                      }))
                    }
                    className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5]"
                  >
                    {TIME_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          </div>
        )}

        {submitValidationError && (
          <div
            className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-4 text-sm sm:text-base text-[#fecaca]"
            role="alert"
          >
            {submitValidationError}
          </div>
        )}

        {/* Submit & Reset Actions */}
        <div className="flex flex-wrap items-center gap-3.5">
          <button
            type="submit"
            disabled={analyzingPhoto}
            className="min-h-[50px] px-6 py-3 rounded-xl bg-[#10b981] hover:bg-[#34d399] disabled:opacity-60 text-[#040a07] text-base font-bold inline-flex items-center gap-2.5 cursor-pointer transition-all whitespace-nowrap emerald-glow"
          >
            <Compass className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              {analyzingPhoto
                ? "Analysing photo features..."
                : "Submit Observation & Compare"}
            </span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[50px] px-5 py-3 rounded-xl border border-[#34d399]/28 bg-[#0b1a12] hover:bg-[#10261b] text-[#ecfdf5] text-base font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Clear Form</span>
          </button>
        </div>
      </form>

      {/* Catalog Comparison Outcome (Guided + Photo Synthesis) */}
      {hasSubmitted && matchResult && (
        <section
          ref={resultsRef}
          className="glass-panel-elevated rounded-2xl p-6 sm:p-8 space-y-6 scroll-mt-24 animate-panel-enter"
          aria-live="polite"
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-[#34d399]/16">
            <div className="space-y-2">
              <span className="inline-block text-xs sm:text-sm font-semibold uppercase tracking-wide px-3 py-1 rounded-lg border border-[#f59e0b]/40 bg-[#f59e0b]/12 text-[#fcd34d]">
                {matchResult.insufficientReason
                  ? visionClassification?.badgeText || "SNAKE DETECTED — SPECIES UNCERTAIN"
                  : "SNAKE DETECTED — POSSIBLE IDENTIFICATION"}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5]">
                Catalog Comparison Outcome
              </h2>
              <p className="text-base text-[#ecfdf5]/82 leading-relaxed">
                Compared against{" "}
                <span className="font-mono tabular-nums font-semibold text-[#34d399]">
                  {matchResult.eligibleRecordCount}
                </span>{" "}
                eligible {demoMode ? "verified or Demo Mode sample" : "verified"} species records. Identification is never certain and no confidence scores or safety claims are generated.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSos}
              className="self-start shrink-0 min-h-[44px] px-4 py-2 rounded-xl btn-sos-primary text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>Bite protocol</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {demoMode && matchResult.candidates.some((c) => c.isDemoMatch) && (
            <div className="rounded-xl bg-[#f59e0b]/14 border border-[#f59e0b]/40 p-4 text-base text-[#ecfdf5]/92 leading-relaxed">
              <span className="font-bold text-[#fbbf24]">
                DEMONSTRATION RESULTS — FICTIONAL SAMPLE DATA:{" "}
              </span>
              The matches below use Demo Mode placeholder profiles to demonstrate how observation matching works. Do not use demonstration results for real-world identification or medical decisions.
            </div>
          )}

          {matchResult.insufficientReason ? (
            <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/22 p-6 space-y-4">
              <div className="flex items-start gap-3">
                <Info
                  className="w-5 h-5 text-[#34d399] shrink-0 mt-1"
                  aria-hidden="true"
                />
                <div className="space-y-2">
                  <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
                    {visionClassification?.heading ||
                      "Observation insufficient for safe species narrowing — ask a qualified local expert"}
                  </h3>
                  <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
                    {matchResult.insufficientReason}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                {!demoMode && (
                  <button
                    type="button"
                    onClick={() => {
                      onEnableDemoMode();
                    }}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold cursor-pointer whitespace-nowrap"
                  >
                    Turn On Demo Mode &amp; Compare Immediately
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {matchResult.candidates.map((candidate, idx) => (
                  <article
                    key={candidate.species.id}
                    className="group forest-glass-card rounded-2xl border border-[#34d399]/22 bg-[#07120c]/90 p-5 sm:p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-4">
                      <SpeciesCardThumbnail
                        scientificName={candidate.species.scientificName}
                        commonName={candidate.species.commonEnglishName}
                        recordPhotoMeta={{
                          imageUrl: candidate.species.imageUrl,
                          sourceUrl: candidate.species.sourceUrl,
                          creatorAttribution: candidate.species.creatorAttribution,
                          imageLicence: candidate.species.imageLicence,
                          verificationStatus: candidate.species.verificationStatus,
                        }}
                        variant="wide"
                      />

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-xs font-bold uppercase tracking-wide text-[#fbbf24]">
                            Possible match #{idx + 1} · Not confirmed
                          </p>
                          {candidate.species.medicalSignificance && (
                            <span
                              className={`text-xs font-bold uppercase px-2 py-0.5 rounded-md border ${
                                candidate.species.medicalSignificance === "NON_VENOMOUS"
                                  ? "border-[#34d399]/35 bg-[#10b981]/12 text-[#6ee7b7]"
                                  : candidate.species.medicalSignificance === "MILDLY_VENOMOUS"
                                    ? "border-[#f59e0b]/40 bg-[#f59e0b]/12 text-[#fcd34d]"
                                    : "border-[#ef4444]/45 bg-[#ef4444]/14 text-[#fda4af]"
                              }`}
                            >
                              {candidate.species.medicalSignificance.replace(/_/g, " ")}
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5]">
                          {candidate.species.commonEnglishName}
                        </h3>
                        <p className="font-mono text-sm italic text-[#34d399]">
                          {candidate.species.scientificName}
                          {candidate.species.family ? ` · ${candidate.species.family}` : ""}
                        </p>
                      </div>

                      {candidate.species.venomWarning && (
                        <p className="text-base text-[#fecaca] bg-[#ef4444]/12 border border-[#ef4444]/28 rounded-xl p-3.5 leading-relaxed">
                          {candidate.species.venomWarning}
                        </p>
                      )}

                      {candidate.isDemoMatch && (
                        <p className="text-xs font-semibold text-[#fbbf24] bg-[#f59e0b]/12 border border-[#f59e0b]/35 rounded-lg px-3 py-2">
                          DEMO RESULT — Fictional sample record (not verified)
                        </p>
                      )}

                      <div className="space-y-2 pt-3 border-t border-[#34d399]/14">
                        <p className="text-sm font-semibold text-[#a7f3d0]">
                          Visible field evidence matching record:
                        </p>
                        <ul className="space-y-2 text-base text-[#ecfdf5]/90">
                          {candidate.matchedReasons.map((reason) => (
                            <li key={reason} className="flex items-start gap-2">
                              <CheckCircle2
                                className="w-4 h-4 text-[#34d399] shrink-0 mt-1"
                                aria-hidden="true"
                              />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {candidate.unmatchedOrUncertain.length > 0 && (
                        <div className="space-y-2 pt-3 border-t border-[#34d399]/14">
                          <p className="text-sm font-semibold text-[#ecfdf5]/80">
                            Identification limitations / not matched:
                          </p>
                          <ul className="space-y-1.5 text-base text-[#ecfdf5]/82">
                            {candidate.unmatchedOrUncertain.map((note) => (
                              <li key={note} className="flex items-start gap-2">
                                <MinusCircle
                                  className="w-4 h-4 text-[#f59e0b] shrink-0 mt-1"
                                  aria-hidden="true"
                                />
                                <span>{note}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenSpeciesDetail(candidate.species.id)}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <span>Open Species Dossier</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </article>
                ))}
              </div>

              <div className="surface-triage-amber rounded-xl p-5 text-base text-[#fde68a] leading-relaxed flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <span>
                  <strong className="text-[#fbbf24]">Safety guidance: </strong>
                  Multiple visually similar species occur across India. Even if a possible match appears above, identification is never certain—never assume a snake is safe or harmless. Keep a safe distance, consult a qualified local expert, and seek immediate medical care for any suspected bite.
                </span>
                <button
                  type="button"
                  onClick={onOpenSos}
                  className="shrink-0 min-h-[44px] px-4 py-2 rounded-xl btn-sos-primary text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Bite protocol</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Live Safe-Distance Browser Camera Capture Modal */}
      {cameraModalOpen && (
        <div
          className="fixed inset-0 z-[90] bg-[#040a07]/92 backdrop-blur-xl flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Safe-distance camera capture viewfinder"
          onClick={closeCameraModal}
        >
          <div
            className="w-full max-w-2xl rounded-3xl glass-panel-elevated overflow-hidden flex flex-col animate-panel-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#34d399]/16 bg-[#07120c]/90 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#34d399]">
                  Safe-Distance Camera Viewfinder
                </p>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#ecfdf5]">
                  Capture from a Safe Distance Only
                </h3>
              </div>
              <button
                type="button"
                onClick={closeCameraModal}
                aria-label="Close camera viewfinder"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[#34d399]/24 bg-[#0b1a12] hover:bg-[#10261b] text-[#ecfdf5] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3 bg-[#ef4444]/16 border-b border-[#ef4444]/30 text-sm text-[#fecaca] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#f87171] shrink-0" aria-hidden="true" />
              <span>
                Keep at least 2–3 metres away. Never step closer for a clearer photo; captured frames stay in browser memory only.
              </span>
            </div>

            <div className="relative bg-black aspect-[4/3] w-full flex items-center justify-center overflow-hidden">
              {cameraError ? (
                <div className="p-6 text-center space-y-4 max-w-md">
                  <p className="text-base text-[#fecaca] leading-relaxed">
                    {cameraError}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeCameraModal();
                      uploadInputRef.current?.click();
                    }}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold cursor-pointer"
                  >
                    Upload Existing Photo Instead
                  </button>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="w-full h-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 scanner-grid opacity-45" />
                  <span className="pointer-events-none absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-[#34d399]" />
                  <span className="pointer-events-none absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-[#34d399]" />
                  <span className="pointer-events-none absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-[#34d399]" />
                  <span className="pointer-events-none absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-[#34d399]" />
                  {!cameraReady && (
                    <div className="absolute inset-0 bg-[#040a07]/80 flex items-center justify-center">
                      <p className="text-sm font-mono text-[#34d399]">
                        Requesting camera viewfinder...
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="px-5 py-4 bg-[#07120c]/92 border-t border-[#34d399]/16 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  setCameraFacingMode((prev) =>
                    prev === "environment" ? "user" : "environment"
                  )
                }
                disabled={Boolean(cameraError)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#34d399]/26 bg-[#0b1a12] hover:bg-[#10261b] disabled:opacity-45 text-sm font-semibold text-[#ecfdf5] inline-flex items-center gap-2 cursor-pointer"
              >
                <SwitchCamera className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
                <span>
                  {cameraFacingMode === "environment"
                    ? "Rear Camera"
                    : "Front Camera"}
                </span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={closeCameraModal}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#34d399]/24 bg-[#0b1a12] hover:bg-[#10261b] text-sm font-semibold text-[#ecfdf5]/90 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCaptureCameraFrame}
                  disabled={!cameraReady || Boolean(cameraError)}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] disabled:opacity-45 text-[#040a07] text-sm font-bold inline-flex items-center gap-2 cursor-pointer emerald-glow"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span>Capture Photo</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
