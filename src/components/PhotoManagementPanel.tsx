import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  ImageOff,
  Loader2,
  Maximize2,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Square,
  Trash2,
} from "lucide-react";
import { FieldGuideSpeciesRecord, SpeciesRecord } from "../types";
import {
  PhotoReviewStatus,
  SpeciesPhotoItem,
} from "../utils/speciesPhotoService";
import {
  approveSpeciesPhotoCandidate,
  buildSpeciesPhotoInventory,
  checkSingleSpeciesPhotos,
  exportPhotoRegistryDataset,
  rejectSpeciesPhotoCandidate,
  unapproveSpeciesPhoto,
  usePhotoRegistry,
} from "../utils/speciesPhotoRegistry";
import { SnakeLogo, SpeciesPhotoLightbox } from "./BrandVisuals";

interface PhotoManagementPanelProps {
  starterSpecies: SpeciesRecord[];
  fieldGuideSpecies: FieldGuideSpeciesRecord[];
  adminToken?: string | null;
  onLogAudit?: (action: string, summary: string) => void;
}

function formatRetrievedDate(iso: string): string {
  if (!iso || iso === "Imported with record") return iso || "Not retrieved yet";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function PhotoManagementPanel({
  starterSpecies,
  fieldGuideSpecies,
  adminToken,
  onLogAudit,
}: PhotoManagementPanelProps) {
  const registry = usePhotoRegistry();

  const [statusFilter, setStatusFilter] = useState<"ALL" | PhotoReviewStatus>("ALL");
  const [collectionFilter, setCollectionFilter] = useState<
    "ALL" | "Starter" | "Field Guide"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [checkingKey, setCheckingKey] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: "info" | "success" | "warn";
    text: string;
  } | null>(null);

  // Explicit confirmation + cancellable batch state for "Refresh Missing Photos"
  const [confirmRefreshOpen, setConfirmRefreshOpen] = useState(false);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    done: number;
    total: number;
    currentName: string;
    candidatesFound: number;
  } | null>(null);
  const batchCancelRef = useRef(false);

  const [lightboxState, setLightboxState] = useState<{
    photo: SpeciesPhotoItem;
    commonName: string;
    scientificName: string;
  } | null>(null);

  const { items: inventoryItems, summary } = useMemo(
    () => buildSpeciesPhotoInventory(starterSpecies, fieldGuideSpecies, registry),
    [starterSpecies, fieldGuideSpecies, registry]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inventoryItems.filter((item) => {
      if (statusFilter !== "ALL" && item.entry.reviewStatus !== statusFilter) {
        return false;
      }
      if (
        collectionFilter !== "ALL" &&
        !item.collections.includes(collectionFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.commonName.toLowerCase().includes(q) ||
        item.scientificName.toLowerCase().includes(q)
      );
    });
  }, [inventoryItems, statusFilter, collectionFilter, searchQuery]);

  const handleCheckOneSpecies = async (scientificName: string, key: string) => {
    setCheckingKey(key);
    setFeedbackBanner(null);
    try {
      const res = await checkSingleSpeciesPhotos(scientificName);
      if (res.status === "offline") {
        setFeedbackBanner({
          tone: "warn",
          text: `Offline or network unreachable while checking ${scientificName}. Existing records were not modified.`,
        });
      } else if (res.newCandidateCount > 0) {
        setFeedbackBanner({
          tone: "success",
          text: `Retrieved ${res.newCandidateCount} new candidate photograph(s) for ${scientificName} from Wikimedia Commons / GBIF / iNaturalist. Marked CANDIDATE_UNREVIEWED (never auto-approved).`,
        });
        onLogAudit?.(
          "Single-Species Photo Check",
          `Retrieved ${res.newCandidateCount} candidate photo(s) for ${scientificName} as CANDIDATE_UNREVIEWED.`
        );
      } else {
        setFeedbackBanner({
          tone: "info",
          text: `Checked Wikimedia Commons, GBIF, and iNaturalist for exact match "${scientificName}". No new suitably licenced photographs found; placeholder retained.`,
        });
      }
    } finally {
      setCheckingKey(null);
    }
  };

  const handleRunRefreshMissing = async () => {
    const missingTargets = inventoryItems.filter(
      (item) =>
        item.entry.reviewStatus === "PHOTO_PENDING" && !item.entry.approvedPhoto
    );
    if (missingTargets.length === 0) {
      setConfirmRefreshOpen(false);
      setFeedbackBanner({
        tone: "info",
        text: "No species are currently in PHOTO_PENDING status. All existing approved and candidate photos remain intact.",
      });
      return;
    }

    setConfirmRefreshOpen(false);
    setBatchRunning(true);
    batchCancelRef.current = false;
    setFeedbackBanner(null);

    let processed = 0;
    let totalFound = 0;

    for (const target of missingTargets) {
      if (batchCancelRef.current) break;
      setBatchProgress({
        done: processed,
        total: missingTargets.length,
        currentName: target.scientificName,
        candidatesFound: totalFound,
      });

      const res = await checkSingleSpeciesPhotos(target.scientificName);
      processed += 1;
      totalFound += res.newCandidateCount;

      setBatchProgress({
        done: processed,
        total: missingTargets.length,
        currentName: target.scientificName,
        candidatesFound: totalFound,
      });
    }

    const wasCancelled = batchCancelRef.current;
    setBatchRunning(false);
    setBatchProgress(null);

    const summaryMsg = wasCancelled
      ? `Refresh Missing Photos stopped after ${processed} of ${missingTargets.length} species (${totalFound} candidate photos added as CANDIDATE_UNREVIEWED). All approved photos remained untouched.`
      : `Refresh Missing Photos completed for ${processed} missing species: added ${totalFound} candidate photograph(s) marked CANDIDATE_UNREVIEWED for manual review. Zero approved photos were altered.`;

    setFeedbackBanner({
      tone: wasCancelled ? "warn" : "success",
      text: summaryMsg,
    });
    onLogAudit?.("Refresh Missing Photos", summaryMsg);
  };

  const postServerPhotoReview = async (payload: {
    action: "approve" | "unapprove" | "reject";
    scientificName: string;
    photo?: SpeciesPhotoItem;
    candidateId?: string;
  }): Promise<boolean> => {
    if (!adminToken) {
      setFeedbackBanner({
        tone: "warn",
        text: "Administrator session token is missing or expired. Sign in again before modifying photo approvals.",
      });
      return false;
    }
    try {
      const resp = await fetch("/api/admin/photo-review", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) {
        const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
        setFeedbackBanner({
          tone: "warn",
          text:
            errBody.error ||
            `Server rejected photo review action (HTTP ${resp.status}). Please re-authenticate as administrator.`,
        });
        return false;
      }
      return true;
    } catch {
      setFeedbackBanner({
        tone: "warn",
        text: "Could not reach the backend admin service to verify photo review changes.",
      });
      return false;
    }
  };

  const handleApprove = async (scientificName: string, photo: SpeciesPhotoItem) => {
    const ok = await postServerPhotoReview({
      action: "approve",
      scientificName,
      photo,
    });
    if (!ok) return;

    approveSpeciesPhotoCandidate(scientificName, photo.id);
    setFeedbackBanner({
      tone: "success",
      text: `Approved ${photo.originalSource} photograph by ${photo.photographerObserver} for ${scientificName} (status set to PHOTO_APPROVED). This image is now retained and will never be silently replaced.`,
    });
    onLogAudit?.(
      "Species Photo Approved",
      `Explicitly approved ${photo.originalSource} photo (${photo.imageLicence}) for ${scientificName}.`
    );
  };

  const handleUnapprove = async (scientificName: string) => {
    const ok = await postServerPhotoReview({
      action: "unapprove",
      scientificName,
    });
    if (!ok) return;

    unapproveSpeciesPhoto(scientificName);
    setFeedbackBanner({
      tone: "info",
      text: `Moved approved photograph for ${scientificName} back to CANDIDATE_UNREVIEWED for re-review.`,
    });
    onLogAudit?.(
      "Species Photo Returned to Review",
      `Moved approved photo for ${scientificName} back to CANDIDATE_UNREVIEWED.`
    );
  };

  const handleReject = async (scientificName: string, photo: SpeciesPhotoItem) => {
    const ok = await postServerPhotoReview({
      action: "reject",
      scientificName,
      candidateId: photo.id,
    });
    if (!ok) return;

    rejectSpeciesPhotoCandidate(scientificName, photo.id);
    setFeedbackBanner({
      tone: "info",
      text: `Removed candidate photograph from ${scientificName}. Existing approved photos (if any) were unaffected.`,
    });
  };

  const statusBadgeClass = (status: PhotoReviewStatus) => {
    if (status === "PHOTO_APPROVED") {
      return "bg-[#10b981]/18 text-[#34d399] border-[#34d399]/40";
    }
    if (status === "CANDIDATE_UNREVIEWED") {
      return "bg-[#f59e0b]/18 text-[#fbbf24] border-[#f59e0b]/45";
    }
    return "bg-[#07120c] text-[#ecfdf5]/75 border-[#34d399]/22";
  };

  return (
    <div className="space-y-6 animate-panel-enter">
      {/* Governance & No-Auto-Bulk Notice */}
      <section className="glass-panel-elevated rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#34d399]">
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Species Photo Completion System · Separate Media Registry</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
              Photo Management &amp; Review Dashboard
            </h2>
            <p className="text-xs text-[#ecfdf5]/76 leading-relaxed">
              Checks every loaded species strictly by exact scientific name across{" "}
              <span className="font-semibold text-[#ecfdf5]">
                Wikimedia Commons, GBIF, and iNaturalist
              </span>
              . Photo metadata is persisted in a separate local registry without altering scientific species records. No bulk photo fetching runs automatically—prepare the full five-part species database first, then run{" "}
              <span className="font-mono text-[#34d399]">Refresh Missing Photos</span> when ready.
            </p>
          </div>

          {/* Prepared Action Bar */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={batchRunning || summary.missingCount === 0}
              onClick={() => setConfirmRefreshOpen(true)}
              data-testid="btn-refresh-missing-photos"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] disabled:opacity-50 text-xs font-bold text-[#040a07] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
            >
              {batchRunning ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                Refresh Missing Photos ({summary.missingCount})
              </span>
            </button>

            <button
              type="button"
              onClick={() => exportPhotoRegistryDataset(inventoryItems, "json")}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#34d399]/28 bg-[#07120c] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileJson className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => exportPhotoRegistryDataset(inventoryItems, "csv")}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#34d399]/28 bg-[#07120c] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Four Required Dashboard Metrics */}
        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
          aria-label="Species photo completion metrics"
        >
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
              statusFilter === "ALL"
                ? "bg-[#10261b] border-[#34d399]/50"
                : "bg-[#07120c]/85 border-[#34d399]/16 hover:border-[#34d399]/35"
            }`}
          >
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#34d399]/80">
              Total Species
            </p>
            <p
              data-testid="photo-metric-total"
              className="font-mono text-3xl font-bold text-[#ecfdf5] mt-1 tabular-nums"
            >
              {summary.totalSpecies}
            </p>
            <p className="text-[11px] text-[#ecfdf5]/60 mt-1">
              Unique scientific names loaded
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("PHOTO_APPROVED")}
            className={`text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
              statusFilter === "PHOTO_APPROVED"
                ? "bg-[#10b981]/18 border-[#34d399]/55"
                : "bg-[#07120c]/85 border-[#34d399]/16 hover:border-[#34d399]/35"
            }`}
          >
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#34d399]">
              Approved Photos
            </p>
            <p
              data-testid="photo-metric-approved"
              className="font-mono text-3xl font-bold text-[#34d399] mt-1 tabular-nums"
            >
              {summary.approvedCount}
            </p>
            <p className="text-[11px] text-[#a7f3d0]/75 mt-1">
              PHOTO_APPROVED · Retained &amp; locked
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("PHOTO_PENDING")}
            className={`text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
              statusFilter === "PHOTO_PENDING"
                ? "bg-[#10261b] border-[#34d399]/50"
                : "bg-[#07120c]/85 border-[#34d399]/16 hover:border-[#34d399]/35"
            }`}
          >
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#ecfdf5]/75">
              Missing Photos
            </p>
            <p
              data-testid="photo-metric-missing"
              className="font-mono text-3xl font-bold text-[#ecfdf5] mt-1 tabular-nums"
            >
              {summary.missingCount}
            </p>
            <p className="text-[11px] text-[#ecfdf5]/60 mt-1">
              PHOTO_PENDING · Placeholder shown
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("CANDIDATE_UNREVIEWED")}
            className={`text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
              statusFilter === "CANDIDATE_UNREVIEWED"
                ? "bg-[#f59e0b]/18 border-[#f59e0b]/55"
                : "bg-[#07120c]/85 border-[#34d399]/16 hover:border-[#34d399]/35"
            }`}
          >
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#fbbf24]">
              Awaiting Review
            </p>
            <p
              data-testid="photo-metric-awaiting"
              className="font-mono text-3xl font-bold text-[#fbbf24] mt-1 tabular-nums"
            >
              {summary.awaitingReviewCount}
            </p>
            <p className="text-[11px] text-[#fbbf24]/80 mt-1">
              CANDIDATE_UNREVIEWED · Human review needed
            </p>
          </button>
        </div>

        {/* Explicit Pre-Run Confirmation for Refresh Missing Photos */}
        {confirmRefreshOpen && (
          <div className="rounded-2xl border border-[#f59e0b]/45 bg-[#f59e0b]/12 p-4 space-y-3 text-xs">
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="w-4 h-4 text-[#fbbf24] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1 text-[#ecfdf5]/90 leading-relaxed">
                <p className="font-semibold text-[#fbbf24]">
                  Confirm Batch Refresh for {summary.missingCount} Missing Species
                </p>
                <p>
                  This will query Wikimedia Commons, GBIF, and iNaturalist sequentially for the{" "}
                  <span className="font-mono font-semibold">{summary.missingCount}</span>{" "}
                  species currently marked <span className="font-mono">PHOTO_PENDING</span>. All{" "}
                  <span className="font-mono font-semibold">{summary.approvedCount}</span>{" "}
                  already-approved photos are retained untouched, and every retrieved candidate is marked{" "}
                  <span className="font-mono text-[#fbbf24]">CANDIDATE_UNREVIEWED</span> (never auto-approved).
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleRunRefreshMissing}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] font-bold cursor-pointer"
              >
                Start Refresh Missing Photos
              </button>
              <button
                type="button"
                onClick={() => setConfirmRefreshOpen(false)}
                className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[#34d399]/25 bg-[#07120c] text-[#ecfdf5] font-semibold cursor-pointer"
              >
                Cancel (Wait Until All 5 Parts Imported)
              </button>
            </div>
          </div>
        )}

        {/* Live Cancellable Batch Progress */}
        {batchRunning && batchProgress && (
          <div
            className="rounded-2xl border border-[#34d399]/35 bg-[#07120c]/92 p-4 space-y-2.5 text-xs"
            role="status"
            aria-live="polite"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[#34d399] font-semibold">
                Checking {batchProgress.done} / {batchProgress.total}:{" "}
                <em className="text-[#ecfdf5]">{batchProgress.currentName}</em>
              </span>
              <button
                type="button"
                onClick={() => {
                  batchCancelRef.current = true;
                }}
                className="min-h-[32px] px-3 py-1 rounded-lg border border-[#ef4444]/40 bg-[#ef4444]/15 text-[#fca5a5] font-mono text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3 h-3" aria-hidden="true" />
                <span>Stop Batch</span>
              </button>
            </div>
            <div className="h-2 rounded-full bg-[#10261b] overflow-hidden">
              <div
                className="h-full bg-[#10b981] transition-all duration-300"
                style={{
                  width: `${Math.round(
                    (batchProgress.done / Math.max(1, batchProgress.total)) * 100
                  )}%`,
                }}
              />
            </div>
            <p className="font-mono text-[11px] text-[#ecfdf5]/65">
              Candidates retrieved so far: {batchProgress.candidatesFound} · All tagged CANDIDATE_UNREVIEWED
            </p>
          </div>
        )}

        {feedbackBanner && (
          <div
            role="status"
            className={`rounded-xl border p-3.5 text-xs flex items-start gap-2 ${
              feedbackBanner.tone === "success"
                ? "bg-[#10b981]/14 border-[#34d399]/35 text-[#a7f3d0]"
                : feedbackBanner.tone === "warn"
                  ? "bg-[#f59e0b]/14 border-[#f59e0b]/40 text-[#fde68a]"
                  : "bg-[#07120c]/85 border-[#34d399]/22 text-[#ecfdf5]/85"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{feedbackBanner.text}</span>
          </div>
        )}

        {/* Review Rules Strip */}
        <div className="rounded-xl bg-[#07120c]/80 border border-[#34d399]/16 p-3.5 text-[11px] text-[#ecfdf5]/75 grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong className="text-[#ecfdf5]">Exact scientific-name matching:</strong>{" "}
              Prioritises exact species names on Wikimedia Commons, GBIF &amp; iNaturalist; unrelated snake photos are never used.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-[#fbbf24] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong className="text-[#ecfdf5]">Zero auto-approval:</strong>{" "}
              Retrieved images enter as <span className="font-mono text-[#fbbf24]">CANDIDATE_UNREVIEWED</span> until explicitly approved.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <ImageOff className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong className="text-[#ecfdf5]">Separate &amp; non-destructive:</strong>{" "}
              Approved photos are never silently replaced, and scientific records remain untouched.
            </span>
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="glass-panel rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#34d399]/75 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter species by common or scientific name..."
            aria-label="Filter photo management species list"
            className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl border border-[#34d399]/20 bg-[#07120c] text-sm text-[#ecfdf5] placeholder:text-[#ecfdf5]/40"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "ALL" | PhotoReviewStatus)
          }
          aria-label="Filter by photo review status"
          className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#34d399]/20 bg-[#07120c] text-xs font-mono text-[#ecfdf5]"
        >
          <option value="ALL">All Statuses ({summary.totalSpecies})</option>
          <option value="PHOTO_PENDING">PHOTO_PENDING ({summary.missingCount})</option>
          <option value="CANDIDATE_UNREVIEWED">
            CANDIDATE_UNREVIEWED ({summary.awaitingReviewCount})
          </option>
          <option value="PHOTO_APPROVED">PHOTO_APPROVED ({summary.approvedCount})</option>
        </select>

        <select
          value={collectionFilter}
          onChange={(e) =>
            setCollectionFilter(e.target.value as "ALL" | "Starter" | "Field Guide")
          }
          aria-label="Filter by species collection"
          className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#34d399]/20 bg-[#07120c] text-xs font-mono text-[#ecfdf5]"
        >
          <option value="ALL">All Collections</option>
          <option value="Starter">Starter Records</option>
          <option value="Field Guide">Field Guide Research</option>
        </select>
      </section>

      {/* Per-Species Photo Completion & Review List */}
      <section className="space-y-4">
        {filteredItems.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#ecfdf5]/70">
            No species match the active photo status or search filter.
          </div>
        ) : (
          filteredItems.map((item) => {
            const { entry } = item;
            const isCheckingThis = checkingKey === item.normalizedKey;

            return (
              <article
                key={item.normalizedKey}
                className="glass-panel rounded-2xl p-5 space-y-4"
              >
                {/* Card Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#34d399]/12 pb-3.5">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg border font-mono text-[10px] font-semibold ${statusBadgeClass(
                          entry.reviewStatus
                        )}`}
                      >
                        {entry.reviewStatus}
                      </span>
                      <span className="font-mono text-[10px] text-[#ecfdf5]/60">
                        Collections: {item.collections.join(" + ")}
                      </span>
                      {entry.lastCheckedAt && (
                        <span className="font-mono text-[10px] text-[#34d399]/75">
                          Last checked: {formatRetrievedDate(entry.lastCheckedAt)}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#ecfdf5]">
                      {item.commonName}{" "}
                      <span className="font-mono italic font-normal text-sm text-[#34d399]">
                        ({item.scientificName})
                      </span>
                    </h3>
                  </div>

                  <button
                    type="button"
                    disabled={isCheckingThis || batchRunning}
                    onClick={() =>
                      handleCheckOneSpecies(item.scientificName, item.normalizedKey)
                    }
                    className="self-start sm:self-auto min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#34d399]/30 bg-[#07120c] hover:bg-[#10261b] disabled:opacity-50 text-xs font-mono font-semibold text-[#34d399] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {isCheckingThis ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {entry.approvedPhoto
                        ? "Check Additional Candidates"
                        : "Check Single Species"}
                    </span>
                  </button>
                </div>

                {/* Retained Approved Photograph Block */}
                {entry.approvedPhoto && (
                  <div className="rounded-2xl border border-[#34d399]/40 bg-[#10b981]/8 p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxState({
                          photo: entry.approvedPhoto!,
                          commonName: item.commonName,
                          scientificName: item.scientificName,
                        })
                      }
                      className="md:col-span-4 relative group rounded-xl overflow-hidden aspect-[4/3] bg-[#040a07] border border-[#34d399]/35 cursor-pointer"
                    >
                      <img
                        src={entry.approvedPhoto.src}
                        alt={`${item.commonName} (${item.scientificName}) approved photograph`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#040a07]/80 text-[#34d399]">
                        <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </button>

                    <div className="md:col-span-8 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#34d399]">
                          PHOTO_APPROVED · Retained &amp; Protected from Silent Overwrite
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUnapprove(item.scientificName)}
                          className="min-h-[32px] px-3 py-1 rounded-lg border border-[#f59e0b]/40 bg-[#07120c] hover:bg-[#f59e0b]/15 text-[11px] font-mono text-[#fbbf24] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>Return to Review</span>
                        </button>
                      </div>

                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 pt-1 text-[11px]">
                        <div>
                          <dt className="font-mono text-[10px] text-[#34d399]/75">
                            Scientific Species Name
                          </dt>
                          <dd className="font-mono italic text-[#ecfdf5]">
                            {entry.approvedPhoto.scientificSpeciesName}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[10px] text-[#34d399]/75">
                            Original Source &amp; Licence
                          </dt>
                          <dd className="text-[#ecfdf5]">
                            {entry.approvedPhoto.originalSource} ·{" "}
                            {entry.approvedPhoto.imageLicence}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[10px] text-[#34d399]/75">
                            Photographer / Observer
                          </dt>
                          <dd className="text-[#ecfdf5]">
                            {entry.approvedPhoto.photographerObserver}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[10px] text-[#34d399]/75">
                            Date Retrieved
                          </dt>
                          <dd className="font-mono text-[#ecfdf5]/85">
                            {formatRetrievedDate(entry.approvedPhoto.dateRetrieved)}
                          </dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="font-mono text-[10px] text-[#34d399]/75">
                            Attribution
                          </dt>
                          <dd className="text-[#ecfdf5]/85">
                            {entry.approvedPhoto.attribution}
                          </dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="font-mono text-[10px] text-[#34d399]/75">
                            Image &amp; Source URL
                          </dt>
                          <dd className="flex flex-wrap gap-3">
                            <a
                              href={entry.approvedPhoto.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#34d399] underline inline-flex items-center gap-1 break-all"
                            >
                              <span>Source Record</span>
                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </a>
                            <a
                              href={entry.approvedPhoto.imageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#a7f3d0] underline inline-flex items-center gap-1 break-all"
                            >
                              <span>Direct Image URL</span>
                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </a>
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                )}

                {/* Candidate Unreviewed Queue */}
                {entry.candidates.length > 0 ? (
                  <div className="space-y-3">
                    <p className="font-mono text-[11px] font-semibold text-[#fbbf24]">
                      Candidate Photographs Awaiting Human Review ({entry.candidates.length}) — Never Auto-Approved
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {entry.candidates.map((cand) => (
                        <div
                          key={cand.id}
                          className="rounded-xl border border-[#f59e0b]/30 bg-[#07120c]/88 p-3.5 flex flex-col justify-between gap-3"
                        >
                          <div className="flex gap-3 items-start">
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxState({
                                  photo: cand,
                                  commonName: item.commonName,
                                  scientificName: item.scientificName,
                                })
                              }
                              className="w-24 h-24 rounded-lg overflow-hidden bg-black/60 border border-[#34d399]/22 shrink-0 relative group cursor-pointer"
                            >
                              <img
                                src={cand.src}
                                alt={`${item.commonName} (${item.scientificName}) candidate`}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                              <span className="absolute bottom-1 right-1 p-1 rounded bg-[#040a07]/80 text-[#34d399]">
                                <Maximize2 className="w-3 h-3" aria-hidden="true" />
                              </span>
                            </button>

                            <div className="min-w-0 flex-1 space-y-1 text-[11px]">
                              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                                <span className="text-[#fbbf24] font-semibold">
                                  {cand.reviewStatus}
                                </span>
                                <span className="text-[#34d399]">
                                  · {cand.originalSource}
                                </span>
                              </div>
                              <p className="text-[#ecfdf5] font-medium truncate">
                                {cand.photographerObserver}
                              </p>
                              <p className="font-mono text-[10px] text-[#a7f3d0] truncate">
                                Licence: {cand.imageLicence}
                              </p>
                              <p className="font-mono text-[10px] text-[#ecfdf5]/60 truncate">
                                Retrieved: {formatRetrievedDate(cand.dateRetrieved)}
                              </p>
                              <a
                                href={cand.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-[10px] text-[#34d399] underline hover:text-[#ecfdf5]"
                              >
                                <span>Inspect source record</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            </div>
                          </div>

                          <p className="text-[10px] text-[#ecfdf5]/65 line-clamp-2 border-t border-[#34d399]/10 pt-2">
                            Attribution: {cand.attribution}
                          </p>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleApprove(item.scientificName, cand)}
                              className="flex-1 min-h-[34px] px-3 py-1.5 rounded-lg bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {entry.approvedPhoto
                                  ? "Set as Approved"
                                  : "Approve Photo"}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReject(item.scientificName, cand)}
                              className="min-h-[34px] px-3 py-1.5 rounded-lg border border-[#ef4444]/35 bg-[#ef4444]/12 hover:bg-[#ef4444]/22 text-[#fca5a5] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : !entry.approvedPhoto ? (
                  /* Clearly Labelled Placeholder when no suitable photograph is stored */
                  <div className="rounded-xl bg-[#07120c]/85 border border-dashed border-[#34d399]/24 p-4 flex flex-col sm:flex-row sm:items-center gap-3.5 text-xs">
                    <div className="w-16 h-16 rounded-xl bg-[#040a07] border border-[#34d399]/20 hex-scale-subtle flex items-center justify-center shrink-0">
                      <SnakeLogo className="w-8 h-8 opacity-85" tone="emerald" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-mono font-semibold text-[#ecfdf5]">
                        PHOTO_PENDING — Placeholder Active
                      </p>
                      <p className="text-[#ecfdf5]/68 leading-relaxed">
                        No approved or candidate photograph is stored for{" "}
                        <em className="font-mono text-[#34d399]">
                          {item.scientificName}
                        </em>{" "}
                        yet. Unrelated snake photographs are never substituted. Use{" "}
                        <span className="font-mono text-[#34d399]">Check Single Species</span>{" "}
                        to test this species now, or wait to run{" "}
                        <span className="font-mono text-[#34d399]">Refresh Missing Photos</span>{" "}
                        once all five Field Guide parts are loaded.
                      </p>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </section>

      <SpeciesPhotoLightbox
        photo={lightboxState?.photo ?? null}
        commonName={lightboxState?.commonName ?? ""}
        scientificName={lightboxState?.scientificName ?? ""}
        onClose={() => setLightboxState(null)}
      />
    </div>
  );
}
