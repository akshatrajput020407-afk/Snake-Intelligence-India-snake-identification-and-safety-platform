import { useEffect, useState } from "react";
import { FieldGuideSpeciesRecord, SpeciesRecord } from "../types";
import {
  PhotoReviewStatus,
  RecordPhotoMeta,
  SpeciesPhotoItem,
  buildRecordPhotoCandidate,
  fetchExactSpeciesPhotoCandidates,
  normalizeScientificBinomial,
} from "./speciesPhotoService";
import { serializeToCsv, triggerFileDownload } from "./matchingAndCsv";
import { AUDITED_SPECIES_PHOTO_SEEDS } from "../data/candidateSpeciesPhotos";

/**
 * Strictly separate localStorage key for Species Photo Metadata.
 * Never mutates scientific species records or any of the 7 existing app storage keys.
 */
export const PHOTO_REGISTRY_STORAGE_KEY =
  "snake_intelligence_species_photo_registry_v1";

export interface SpeciesPhotoRegistryEntry {
  scientificName: string;
  normalizedKey: string;
  reviewStatus: PhotoReviewStatus;
  /** Retained and locked once explicitly approved by a reviewer. Never silently replaced. */
  approvedPhoto: SpeciesPhotoItem | null;
  /** Unreviewed candidates from Wikimedia Commons, GBIF, or iNaturalist awaiting human review. */
  candidates: SpeciesPhotoItem[];
  lastCheckedAt: string | null;
  lastCheckedSources: Array<"Wikimedia Commons" | "GBIF" | "iNaturalist">;
}

export type SpeciesPhotoRegistryMap = Record<string, SpeciesPhotoRegistryEntry>;

export interface SpeciesPhotoInventoryItem {
  normalizedKey: string;
  scientificName: string;
  commonName: string;
  collections: Array<"Starter" | "Field Guide">;
  starterRecordMeta?: RecordPhotoMeta;
  entry: SpeciesPhotoRegistryEntry;
}

export interface PhotoDashboardSummary {
  totalSpecies: number;
  approvedCount: number;
  missingCount: number;
  awaitingReviewCount: number;
}

const listeners = new Set<() => void>();

function stripAuthorYearFromLowerKey(raw: string): string {
  const cleaned = raw
    .replace(/\([^)]*\)/g, " ")
    .replace(/[.,;:/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  // Strip trailing "<author> <year>" pattern present in some seed keys (e.g. "typhlops diardii schlegel 1839")
  const withoutAuthorYear = cleaned.replace(
    /\s+[a-z\u00c0-\u024f-]+\s+(?:1[789]\d{2}|20\d{2})$/i,
    ""
  );
  return withoutAuthorYear.replace(/\s+(?:1[789]\d{2}|20\d{2})$/, "").trim();
}

export function getCanonicalPhotoKey(scientificName: string): string {
  const trimmed = scientificName.trim();
  const { exactClean } = normalizeScientificBinomial(trimmed);
  const base = stripAuthorYearFromLowerKey(exactClean || trimmed);
  return base || trimmed.toLowerCase();
}

const TAXONOMIC_SYNONYM_GROUPS: string[][] = [
  ["ramphotyphlops braminus", "indotyphlops braminus", "typhlops braminus"],
  // Current accepted combination Indotyphlops braminus is taxonomically synonymous
  // with the legacy Ramphotyphlops braminus name preserved in the Field Guide.
  ["ramphotyphlops braminus", "indotyphlops braminus"],
  ["fowlea piscator", "xenochrophis piscator"],
  ["ptyas mucosa", "ptyas mucosus"],
  ["gongylophis conicus", "eryx conicus"],
  ["coelognathus helena", "elaphe helena"],
  ["orthriophis taeniurus", "elaphe taeniura"],
  ["orthriophis hodgsonii", "elaphe hodgsonii"],
  ["orthriophis cantoris", "elaphe cantoris"],
  ["lycodon capucinus", "lycodon aulicus capucinus"],
];

function getTaxonomicAliasKeys(scientificName: string): string[] {
  const keys = new Set<string>();
  const canonical = getCanonicalPhotoKey(scientificName);
  const { binomial } = normalizeScientificBinomial(scientificName);
  const binomialLower = binomial.toLowerCase();
  if (canonical) keys.add(canonical);
  if (binomialLower) keys.add(binomialLower);

  for (const group of TAXONOMIC_SYNONYM_GROUPS) {
    if (group.includes(canonical) || group.includes(binomialLower)) {
      for (const alias of group) keys.add(alias);
    }
  }
  return Array.from(keys);
}

export function isValidHttpsImageUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith("https://")) return false;
  if (/\s/.test(trimmed)) return false;
  const lower = trimmed.toLowerCase();
  // Exclude webpage / scanned-book HTML links that are not image files
  if (
    lower.includes("archive.org/stream/") ||
    lower.includes("/wiki/file:") ||
    lower.endsWith(".html") ||
    lower.endsWith(".htm")
  ) {
    return false;
  }
  return true;
}

