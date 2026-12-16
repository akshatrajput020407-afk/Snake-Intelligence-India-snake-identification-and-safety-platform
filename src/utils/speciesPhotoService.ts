export type PhotoReviewStatus =
  | "PHOTO_PENDING"
  | "CANDIDATE_UNREVIEWED"
  | "PHOTO_APPROVED";

export type PhotoSourceName =
  | "Record Media"
  | "Wikimedia Commons"
  | "GBIF"
  | "iNaturalist";

export interface SpeciesPhotoItem {
  id: string;
  /** Primary full-resolution or display image URL */
  imageUrl: string;
  /** Thumbnail / medium preview URL */
  src: string;
  /** High-resolution URL for Lightbox */
  fullSrc: string;
  /** Exact scientific species name matched */
  scientificSpeciesName: string;
  /** Original provider name */
  originalSource: PhotoSourceName;
  /** Alias preserved for UI components */
  sourceName: PhotoSourceName;
  /** Original Wikimedia / GBIF / iNaturalist record page URL */
  sourceUrl: string;
  /** Photographer or observer credit */
  photographerObserver: string;
  /** Alias preserved for UI components */
  photographer: string;
  /** Licence string (Creative Commons / CC0 / Public Domain) */
  imageLicence: string;
  /** Alias preserved for UI components */
  licence: string;
  /** Full attribution credit string */
  attribution: string;
  /** ISO timestamp when metadata was retrieved */
  dateRetrieved: string;
  /** Strict 3-state review workflow status (never auto-approved) */
  reviewStatus: PhotoReviewStatus;
  /** Human-readable verification label for Lightbox/Dossier */
  verificationStatus: string;
  /** Exact taxon string returned by the external source */
  matchedTaxon: string;
  /** Clean image title or observation identifier */
  title: string;
}

export interface RecordPhotoMeta {
  imageUrl?: string;
  sourceUrl?: string;
  creatorAttribution?: string;
  imageLicence?: string;
  verificationStatus?: string;
}

export type PhotoLookupStatus = "idle" | "loading" | "ready" | "empty" | "offline";

interface WikimediaImageInfo {
  url?: string;
  thumburl?: string;
  descriptionurl?: string;
  mime?: string;
  width?: number;
  height?: number;
  extmetadata?: {
    Artist?: { value?: string };
    LicenseShortName?: { value?: string };
    UsageTerms?: { value?: string };
    Attribution?: { value?: string };
    Credit?: { value?: string };
    ImageDescription?: { value?: string };
    ObjectName?: { value?: string };
  };
}

interface WikimediaPage {
  pageid?: number;
  title?: string;
  imageinfo?: WikimediaImageInfo[];
}

interface WikimediaResponse {
  query?: {
    pages?: Record<string, WikimediaPage>;
  };
}

interface GbifSpeciesMatchResponse {
  usageKey?: number;
  scientificName?: string;
  canonicalName?: string;
  matchType?: string;
  rank?: string;
}

interface GbifOccurrenceMedia {
  type?: string;
  format?: string;
  identifier?: string;
  references?: string;
  title?: string;
  creator?: string;
  rightsHolder?: string;
  license?: string;
}

interface GbifOccurrenceRecord {
  key: number;
  scientificName?: string;
  species?: string;
  recordedBy?: string;
  license?: string;
  media?: GbifOccurrenceMedia[];
}

interface GbifOccurrenceSearchResponse {
  results?: GbifOccurrenceRecord[];
}

interface INatObsPhoto {
  id?: number;
  url?: string;
  attribution?: string;
  license_code?: string | null;
}

interface INatObservation {
  id: number;
  uri?: string;
  taxon?: {
    name?: string;
    rank?: string;
  };
  user?: {
    name?: string | null;
    login?: string;
  };
  photos?: INatObsPhoto[];
}

interface INatObsResponse {
  results?: INatObservation[];
}