export function hasCompletePhotoAttribution(photo: SpeciesPhotoItem): boolean {
  const hasPhotographer = Boolean(photo.photographerObserver?.trim());
  const hasLicence = Boolean(photo.imageLicence?.trim());
  const hasAttribution = Boolean(photo.attribution?.trim());
  const source = photo.sourceUrl?.trim() || "";
  const hasSourceUrl = source.startsWith("https://") || source.startsWith("http://");
  return hasPhotographer && hasLicence && hasAttribution && hasSourceUrl;
}

export function isExactSpeciesPhotoMatch(
  photo: SpeciesPhotoItem,
  targetScientificName: string
): boolean {
  const targetKeys = getTaxonomicAliasKeys(targetScientificName);
  const photoTaxon = photo.matchedTaxon || photo.scientificSpeciesName || "";
  const photoKeys = getTaxonomicAliasKeys(photoTaxon);
  return photoKeys.some((pk) => targetKeys.includes(pk));
}

export interface ResolvedPublicPhoto {
  photo: SpeciesPhotoItem;
  isPendingVerification: boolean;
}

/**
 * Resolves the safe photograph to display publicly for a species:
 * 1. Explicit PHOTO_APPROVED photograph (if valid HTTPS image URL)
 * 2. Otherwise, a CANDIDATE_UNREVIEWED candidate ONLY if exact species match,
 *    valid HTTPS image URL, and complete photographer + licence + attribution + source URL.
 *    Its registry status remains strictly CANDIDATE_UNREVIEWED (never auto-promoted).
 * 3. Otherwise null -> caller displays labelled botanical illustration placeholder.
 */
export function resolvePublicDisplayPhotos(
  entry: SpeciesPhotoRegistryEntry,
  targetScientificName: string
): ResolvedPublicPhoto[] {
  const resolved: ResolvedPublicPhoto[] = [];
  const seenUrls = new Set<string>();

  if (entry.approvedPhoto) {
    const approvedSrc = entry.approvedPhoto.src || entry.approvedPhoto.imageUrl;
    if (isValidHttpsImageUrl(approvedSrc)) {
      resolved.push({
        photo: entry.approvedPhoto,
        isPendingVerification: false,
      });
      seenUrls.add(approvedSrc);
    }
  }

  // Exact-species, attribution-complete candidates remain unreviewed.
  // They are shown as reference photos and are never promoted to approved status.
  for (const cand of entry.candidates) {
    const candSrc = cand.src || cand.imageUrl;
    if (!isValidHttpsImageUrl(candSrc) || seenUrls.has(candSrc)) continue;
    if (!hasCompletePhotoAttribution(cand)) continue;
    if (!isExactSpeciesPhotoMatch(cand, targetScientificName)) continue;
    resolved.push({
      photo: cand,
      isPendingVerification: true,
    });
    seenUrls.add(candSrc);
  }

  return resolved;
}