const EXCLUDED_NON_PHOTO_REGEX =
  /(map|range|distribution|diagram|skull|skeleton|head[_\s-]?scale|scalation|logo|icon|chart|graph|stamp|museum|jar|preserved|ethanol|alcohol|holotype|syntype|lectotype|drawing|illustration|plate|lithograph|engraving|etching|woodcut|coat[_\s-]?of[_\s-]?arms|flag|coin|poster|book[_\s-]?cover|sign|warning|roadkill|dead[_\s-]?on[_\s-]?road|anatomy|dissection|fang[_\s-]?diagram|venom[_\s-]?gland)/i;

const ALLOWED_CC_LICENCES = new Set([
  "cc-by",
  "cc-by-sa",
  "cc-by-nc",
  "cc-by-nc-sa",
  "cc-by-nd",
  "cc-by-nc-nd",
  "cc0",
  "pd",
]);

// Gentle rate-limit-friendly concurrency queue
const MAX_CONCURRENT_REQUESTS = 2;
const DISPATCH_SPACING_MS = 220;
let activeRequests = 0;
let lastDispatchAt = 0;
const pendingQueue: Array<() => void> = [];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function enqueueTask<T>(task: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const run = async () => {
      activeRequests += 1;
      const waitMs = Math.max(0, DISPATCH_SPACING_MS - (Date.now() - lastDispatchAt));
      if (waitMs > 0) await sleep(waitMs);
      lastDispatchAt = Date.now();

      try {
        const result = await task();
        resolve(result);
      } catch (err) {
        reject(err);
      } finally {
        activeRequests = Math.max(0, activeRequests - 1);
        const next = pendingQueue.shift();
        if (next) next();
      }
    };

    if (activeRequests < MAX_CONCURRENT_REQUESTS) {
      void run();
    } else {
      pendingQueue.push(() => {
        void run();
      });
    }
  });
}

function stripHtmlTags(raw?: string): string {
  if (!raw) return "";
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeScientificBinomial(rawScientificName: string): {
  exactClean: string;
  binomial: string;
  genus: string;
  epithet: string;
} {
  const cleaned = rawScientificName
    .replace(/\([^)]*\)/g, " ")
    .replace(/[.,;:/]+/g, " ")
    .replace(/\b(sp|spp|cf|aff|sensu|lato|stricto)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const tokens = cleaned.split(" ").filter((t) => /^[A-Za-z-]+$/.test(t));
  const genus = tokens[0] ?? "";
  const epithet = tokens[1] ?? "";
  const binomial = genus && epithet ? `${genus} ${epithet}` : cleaned;
  return {
    exactClean: cleaned,
    binomial,
    genus: genus.toLowerCase(),
    epithet: epithet.toLowerCase(),
  };
}

function isAcceptableLicenceText(licenceText: string): boolean {
  if (!licenceText) return false;
  const lower = licenceText.toLowerCase();
  if (
    lower.includes("non-free") ||
    lower.includes("fair use") ||
    lower.includes("all rights reserved")
  ) {
    return false;
  }
  return (
    lower.includes("cc") ||
    lower.includes("creative commons") ||
    lower.includes("public domain") ||
    lower.includes("publicdomain") ||
    lower.includes("cc0") ||
    lower.includes("cc_by") ||
    lower.includes("pd") ||
    lower.includes("gfdl") ||
    lower.includes("attribution") ||
    lower.includes("free")
  );
}

function formatGbifLicence(rawLicence?: string): string {
  if (!rawLicence) return "";
  const lower = rawLicence.toLowerCase();
  if (lower.includes("cc0") || lower.includes("zero/1.0")) return "CC0 1.0 Public Domain";
  if (lower.includes("by-nc-sa")) return "CC BY-NC-SA 4.0";
  if (lower.includes("by-nc")) return "CC BY-NC 4.0";
  if (lower.includes("by-sa")) return "CC BY-SA 4.0";
  if (lower.includes("by/4.0") || lower.includes("cc_by_4_0") || lower.includes("by")) {
    return "CC BY 4.0";
  }
  if (lower.includes("publicdomain") || lower.includes("public domain")) {
    return "Public Domain";
  }
  return rawLicence.trim();
}

function matchesExactTaxonText(text: string, genus: string, epithet: string): boolean {
  if (!genus || !epithet) return false;
  const normalized = text.toLowerCase().replace(/[_-]+/g, " ");
  return normalized.includes(genus) && normalized.includes(epithet);
}

async function fetchJsonWithRetry<T>(url: string, retries = 1): Promise<T | null> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 9500);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (res.status === 429 && attempt < retries) {
        await sleep(1100 * (attempt + 1));
        continue;
      }
      if (!res.ok) return null;
      const contentType = res.headers.get("content-type") ?? "";
      if (!contentType.includes("json")) {
        if (attempt < retries) {
          await sleep(1000);
          continue;
        }
        return null;
      }
      return (await res.json()) as T;
    } finally {
      window.clearTimeout(timeout);
    }
  }
  return null;
}

async function fetchWikimediaPhotos(
  queryName: string,
  genus: string,
  epithet: string,
  scientificSpeciesName: string,
  retrievedIso: string
): Promise<SpeciesPhotoItem[]> {
  if (!queryName || !genus || !epithet) return [];

  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: "12",
    prop: "imageinfo",
    iiprop: "url|mime|size|extmetadata",
    iiurlwidth: "960",
    gsrsearch: `"${queryName}" filetype:bitmap`,
  });

  const data = await fetchJsonWithRetry<WikimediaResponse>(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
    1
  );
  if (!data) return [];

  const pages = Object.values(data.query?.pages ?? {});
  const collected: SpeciesPhotoItem[] = [];
  const seenUrls = new Set<string>();

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;

    const mime = (info.mime ?? "").toLowerCase();
    if (mime !== "image/jpeg" && mime !== "image/png" && mime !== "image/webp") continue;
    if ((info.width ?? 0) < 280 || (info.height ?? 0) < 200) continue;

    const rawTitle = (page.title ?? "").replace(/^File:/i, "");
    const meta = info.extmetadata ?? {};
    const descText = stripHtmlTags(meta.ImageDescription?.value);
    const objName = stripHtmlTags(meta.ObjectName?.value);
    const combinedText = `${rawTitle} ${objName} ${descText}`;

    if (EXCLUDED_NON_PHOTO_REGEX.test(rawTitle) || EXCLUDED_NON_PHOTO_REGEX.test(objName)) {
      continue;
    }

    if (!matchesExactTaxonText(combinedText, genus, epithet)) {
      continue;
    }

    const licence =
      stripHtmlTags(meta.LicenseShortName?.value) ||
      stripHtmlTags(meta.UsageTerms?.value) ||
      "";

    if (!isAcceptableLicenceText(licence)) continue;

    const src = info.thumburl || info.url;
    const fullSrc = info.url || info.thumburl;
    const sourceUrl = info.descriptionurl || info.url || "";
    if (!src || !fullSrc || !sourceUrl || seenUrls.has(fullSrc)) continue;
    seenUrls.add(fullSrc);

    const photographer =
      stripHtmlTags(meta.Artist?.value) ||
      stripHtmlTags(meta.Credit?.value) ||
      "Photographer listed on Wikimedia Commons";
    const customAttribution = stripHtmlTags(meta.Attribution?.value);
    const attribution =
      customAttribution ||
      `${photographer} (${licence}) via Wikimedia Commons`;

    collected.push({
      id: `wm-${page.pageid ?? rawTitle}`,
      imageUrl: fullSrc,
      src,
      fullSrc,
      scientificSpeciesName,
      originalSource: "Wikimedia Commons",
      sourceName: "Wikimedia Commons",
      sourceUrl,
      photographerObserver: photographer.slice(0, 140),
      photographer: photographer.slice(0, 140),
      imageLicence: licence,
      licence,
      attribution: attribution.slice(0, 220),
      dateRetrieved: retrievedIso,
      reviewStatus: "CANDIDATE_UNREVIEWED",
      verificationStatus: "CANDIDATE_UNREVIEWED — WIKIMEDIA COMMONS",
      matchedTaxon: queryName,
      title: rawTitle.replace(/\.[a-z0-9]+$/i, "").replace(/_/g, " "),
    });

    if (collected.length >= 4) break;
  }

  return collected;
}