export function resolvePublicDisplayPhoto(
  entry: SpeciesPhotoRegistryEntry,
  targetScientificName: string
): ResolvedPublicPhoto | null {
  return resolvePublicDisplayPhotos(entry, targetScientificName)[0] ?? null;
}

function mergeSeedBaseline(stored: SpeciesPhotoRegistryMap): SpeciesPhotoRegistryMap {
  const merged: SpeciesPhotoRegistryMap = {};

  const mergeEntryInto = (
    targetKey: string,
    incoming: SpeciesPhotoRegistryEntry,
    preserveApproved: boolean
  ) => {
    const existing = merged[targetKey];
    if (!existing) {
      merged[targetKey] = {
        ...incoming,
        normalizedKey: targetKey,
        approvedPhoto: preserveApproved ? incoming.approvedPhoto : null,
        reviewStatus:
          preserveApproved && incoming.approvedPhoto
            ? "PHOTO_APPROVED"
            : incoming.candidates.length > 0
              ? "CANDIDATE_UNREVIEWED"
              : "PHOTO_PENDING",
        candidates: incoming.candidates.map((c) => ({
          ...c,
          reviewStatus: preserveApproved ? c.reviewStatus : "CANDIDATE_UNREVIEWED",
        })),
      };
      return;
    }

    const existingUrls = new Set<string>([
      ...(existing.approvedPhoto ? [existing.approvedPhoto.imageUrl] : []),
      ...existing.candidates.map((c) => c.imageUrl),
    ]);
    const extraCandidates = incoming.candidates
      .filter((c) => !existingUrls.has(c.imageUrl))
      .map((c) => ({
        ...c,
        reviewStatus: "CANDIDATE_UNREVIEWED" as const,
      }));
    const combinedCandidates = [...existing.candidates, ...extraCandidates];
    const approved =
      preserveApproved && incoming.approvedPhoto
        ? incoming.approvedPhoto
        : existing.approvedPhoto;

    merged[targetKey] = {
      ...existing,
      scientificName: existing.scientificName || incoming.scientificName,
      normalizedKey: targetKey,
      approvedPhoto: approved,
      candidates: combinedCandidates,
      reviewStatus: approved
        ? "PHOTO_APPROVED"
        : combinedCandidates.length > 0
          ? "CANDIDATE_UNREVIEWED"
          : "PHOTO_PENDING",
      lastCheckedAt: existing.lastCheckedAt || incoming.lastCheckedAt,
      lastCheckedSources:
        existing.lastCheckedSources.length > 0
          ? existing.lastCheckedSources
          : incoming.lastCheckedSources,
    };
  };

  for (const [rawKey, seedEntry] of Object.entries(AUDITED_SPECIES_PHOTO_SEEDS)) {
    const canonicalKey = getCanonicalPhotoKey(rawKey);
    mergeEntryInto(canonicalKey, seedEntry, false);
  }

  for (const [rawKey, storedEntry] of Object.entries(stored)) {
    if (!storedEntry) continue;
    const canonicalKey = getCanonicalPhotoKey(storedEntry.scientificName || rawKey);
    mergeEntryInto(canonicalKey, storedEntry, true);
  }

  return merged;
}

export function loadPhotoRegistry(): SpeciesPhotoRegistryMap {
  try {
    const raw = localStorage.getItem(PHOTO_REGISTRY_STORAGE_KEY);
    if (!raw) return mergeSeedBaseline({});
    const parsed = JSON.parse(raw) as SpeciesPhotoRegistryMap;
    const valid = parsed && typeof parsed === "object" ? parsed : {};
    return mergeSeedBaseline(valid);
  } catch {
    return mergeSeedBaseline({});
  }
}

let cachedRegistry: SpeciesPhotoRegistryMap = loadPhotoRegistry();

function emitChange(): void {
  for (const fn of listeners) {
    fn();
  }
}