async function fetchGbifPhotos(
  binomial: string,
  scientificSpeciesName: string,
  retrievedIso: string
): Promise<SpeciesPhotoItem[]> {
  if (!binomial) return [];

  // Step 1: Strict scientific-name match against GBIF Backbone Taxonomy
  const matchParams = new URLSearchParams({
    name: binomial,
    strict: "true",
    kingdom: "Animalia",
  });

  const match = await fetchJsonWithRetry<GbifSpeciesMatchResponse>(
    `https://api.gbif.org/v1/species/match?${matchParams.toString()}`,
    1
  );

  if (
    !match?.usageKey ||
    match.matchType !== "EXACT" ||
    !match.canonicalName ||
    match.canonicalName.toLowerCase() !== binomial.toLowerCase()
  ) {
    return [];
  }

  // Step 2: Query occurrences with StillImage media for that exact GBIF taxonKey
  const occParams = new URLSearchParams({
    taxonKey: String(match.usageKey),
    mediaType: "StillImage",
    limit: "10",
  });

  const occData = await fetchJsonWithRetry<GbifOccurrenceSearchResponse>(
    `https://api.gbif.org/v1/occurrence/search?${occParams.toString()}`,
    1
  );

  if (!occData?.results?.length) return [];

  const collected: SpeciesPhotoItem[] = [];
  const seenUrls = new Set<string>();
  const targetLower = binomial.toLowerCase();

  for (const occ of occData.results) {
    const occSpecies = (occ.species || "").toLowerCase();
    const occSci = (occ.scientificName || "").toLowerCase();
    if (occSpecies !== targetLower && !occSci.startsWith(targetLower)) {
      continue;
    }

    for (const media of occ.media ?? []) {
      if (media.type && media.type !== "StillImage") continue;
      const imgUrl = (media.identifier ?? "").trim();
      if (!imgUrl.startsWith("http")) continue;
      if (EXCLUDED_NON_PHOTO_REGEX.test(imgUrl) || EXCLUDED_NON_PHOTO_REGEX.test(media.title ?? "")) {
        continue;
      }

      const rawLic = media.license || occ.license || "";
      if (!isAcceptableLicenceText(rawLic)) continue;
      if (seenUrls.has(imgUrl)) continue;
      seenUrls.add(imgUrl);

      const licence = formatGbifLicence(rawLic);
      const photographer =
        media.creator?.trim() ||
        media.rightsHolder?.trim() ||
        occ.recordedBy?.trim() ||
        "Observer listed on GBIF";
      const sourceUrl =
        media.references?.startsWith("http")
          ? media.references
          : `https://www.gbif.org/occurrence/${occ.key}`;
      const attribution = `${photographer} (${licence}) via GBIF Occurrence #${occ.key}`;

      collected.push({
        id: `gbif-${occ.key}-${collected.length + 1}`,
        imageUrl: imgUrl,
        src: imgUrl,
        fullSrc: imgUrl,
        scientificSpeciesName,
        originalSource: "GBIF",
        sourceName: "GBIF",
        sourceUrl,
        photographerObserver: photographer.slice(0, 140),
        photographer: photographer.slice(0, 140),
        imageLicence: licence,
        licence,
        attribution: attribution.slice(0, 220),
        dateRetrieved: retrievedIso,
        reviewStatus: "CANDIDATE_UNREVIEWED",
        verificationStatus: "CANDIDATE_UNREVIEWED — GBIF OCCURRENCE",
        matchedTaxon: match.canonicalName,
        title: media.title?.trim() || `${match.canonicalName} GBIF occurrence #${occ.key}`,
      });

      if (collected.length >= 4) break;
    }
    if (collected.length >= 4) break;
  }

  return collected;
}

function formatINatLicence(code?: string | null): string {
  if (!code) return "";
  const lower = code.toLowerCase();
  if (lower === "cc0") return "CC0 1.0 Public Domain";
  if (lower === "pd") return "Public Domain";
  return code.toUpperCase().replace(/-/g, " ");
}

function upgradeINatSquareUrl(url: string, size: "medium" | "large"): string {
  return url.replace(/\/square\./i, `/${size}.`);
}

async function fetchINaturalistResearchPhotos(
  binomial: string,
  scientificSpeciesName: string,
  retrievedIso: string
): Promise<SpeciesPhotoItem[]> {
  if (!binomial) return [];

  const params = new URLSearchParams({
    taxon_name: binomial,
    quality_grade: "research",
    photos: "true",
    photo_license: "cc-by,cc-by-sa,cc-by-nc,cc-by-nc-sa,cc0",
    per_page: "6",
    order_by: "votes",
  });

  const data = await fetchJsonWithRetry<INatObsResponse>(
    `https://api.inaturalist.org/v1/observations?${params.toString()}`,
    1
  );
  if (!data?.results?.length) return [];

  const collected: SpeciesPhotoItem[] = [];
  const seenIds = new Set<string>();
  const targetLower = binomial.toLowerCase();

  for (const obs of data.results) {
    const obsTaxonName = (obs.taxon?.name ?? "").trim();
    const obsTaxonLower = obsTaxonName.toLowerCase();
    if (
      obsTaxonLower !== targetLower &&
      !obsTaxonLower.startsWith(`${targetLower} `)
    ) {
      continue;
    }

    const firstLicensed = (obs.photos ?? []).find(
      (p) => p.url && ALLOWED_CC_LICENCES.has((p.license_code ?? "").toLowerCase())
    );
    if (!firstLicensed?.url) continue;

    const key = String(firstLicensed.id ?? obs.id);
    if (seenIds.has(key)) continue;
    seenIds.add(key);

    const src = upgradeINatSquareUrl(firstLicensed.url, "medium");
    const fullSrc = upgradeINatSquareUrl(firstLicensed.url, "large");
    const licence = formatINatLicence(firstLicensed.license_code);
    const observerName =
      obs.user?.name?.trim() ||
      obs.user?.login?.trim() ||
      "Observer on iNaturalist";
    const attribution = firstLicensed.attribution
      ? `${firstLicensed.attribution} via iNaturalist`
      : `${observerName} (${licence}) via iNaturalist`;

    collected.push({
      id: `inat-obs-${obs.id}-${key}`,
      imageUrl: fullSrc,
      src,
      fullSrc,
      scientificSpeciesName,
      originalSource: "iNaturalist",
      sourceName: "iNaturalist",
      sourceUrl: obs.uri || `https://www.inaturalist.org/observations/${obs.id}`,
      photographerObserver: observerName,
      photographer: observerName,
      imageLicence: licence,
      licence,
      attribution,
      dateRetrieved: retrievedIso,
      reviewStatus: "CANDIDATE_UNREVIEWED",
      verificationStatus: "CANDIDATE_UNREVIEWED — INATURALIST RESEARCH-GRADE",
      matchedTaxon: obsTaxonName || binomial,
      title: `${obsTaxonName || binomial} observation #${obs.id}`,
    });

    if (collected.length >= 4) break;
  }

  return collected;
}

export interface ExactSpeciesFetchResult {
  status: "ready" | "empty" | "offline";
  candidates: SpeciesPhotoItem[];
  sourcesChecked: Array<"Wikimedia Commons" | "GBIF" | "iNaturalist">;
  retrievedAt: string;
}

/**
 * On-demand single-species candidate photo lookup across Wikimedia Commons, GBIF, and iNaturalist.
 * NEVER triggers automatically on page load or directory render; always marks candidates CANDIDATE_UNREVIEWED.
 */