export function savePhotoRegistry(next: SpeciesPhotoRegistryMap): void {
  cachedRegistry = next;
  try {
    localStorage.setItem(PHOTO_REGISTRY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore private-mode / quota errors gracefully
  }
  emitChange();
}

export interface ServerPhotoOverride {
  scientificName: string;
  approvedPhoto: SpeciesPhotoItem | null;
  rejectedCandidateIds?: string[];
  updatedAt?: string;
}

export function applyServerPhotoOverrides(
  overrides: Record<string, ServerPhotoOverride>
): void {
  if (!overrides || typeof overrides !== "object") return;
  const entries = Object.entries(overrides);
  if (entries.length === 0) return;

  const current = { ...getPhotoRegistrySnapshot() };
  let changed = false;

  for (const [rawKey, ov] of entries) {
    if (!ov) continue;
    const key = getCanonicalPhotoKey(ov.scientificName || rawKey);
    const existing = current[key] ?? createEmptyEntry(ov.scientificName || rawKey);
    const rejectedSet = new Set(ov.rejectedCandidateIds ?? []);
    const filteredCandidates = existing.candidates.filter(
      (c) => !rejectedSet.has(c.id)
    );

    const nextApproved = ov.approvedPhoto
      ? {
          ...ov.approvedPhoto,
          reviewStatus: "PHOTO_APPROVED" as const,
          verificationStatus: `PHOTO_APPROVED — ${ov.approvedPhoto.originalSource.toUpperCase()}`,
        }
      : null;

    const remainingCandidates = nextApproved
      ? filteredCandidates.filter((c) => c.imageUrl !== nextApproved.imageUrl)
      : existing.approvedPhoto &&
          !rejectedSet.has(existing.approvedPhoto.id) &&
          !filteredCandidates.some((c) => c.imageUrl === existing.approvedPhoto?.imageUrl)
        ? [
            {
              ...existing.approvedPhoto,
              reviewStatus: "CANDIDATE_UNREVIEWED" as const,
              verificationStatus: `CANDIDATE_UNREVIEWED — ${existing.approvedPhoto.originalSource.toUpperCase()}`,
            },
            ...filteredCandidates,
          ]
        : filteredCandidates;

    const nextStatus: PhotoReviewStatus = nextApproved
      ? "PHOTO_APPROVED"
      : remainingCandidates.length > 0
        ? "CANDIDATE_UNREVIEWED"
        : "PHOTO_PENDING";

    current[key] = {
      ...existing,
      normalizedKey: key,
      reviewStatus: nextStatus,
      approvedPhoto: nextApproved,
      candidates: remainingCandidates,
    };
    changed = true;
  }

  if (changed) {
    savePhotoRegistry(current);
  }
}

export function getPhotoRegistrySnapshot(): SpeciesPhotoRegistryMap {
  return cachedRegistry;
}

export function subscribePhotoRegistry(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function createEmptyEntry(scientificName: string): SpeciesPhotoRegistryEntry {
  const normalizedKey = getCanonicalPhotoKey(scientificName);
  return {
    scientificName: scientificName.trim(),
    normalizedKey,
    reviewStatus: "PHOTO_PENDING",
    approvedPhoto: null,
    candidates: [],
    lastCheckedAt: null,
    lastCheckedSources: [],
  };
}

/**
 * Resolves the effective entry for a species without mutating scientific species records.
 * Retains any existing PHOTO_APPROVED image unconditionally.
 */
export function resolveEntryForSpecies(
  registry: SpeciesPhotoRegistryMap,
  scientificName: string,
  recordMeta?: RecordPhotoMeta
): SpeciesPhotoRegistryEntry {
  const key = getCanonicalPhotoKey(scientificName);
  const aliasKeys = getTaxonomicAliasKeys(scientificName);

  // Prefer exact canonical match if it has approved or candidate photos;
  // otherwise fall back to binomial / taxonomic alias if present.
  let stored: SpeciesPhotoRegistryEntry | undefined = registry[key];
  if (
    !stored ||
    (!stored.approvedPhoto && stored.candidates.length === 0)
  ) {
    for (const alias of aliasKeys) {
      const alt = registry[alias];
      if (alt && (alt.approvedPhoto || alt.candidates.length > 0)) {
        stored = alt;
        break;
      }
    }
  }

  const recordPhoto = buildRecordPhotoCandidate(scientificName, recordMeta);

  if (stored) {
    if (stored.approvedPhoto) {
      return {
        ...stored,
        reviewStatus: "PHOTO_APPROVED",
      };
    }
    if (
      recordPhoto &&
      !stored.candidates.some((c) => c.imageUrl === recordPhoto.imageUrl)
    ) {
      const mergedCandidates = [recordPhoto, ...stored.candidates];
      return {
        ...stored,
        reviewStatus:
          recordPhoto.reviewStatus === "PHOTO_APPROVED"
            ? "PHOTO_APPROVED"
            : "CANDIDATE_UNREVIEWED",
        approvedPhoto:
          recordPhoto.reviewStatus === "PHOTO_APPROVED" ? recordPhoto : null,
        candidates: mergedCandidates,
      };
    }
    return {
      ...stored,
      reviewStatus:
        stored.candidates.length > 0 ? "CANDIDATE_UNREVIEWED" : "PHOTO_PENDING",
    };
  }

  if (recordPhoto) {
    return {
      scientificName: scientificName.trim(),
      normalizedKey: key,
      reviewStatus: recordPhoto.reviewStatus,
      approvedPhoto:
        recordPhoto.reviewStatus === "PHOTO_APPROVED" ? recordPhoto : null,
      candidates:
        recordPhoto.reviewStatus === "PHOTO_APPROVED" ? [] : [recordPhoto],
      lastCheckedAt: null,
      lastCheckedSources: [],
    };
  }

  return createEmptyEntry(scientificName);
}

/**
 * Merges newly fetched Wikimedia Commons, GBIF, or iNaturalist candidates into the separate registry.
 * CRITICAL RULES:
 * - Never replaces or alters an existing PHOTO_APPROVED photograph.
 * - Never automatically marks any fetched photograph as PHOTO_APPROVED.
 */
export function mergeFetchedCandidates(
  scientificName: string,
  fetchedCandidates: SpeciesPhotoItem[],
  sourcesChecked: Array<"Wikimedia Commons" | "GBIF" | "iNaturalist">,
  retrievedAt: string
): SpeciesPhotoRegistryEntry {
  const current = getPhotoRegistrySnapshot();
  const key = getCanonicalPhotoKey(scientificName);
  const existing = current[key] ?? createEmptyEntry(scientificName);

  // Enforce every incoming external candidate is strictly CANDIDATE_UNREVIEWED
  const sanitizedIncoming: SpeciesPhotoItem[] = fetchedCandidates.map((item) => ({
    ...item,
    reviewStatus: "CANDIDATE_UNREVIEWED",
    verificationStatus: `CANDIDATE_UNREVIEWED — ${item.originalSource.toUpperCase()}`,
  }));

  const existingUrls = new Set<string>([
    ...(existing.approvedPhoto ? [existing.approvedPhoto.imageUrl] : []),
    ...existing.candidates.map((c) => c.imageUrl),
  ]);

  const newCandidates = sanitizedIncoming.filter((c) => !existingUrls.has(c.imageUrl));
  const combinedCandidates = [...existing.candidates, ...newCandidates].slice(0, 12);

  // Retain existing approved photo untouched!
  const preservedApproved = existing.approvedPhoto;
  const nextStatus: PhotoReviewStatus = preservedApproved
    ? "PHOTO_APPROVED"
    : combinedCandidates.length > 0
      ? "CANDIDATE_UNREVIEWED"
      : "PHOTO_PENDING";

  const updatedEntry: SpeciesPhotoRegistryEntry = {
    scientificName: existing.scientificName || scientificName.trim(),
    normalizedKey: key,
    reviewStatus: nextStatus,
    approvedPhoto: preservedApproved,
    candidates: combinedCandidates,
    lastCheckedAt: retrievedAt,
    lastCheckedSources: sourcesChecked,
  };

  savePhotoRegistry({
    ...current,
    [key]: updatedEntry,
  });

  return updatedEntry;
}

/**
 * Explicit human reviewer approval action.
 * Moves a candidate photograph to PHOTO_APPROVED.
 */
export function approveSpeciesPhotoCandidate(
  scientificName: string,
  candidateId: string
): SpeciesPhotoRegistryEntry | null {
  const current = getPhotoRegistrySnapshot();
  const key = getCanonicalPhotoKey(scientificName);
  const existing = current[key];
  if (!existing) return null;

  const chosen = existing.candidates.find((c) => c.id === candidateId);
  if (!chosen) return null;

  const approvedRecord: SpeciesPhotoItem = {
    ...chosen,
    reviewStatus: "PHOTO_APPROVED",
    verificationStatus: `PHOTO_APPROVED — ${chosen.originalSource.toUpperCase()}`,
  };

  // If another photo was previously approved and reviewer explicitly chose a new one,
  // move the old approved photo back into candidates rather than silently discarding it
  const remainingCandidates = existing.candidates.filter((c) => c.id !== candidateId);
  if (
    existing.approvedPhoto &&
    existing.approvedPhoto.imageUrl !== approvedRecord.imageUrl
  ) {
    remainingCandidates.unshift({
      ...existing.approvedPhoto,
      reviewStatus: "CANDIDATE_UNREVIEWED",
      verificationStatus: `CANDIDATE_UNREVIEWED — ${existing.approvedPhoto.originalSource.toUpperCase()}`,
    });
  }

  const updated: SpeciesPhotoRegistryEntry = {
    ...existing,
    reviewStatus: "PHOTO_APPROVED",
    approvedPhoto: approvedRecord,
    candidates: remainingCandidates,
  };

  savePhotoRegistry({
    ...current,
    [key]: updated,
  });
  return updated;
}

/**
 * Explicit manual action to move an approved photo back to CANDIDATE_UNREVIEWED for re-review.
 */
export function unapproveSpeciesPhoto(
  scientificName: string
): SpeciesPhotoRegistryEntry | null {
  const current = getPhotoRegistrySnapshot();
  const key = getCanonicalPhotoKey(scientificName);
  const existing = current[key];
  if (!existing || !existing.approvedPhoto) return null;

  const demoted: SpeciesPhotoItem = {
    ...existing.approvedPhoto,
    reviewStatus: "CANDIDATE_UNREVIEWED",
    verificationStatus: `CANDIDATE_UNREVIEWED — ${existing.approvedPhoto.originalSource.toUpperCase()}`,
  };

  const candidates = [
    demoted,
    ...existing.candidates.filter((c) => c.imageUrl !== demoted.imageUrl),
  ];

  const updated: SpeciesPhotoRegistryEntry = {
    ...existing,
    reviewStatus: "CANDIDATE_UNREVIEWED",
    approvedPhoto: null,
    candidates,
  };

  savePhotoRegistry({
    ...current,
    [key]: updated,
  });
  return updated;
}

/**
 * Removes a single unsuitable candidate photo. Never affects an existing approved photo.
 */
export function rejectSpeciesPhotoCandidate(
  scientificName: string,
  candidateId: string
): SpeciesPhotoRegistryEntry | null {
  const current = getPhotoRegistrySnapshot();
  const key = getCanonicalPhotoKey(scientificName);
  const existing = current[key];
  if (!existing) return null;

  const remaining = existing.candidates.filter((c) => c.id !== candidateId);
  const nextStatus: PhotoReviewStatus = existing.approvedPhoto
    ? "PHOTO_APPROVED"
    : remaining.length > 0
      ? "CANDIDATE_UNREVIEWED"
      : "PHOTO_PENDING";

  const updated: SpeciesPhotoRegistryEntry = {
    ...existing,
    reviewStatus: nextStatus,
    candidates: remaining,
  };

  savePhotoRegistry({
    ...current,
    [key]: updated,
  });
  return updated;
}

/**
 * On-demand single-species check across Wikimedia Commons, GBIF, and iNaturalist.
 * Skips replacing any already-approved photo (retains it strictly).
 */
export async function checkSingleSpeciesPhotos(
  scientificName: string
): Promise<{
  status: "ready" | "empty" | "offline";
  entry: SpeciesPhotoRegistryEntry;
  newCandidateCount: number;
}> {
  const result = await fetchExactSpeciesPhotoCandidates(scientificName);
  const before = getPhotoRegistrySnapshot()[getCanonicalPhotoKey(scientificName)];
  const beforeCount = before?.candidates.length ?? 0;

  if (result.status === "offline") {
    return {
      status: "offline",
      entry: before ?? createEmptyEntry(scientificName),
      newCandidateCount: 0,
    };
  }

  const updated = mergeFetchedCandidates(
    scientificName,
    result.candidates,
    result.sourcesChecked,
    result.retrievedAt
  );

  return {
    status: result.status,
    entry: updated,
    newCandidateCount: Math.max(0, updated.candidates.length - beforeCount),
  };
}

/**
 * Builds the unified Photo Completion inventory across all currently loaded Starter & Field Guide species,
 * strictly keyed by scientific name while keeping image metadata completely separate from scientific records.
 */
export function buildSpeciesPhotoInventory(
  starterSpecies: SpeciesRecord[],
  fieldGuideSpecies: FieldGuideSpeciesRecord[],
  registry: SpeciesPhotoRegistryMap
): {
  items: SpeciesPhotoInventoryItem[];
  summary: PhotoDashboardSummary;
} {
  const byKey = new Map<string, SpeciesPhotoInventoryItem>();

  for (const sp of starterSpecies) {
    const key = getCanonicalPhotoKey(sp.scientificName);
    const meta: RecordPhotoMeta | undefined = sp.imageUrl
      ? {
          imageUrl: sp.imageUrl,
          sourceUrl: sp.sourceUrl,
          creatorAttribution: sp.creatorAttribution,
          imageLicence: sp.imageLicence,
          verificationStatus: sp.verificationStatus,
        }
      : undefined;

    if (!byKey.has(key)) {
      byKey.set(key, {
        normalizedKey: key,
        scientificName: sp.scientificName,
        commonName: sp.commonEnglishName,
        collections: ["Starter"],
        starterRecordMeta: meta,
        entry: resolveEntryForSpecies(registry, sp.scientificName, meta),
      });
    }
  }

  for (const fg of fieldGuideSpecies) {
    const sciName = fg.canonicalScientificName || fg.scientificName;
    const key = getCanonicalPhotoKey(sciName);
    const existing = byKey.get(key);
    if (existing) {
      if (!existing.collections.includes("Field Guide")) {
        existing.collections.push("Field Guide");
      }
    } else {
      byKey.set(key, {
        normalizedKey: key,
        scientificName: sciName,
        commonName: fg.commonName,
        collections: ["Field Guide"],
        entry: resolveEntryForSpecies(registry, sciName),
      });
    }
  }

  const items = Array.from(byKey.values());
  let approvedCount = 0;
  let missingCount = 0;
  let awaitingReviewCount = 0;

  for (const item of items) {
    if (item.entry.reviewStatus === "PHOTO_APPROVED") approvedCount += 1;
    else if (item.entry.reviewStatus === "CANDIDATE_UNREVIEWED") awaitingReviewCount += 1;
    else missingCount += 1;
  }

  return {
    items,
    summary: {
      totalSpecies: items.length,
      approvedCount,
      missingCount,
      awaitingReviewCount,
    },
  };
}

/**
 * React hook subscribing to the separate Photo Metadata Registry (ZERO automatic API calls on mount).
 */
export function usePhotoRegistry(): SpeciesPhotoRegistryMap {
  const [registry, setRegistry] = useState<SpeciesPhotoRegistryMap>(() =>
    getPhotoRegistrySnapshot()
  );

  useEffect(() => {
    const onChange = () => setRegistry({ ...getPhotoRegistrySnapshot() });
    const unsub = subscribePhotoRegistry(onChange);
    const onStorage = (e: StorageEvent) => {
      if (e.key === PHOTO_REGISTRY_STORAGE_KEY) {
        cachedRegistry = loadPhotoRegistry();
        onChange();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      unsub();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return registry;
}

/**
 * Read-only reactive hook for displaying a species' stored photo status in cards & dossiers.
 * Does NOT initiate background photo searches automatically.
 */
export function useManagedSpeciesPhotoEntry(
  scientificName: string | undefined,
  recordMeta?: RecordPhotoMeta
): SpeciesPhotoRegistryEntry {
  const registry = usePhotoRegistry();
  if (!scientificName || !scientificName.trim()) {
    return createEmptyEntry("");
  }
  return resolveEntryForSpecies(registry, scientificName, recordMeta);
}

const PHOTO_METADATA_CSV_HEADERS = [
  "scientificSpeciesName",
  "reviewStatus",
  "imageUrl",
  "originalSource",
  "sourceUrl",
  "photographerObserver",
  "imageLicence",
  "attribution",
  "dateRetrieved",
  "matchedTaxon",
];

export function exportPhotoRegistryDataset(
  items: SpeciesPhotoInventoryItem[],
  format: "json" | "csv"
): void {
  const stamp = new Date().toISOString().slice(0, 10);
  const rows: Array<Record<string, string>> = [];

  for (const item of items) {
    const { entry } = item;
    const photos: SpeciesPhotoItem[] = [];
    if (entry.approvedPhoto) photos.push(entry.approvedPhoto);
    for (const cand of entry.candidates) photos.push(cand);

    if (photos.length === 0) {
      rows.push({
        scientificSpeciesName: item.scientificName,
        reviewStatus: "PHOTO_PENDING",
        imageUrl: "",
        originalSource: "",
        sourceUrl: "",
        photographerObserver: "",
        imageLicence: "",
        attribution: "",
        dateRetrieved: entry.lastCheckedAt ?? "",
        matchedTaxon: "",
      });
    } else {
      for (const photo of photos) {
        rows.push({
          scientificSpeciesName: photo.scientificSpeciesName,
          reviewStatus: photo.reviewStatus,
          imageUrl: photo.imageUrl,
          originalSource: photo.originalSource,
          sourceUrl: photo.sourceUrl,
          photographerObserver: photo.photographerObserver,
          imageLicence: photo.imageLicence,
          attribution: photo.attribution,
          dateRetrieved: photo.dateRetrieved,
          matchedTaxon: photo.matchedTaxon,
        });
      }
    }
  }

  if (format === "json") {
    triggerFileDownload(
      `snake-intelligence-photo-metadata-${stamp}.json`,
      JSON.stringify(
        {
          dataset: "Snake Intelligence — Separate Species Photo Metadata Registry",
          exportedAt: new Date().toISOString(),
          notes:
            "Stored strictly separately from scientific species accounts. Candidate photos require explicit human review before moving to PHOTO_APPROVED.",
          records: rows,
        },
        null,
        2
      ),
      "application/json"
    );
  } else {
    triggerFileDownload(
      `snake-intelligence-photo-metadata-${stamp}.csv`,
      serializeToCsv(PHOTO_METADATA_CSV_HEADERS, rows),
      "text/csv;charset=utf-8"
    );
  }
}