export async function fetchExactSpeciesPhotoCandidates(
  scientificName: string
): Promise<ExactSpeciesFetchResult> {
  const trimmed = scientificName.trim();
  const retrievedAt = new Date().toISOString();
  const { exactClean, binomial, genus, epithet } = normalizeScientificBinomial(trimmed);

  if (!trimmed || !genus || !epithet) {
    return { status: "empty", candidates: [], sourcesChecked: [], retrievedAt };
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { status: "offline", candidates: [], sourcesChecked: [], retrievedAt };
  }

  return enqueueTask(async () => {
    const merged: SpeciesPhotoItem[] = [];
    const seenUrls = new Set<string>();
    const sourcesChecked: Array<"Wikimedia Commons" | "GBIF" | "iNaturalist"> = [];
    let hadNetworkFailure = false;

    const pushUnique = (items: SpeciesPhotoItem[]) => {
      for (const item of items) {
        if (!seenUrls.has(item.imageUrl)) {
          seenUrls.add(item.imageUrl);
          merged.push(item);
        }
      }
    };

    // 1. Wikimedia Commons (exact scientific name, then binomial fallback if subspecies)
    try {
      sourcesChecked.push("Wikimedia Commons");
      let wm = await fetchWikimediaPhotos(exactClean, genus, epithet, trimmed, retrievedAt);
      if (wm.length === 0 && exactClean.toLowerCase() !== binomial.toLowerCase()) {
        wm = await fetchWikimediaPhotos(binomial, genus, epithet, trimmed, retrievedAt);
      }
      pushUnique(wm);
    } catch {
      hadNetworkFailure = true;
    }

    // 2. GBIF exact-match occurrences with StillImage & CC/PD licence
    try {
      sourcesChecked.push("GBIF");
      const gbif = await fetchGbifPhotos(binomial, trimmed, retrievedAt);
      pushUnique(gbif);
    } catch {
      hadNetworkFailure = true;
    }

    // 3. iNaturalist Research-Grade CC-licensed observations
    try {
      sourcesChecked.push("iNaturalist");
      const iNat = await fetchINaturalistResearchPhotos(binomial, trimmed, retrievedAt);
      pushUnique(iNat);
    } catch {
      hadNetworkFailure = true;
    }

    if (merged.length > 0) {
      return {
        status: "ready",
        candidates: merged.slice(0, 8),
        sourcesChecked,
        retrievedAt,
      };
    }

    return {
      status: hadNetworkFailure ? "offline" : "empty",
      candidates: [],
      sourcesChecked,
      retrievedAt,
    };
  });
}

export function buildRecordPhotoCandidate(
  scientificName: string,
  meta?: RecordPhotoMeta
): SpeciesPhotoItem | null {
  if (!meta?.imageUrl || !meta.imageUrl.trim()) return null;
  const cleanUrl = meta.imageUrl.trim();
  const photographer =
    meta.creatorAttribution?.trim() || "Attribution documented in species record";
  const licence = meta.imageLicence?.trim() || "See record licence";
  const isVerifiedRecord =
    (meta.verificationStatus ?? "").trim().toUpperCase() === "VERIFIED";

  return {
    id: `record-${scientificName.toLowerCase().replace(/\s+/g, "-")}`,
    imageUrl: cleanUrl,
    src: cleanUrl,
    fullSrc: cleanUrl,
    scientificSpeciesName: scientificName,
    originalSource: "Record Media",
    sourceName: "Record Media",
    sourceUrl: meta.sourceUrl?.trim() || cleanUrl,
    photographerObserver: photographer,
    photographer,
    imageLicence: licence,
    licence,
    attribution: `${photographer} (${licence})`,
    dateRetrieved: "Imported with record",
    // Never auto-approve unverified record media
    reviewStatus: isVerifiedRecord ? "PHOTO_APPROVED" : "CANDIDATE_UNREVIEWED",
    verificationStatus: isVerifiedRecord
      ? "PHOTO_APPROVED — RECORD MEDIA"
      : "CANDIDATE_UNREVIEWED — RECORD MEDIA",
    matchedTaxon: scientificName,
    title: `${scientificName} record photograph`,
  };
}
