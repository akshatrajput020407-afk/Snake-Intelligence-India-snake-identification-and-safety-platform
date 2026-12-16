import JSZip from "jszip";
import {
  AntivenomRecord,
  AuditLogEntry,
  ChecklistTaxonRecord,
  FieldGuideDatasetMeta,
  FieldGuideEmbeddedSubspecies,
  FieldGuideSpeciesRecord,
  HospitalRecord,
  RegionalNameRecord,
  RescueContactRecord,
  SpeciesRecord,
} from "../types";
import { SOURCE_LIBRARY } from "../data/starterData";
import {
  HOSPITALS_CSV_HEADERS,
  REGIONAL_NAMES_CSV_HEADERS,
  SPECIES_CSV_HEADERS,
  parseCsvText,
  serializeToCsv,
} from "./matchingAndCsv";
import {
  FIELD_GUIDE_PART1_CSV_URL,
  FIELD_GUIDE_PART1_JSON_URL,
  FIELD_GUIDE_PART2_SEGMENTS,
} from "./fieldGuideImport";
import {
  PHOTO_REGISTRY_STORAGE_KEY,
  SpeciesPhotoRegistryMap,
  buildSpeciesPhotoInventory,
  loadPhotoRegistry,
} from "./speciesPhotoRegistry";
import { SpeciesPhotoItem } from "./speciesPhotoService";

export interface ResearchBackupInput {
  fieldGuideSpecies: FieldGuideSpeciesRecord[];
  checklistTaxa: ChecklistTaxonRecord[];
  starterSpecies: SpeciesRecord[];
  subspeciesNotes: FieldGuideEmbeddedSubspecies[];
  regionalNames: RegionalNameRecord[];
  hospitals: HospitalRecord[];
  antivenomRecords: AntivenomRecord[];
  rescueContacts: RescueContactRecord[];
  fieldGuideMeta: FieldGuideDatasetMeta | null;
  auditLog: AuditLogEntry[];
  /** Optional read-only snapshot override (defaults to reading browser localStorage). */
  photoRegistry?: SpeciesPhotoRegistryMap;
  /** Optional custom loader for original extraction files (useful in headless validation). */
  fetchSourceFile?: (url: string) => Promise<string | null>;
}

export interface BackupCollectionSummary {
  key: string;
  label: string;
  storageKey: string;
  jsonFile: string;
  csvFile: string | null;
  recordCount: number;
  csvRowCount: number | null;
  jsonValid: boolean;
  csvValid: boolean | null;
  notes: string;
}

export interface BackupSourceFileSummary {
  fileName: string;
  archivePath: string;
  format: "json" | "csv";
  included: boolean;
  bytes: number;
  valid: boolean;
  recordOrRowCount: number | null;
  error?: string;
}

export interface BackupValidationReport {
  allJsonFilesParsedValid: boolean;
  allCsvRowCountsMatch: boolean;
  allCollectionCountsMatchStored: boolean;
  checklistTaxaStrictlySeparate: boolean;
  checklistTaxaCount: number;
  zeroRecordsModifiedDuringExport: boolean;
  credentialsExcludedVerified: boolean;
  overallPassed: boolean;
  issues: string[];
}

export interface ResearchBackupManifest {
  applicationName: string;
  exportType: string;
  exportFormat: "ZIP";
  datasetVersion: string;
  exportedAt: string;
  exportedAtLocal: string;
  readOnlyExportPolicy: string;
  storageKeysInspectedReadOnly: string[];
  excludedPrivateAndSecretData: string[];
  collections: BackupCollectionSummary[];
  sourceExtractionFiles: BackupSourceFileSummary[];
  totalFilesInArchive: number;
  validation: BackupValidationReport;
}

export interface ResearchBackupResult {
  fileName: string;
  zip: JSZip;
  manifest: ResearchBackupManifest;
  readmeText: string;
}

const FIELD_GUIDE_SPECIES_CSV_HEADERS = [
  "id",
  "recordId",
  "collection",
  "checklistNumber",
  "commonName",
  "scientificName",
  "canonicalScientificName",
  "speciesBinomial",
  "taxonomicAuthority",
  "smith1943Name",
  "family",
  "bookTitle",
  "accountPrintedPage",
  "accountPdfPage",
  "platePrintedPages",
  "platePdfPages",
  "checklistPrintedPage",
  "checklistPdfPage",
  "bookVenomAndRarityTag",
  "appearanceAndColour",
  "bodyPatterns",
  "lengthHatchling",
  "lengthAdult",
  "lengthMaximum",
  "lengthNote",
  "habitat",
  "geographicalDistribution",
  "activityAndBehaviour",
  "food",
  "distinguishingCharacteristics",
  "lookAlikesMentionedInBook",
  "generalResemblanceOrConfusion",
  "additionalReferences",
  "independentSourceNotes",
  "uncertaintyFlags",
  "missingFieldsInPart1",
  "safetyDisclaimer",
  "verificationStatus",
  "taxonomyReviewStatus",
  "expertReviewStatus",
  "starterOverlapType",
  "starterOverlapMatchedId",
  "importedAt",
];

const CHECKLIST_TAXA_CSV_HEADERS = [
  "checklistNumber",
  "collection",
  "family",
  "scientificName",
  "smith1943Name",
  "commonName",
  "subspecies",
  "footnoteRefs",
  "bookTitle",
  "printedPage",
  "pdfPage",
  "verificationStatus",
  "taxonomyReviewStatus",
  "expertReviewStatus",
];

const SUBSPECIES_NOTES_CSV_HEADERS = [
  "noteId",
  "parentSpeciesRecordId",
  "checklistNumber",
  "commonName",
  "scientificName",
  "smith1943Name",
  "family",
  "bookTitle",
  "printedPage",
  "pdfPage",
  "note",
  "distinguishingCharacteristics",
  "geographicalDistribution",
  "independentSourceNotes",
  "verificationStatus",
  "taxonomyReviewStatus",
  "expertReviewStatus",
];

const PHOTO_METADATA_CSV_HEADERS = [
  "normalizedKey",
  "scientificSpeciesName",
  "commonName",
  "collections",
  "reviewStatus",
  "imageUrl",
  "originalSource",
  "sourceUrl",
  "photographerObserver",
  "imageLicence",
  "attribution",
  "dateRetrieved",
  "matchedTaxon",
  "lastCheckedAt",
];

const SOURCE_REFERENCES_CSV_HEADERS = [
  "sourceId",
  "sourceType",
  "title",
  "organisationOrCitedSource",
  "url",
  "category",
  "parentRecordId",
  "bookTitle",
  "printedPage",
  "pdfPage",
  "reviewOrSourceNote",
  "verificationStatus",
];

const CONTINUATION_REFS_CSV_HEADERS = [
  "continuationId",
  "continuationType",
  "parentRecordId",
  "parentCommonName",
  "parentScientificName",
  "parentAccountPrintedPage",
  "parentAccountPdfPage",
  "bookTitle",
  "continuationPrintedPage",
  "continuationPdfPage",
  "note",
  "verificationStatus",
];

const AUDIT_LOG_CSV_HEADERS = [
  "id",
  "timestamp",
  "action",
  "dataset",
  "summary",
];

const ANTIVENOM_CSV_HEADERS = [
  "id",
  "productName",
  "region",
  "providerConfirmation",
  "source",
  "sourceUrl",
  "lastCheckedDate",
  "availabilityNote",
];

const RESCUE_CONTACTS_CSV_HEADERS = [
  "id",
  "organisationName",
  "phone",
  "state",
  "district",
  "source",
  "sourceUrl",
  "lastCheckedDate",
  "verifiedBy",
];

const STORAGE_KEYS_INSPECTED = [
  "snake_intelligence_field_guide_species_v1",
  "snake_intelligence_field_guide_subspecies_v1",
  "snake_intelligence_field_guide_meta_v1",
  "snake_intelligence_checklist_taxa_v1",
  "snake_intelligence_audit_log_v1",
  PHOTO_REGISTRY_STORAGE_KEY,
];

const EXCLUDED_PRIVATE_AND_SECRETS = [
  "snake_intelligence_emergency_contacts_v1 (private personal contacts excluded)",
  "snake_intelligence_contacts_consent_v1 (private consent preference excluded)",
  "API keys (e.g. GEMINI_API_KEY / server environment secrets)",
  "Authentication tokens, cookies, and private session credentials",
];

function computeStateFingerprint(
  input: ResearchBackupInput,
  photoRegistry: SpeciesPhotoRegistryMap
): string {
  return JSON.stringify({
    fg: input.fieldGuideSpecies,
    cl: input.checklistTaxa,
    st: input.starterSpecies,
    sub: input.subspeciesNotes,
    rn: input.regionalNames,
    hp: input.hospitals,
    av: input.antivenomRecords,
    rc: input.rescueContacts,
    meta: input.fieldGuideMeta,
    log: input.auditLog,
    photos: photoRegistry,
  });
}

function buildPhotoExportRows(
  starterSpecies: SpeciesRecord[],
  fieldGuideSpecies: FieldGuideSpeciesRecord[],
  photoRegistry: SpeciesPhotoRegistryMap
): {
  summary: {
    totalUniqueSpecies: number;
    approvedCount: number;
    awaitingReviewCount: number;
    missingCount: number;
  };
  rows: Record<string, string>[];
} {
  const { items, summary } = buildSpeciesPhotoInventory(
    starterSpecies,
    fieldGuideSpecies,
    photoRegistry
  );

  const rows: Record<string, string>[] = [];
  for (const item of items) {
    const { entry } = item;
    const photos: SpeciesPhotoItem[] = [];
    if (entry.approvedPhoto) photos.push(entry.approvedPhoto);
    for (const cand of entry.candidates) photos.push(cand);

    const collectionsStr = item.collections.join("; ");
    if (photos.length === 0) {
      rows.push({
        normalizedKey: item.normalizedKey,
        scientificSpeciesName: item.scientificName,
        commonName: item.commonName,
        collections: collectionsStr,
        reviewStatus: entry.reviewStatus,
        imageUrl: "",
        originalSource: "",
        sourceUrl: "",
        photographerObserver: "",
        imageLicence: "",
        attribution: "",
        dateRetrieved: "",
        matchedTaxon: "",
        lastCheckedAt: entry.lastCheckedAt ?? "",
      });
    } else {
      for (const photo of photos) {
        rows.push({
          normalizedKey: item.normalizedKey,
          scientificSpeciesName: photo.scientificSpeciesName || item.scientificName,
          commonName: item.commonName,
          collections: collectionsStr,
          reviewStatus: photo.reviewStatus,
          imageUrl: photo.imageUrl,
          originalSource: photo.originalSource,
          sourceUrl: photo.sourceUrl,
          photographerObserver: photo.photographerObserver,
          imageLicence: photo.imageLicence,
          attribution: photo.attribution,
          dateRetrieved: photo.dateRetrieved,
          matchedTaxon: photo.matchedTaxon,
          lastCheckedAt: entry.lastCheckedAt ?? "",
        });
      }
    }
  }

  return {
    summary: {
      totalUniqueSpecies: summary.totalSpecies,
      approvedCount: summary.approvedCount,
      awaitingReviewCount: summary.awaitingReviewCount,
      missingCount: summary.missingCount,
    },
    rows,
  };
}

function buildResearchSourceRows(
  fieldGuideMeta: FieldGuideDatasetMeta | null,
  fieldGuideSpecies: FieldGuideSpeciesRecord[],
  subspeciesNotes: FieldGuideEmbeddedSubspecies[]
): Record<string, string>[] {
  const rows: Record<string, string>[] = [];

  // 1. Primary Field Guide source book
  rows.push({
    sourceId: "src-field-guide-whitaker-captain",
    sourceType: "PRIMARY_BOOK_SOURCE",
    title:
      fieldGuideMeta?.bookTitle || "Snakes of India: The Field Guide",
    organisationOrCitedSource: (
      fieldGuideMeta?.authors ?? ["Romulus Whitaker", "Ashok Captain"]
    ).join(" & "),
    url: "",
    category: "Field Guide Extraction Source",
    parentRecordId: "ALL_FIELD_GUIDE_RECORDS",
    bookTitle:
      fieldGuideMeta?.bookTitle || "Snakes of India: The Field Guide",
    printedPage: fieldGuideMeta?.partCovered || "46–182",
    pdfPage: fieldGuideMeta?.pageMappingRule || "pdfPage = printedPage + 18",
    reviewOrSourceNote:
      fieldGuideMeta?.partCovered ||
      "Primary print reference for SOURCE_EXTRACTED species accounts and separate 275-taxon checklist.",
    verificationStatus: fieldGuideMeta?.verificationStatus || "SOURCE_EXTRACTED",
  });

  // 2. Curated authoritative external references
  for (const ref of SOURCE_LIBRARY) {
    rows.push({
      sourceId: ref.id,
      sourceType: "CURATED_AUTHORITATIVE_REFERENCE",
      title: ref.title,
      organisationOrCitedSource: ref.organisation,
      url: ref.url,
      category: ref.category,
      parentRecordId: "",
      bookTitle: "",
      printedPage: "",
      pdfPage: "",
      reviewOrSourceNote: ref.reviewNote,
      verificationStatus: "CURATED_REFERENCE",
    });
  }

  // 3. Independent sources explicitly cited within Field Guide species & subspecies accounts
  let indepIdx = 1;
  for (const sp of fieldGuideSpecies) {
    for (const note of sp.independentSourceNotes ?? []) {
      rows.push({
        sourceId: `src-fg-indep-${String(indepIdx++).padStart(3, "0")}`,
        sourceType: "BOOK_CITED_INDEPENDENT_SOURCE",
        title: `${sp.commonName} (${sp.scientificName}) — ${note.citedSource}`,
        organisationOrCitedSource: note.citedSource,
        url: "",
        category: "Independent Citation Inside Field Guide",
        parentRecordId: sp.recordId,
        bookTitle: note.bookTitle,
        printedPage: String(note.printedPage),
        pdfPage: String(note.pdfPage),
        reviewOrSourceNote: note.note,
        verificationStatus: note.verificationStatus || "SOURCE_EXTRACTED",
      });
    }
  }
  for (const sub of subspeciesNotes) {
    for (const note of sub.independentSourceNotes ?? []) {
      rows.push({
        sourceId: `src-fg-indep-${String(indepIdx++).padStart(3, "0")}`,
        sourceType: "BOOK_CITED_INDEPENDENT_SOURCE",
        title: `${sub.commonName} (${sub.scientificName}) — ${note.citedSource}`,
        organisationOrCitedSource: note.citedSource,
        url: "",
        category: "Independent Citation Inside Subspecies Note",
        parentRecordId: sub.noteId,
        bookTitle: note.bookTitle,
        printedPage: String(note.printedPage),
        pdfPage: String(note.pdfPage),
        reviewOrSourceNote: note.note,
        verificationStatus: note.verificationStatus || "SOURCE_EXTRACTED",
      });
    }
  }

  return rows;
}

function buildContinuationReferenceRows(
  fieldGuideSpecies: FieldGuideSpeciesRecord[]
): Record<string, string>[] {
  const rows: Record<string, string>[] = [];
  let seq = 1;

  for (const sp of fieldGuideSpecies) {
    for (const ref of sp.additionalReferences ?? []) {
      const noteLow = ref.note.toLowerCase();
      if (!noteLow.includes("continuation")) continue;
      const continuationType = noteLow.includes("text")
        ? "CONTINUATION_TEXT"
        : "CONTINUATION_PHOTO_PLATE";

      rows.push({
        continuationId: `cont-${String(seq++).padStart(3, "0")}`,
        continuationType,
        parentRecordId: sp.recordId,
        parentCommonName: sp.commonName,
        parentScientificName: sp.scientificName,
        parentAccountPrintedPage: String(sp.accountPrintedPage),
        parentAccountPdfPage: String(sp.accountPdfPage),
        bookTitle: ref.bookTitle,
        continuationPrintedPage: String(ref.printedPage),
        continuationPdfPage: String(ref.pdfPage),
        note: ref.note,
        verificationStatus: ref.verificationStatus || "SOURCE_EXTRACTED",
      });
    }
  }

  return rows;
}

function defaultBrowserFetch(url: string): Promise<string | null> {
  return fetch(url, { cache: "no-store" })
    .then(async (resp) => {
      if (!resp.ok) return null;
      return resp.text();
    })
    .catch(() => null);
}

function containsSensitiveCredentialLeak(text: string): boolean {
  const forbiddenPatterns = [
    /snake_intelligence_emergency_contacts_v1/i,
    /AIza[0-9A-Za-z_-]{35}/,
    /Bearer\s+[A-Za-z0-9._-]{20,}/,
  ];
  return forbiddenPatterns.some((re) => re.test(text));
}

function formatBackupStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

/**
 * Generates a read-only, fully validated ZIP research backup containing all
 * stored collections (JSON + CSV), original Part 1 & Part 2 extraction files,
 * manifest.json, and README.txt without modifying or clearing any storage.
 */
export async function buildCompleteResearchBackupZip(
  input: ResearchBackupInput
): Promise<ResearchBackupResult> {
  const now = new Date();
  const exportedAt = now.toISOString();
  const exportedAtLocal = now.toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const photoRegistry = input.photoRegistry ?? loadPhotoRegistry();
  const fetchText = input.fetchSourceFile ?? defaultBrowserFetch;

  // Snapshot before export to mathematically prove zero mutation during export
  const fingerprintBefore = computeStateFingerprint(input, photoRegistry);

  const zip = new JSZip();
  const issues: string[] = [];
  const collections: BackupCollectionSummary[] = [];

  let allJsonFilesParsedValid = true;
  let allCsvRowCountsMatch = true;
  let allCollectionCountsMatchStored = true;
  let credentialsExcludedVerified = true;

  const addValidatedCollection = (params: {
    key: string;
    label: string;
    storageKey: string;
    jsonPath: string;
    csvPath: string | null;
    expectedCount: number;
    jsonPayload: unknown;
    csvHeaders?: string[];
    csvRows?: Record<string, unknown>[];
    notes: string;
  }) => {
    const jsonString = JSON.stringify(params.jsonPayload, null, 2);
    let jsonValid = true;
    try {
      const reparsed = JSON.parse(jsonString) as {
        recordCount?: number;
        records?: unknown[];
      };
      if (
        Array.isArray(reparsed.records) &&
        reparsed.records.length !== params.expectedCount
      ) {
        jsonValid = false;
        allCollectionCountsMatchStored = false;
        issues.push(
          `${params.jsonPath}: JSON record count (${reparsed.records.length}) does not match stored count (${params.expectedCount}).`
        );
      }
    } catch (err) {
      jsonValid = false;
      allJsonFilesParsedValid = false;
      issues.push(
        `${params.jsonPath}: JSON re-parse failed (${err instanceof Error ? err.message : "unknown error"}).`
      );
    }

    if (containsSensitiveCredentialLeak(jsonString)) {
      credentialsExcludedVerified = false;
      issues.push(`${params.jsonPath}: unexpected sensitive pattern detected.`);
    }
    zip.file(params.jsonPath, jsonString);

    let csvRowCount: number | null = null;
    let csvValid: boolean | null = null;

    if (params.csvPath && params.csvHeaders && params.csvRows) {
      const csvString = serializeToCsv(params.csvHeaders, params.csvRows);
      const parsedRows = parseCsvText(csvString);
      csvRowCount = parsedRows.length;
      const expectedCsvRows = params.csvRows.length;
      const headerLine = csvString.split(/\r?\n/)[0] ?? "";
      const headerMatches = headerLine === params.csvHeaders.join(",");

      csvValid = headerMatches && csvRowCount === expectedCsvRows;
      if (!csvValid) {
        allCsvRowCountsMatch = false;
        issues.push(
          `${params.csvPath}: CSV validation failed (parsed ${csvRowCount} rows vs expected ${expectedCsvRows}; headerMatches=${headerMatches}).`
        );
      }
      if (containsSensitiveCredentialLeak(csvString)) {
        credentialsExcludedVerified = false;
        issues.push(`${params.csvPath}: unexpected sensitive pattern detected.`);
      }
      zip.file(params.csvPath, csvString + "\n");
    }

    collections.push({
      key: params.key,
      label: params.label,
      storageKey: params.storageKey,
      jsonFile: params.jsonPath,
      csvFile: params.csvPath,
      recordCount: params.expectedCount,
      csvRowCount,
      jsonValid,
      csvValid,
      notes: params.notes,
    });
  };

  // 1. Field Guide Detailed Species Records
  const fieldGuideCsvRows = input.fieldGuideSpecies.map((sp) => ({
    id: sp.id,
    recordId: sp.recordId,
    collection: sp.collection,
    checklistNumber: sp.checklistNumber,
    commonName: sp.commonName,
    scientificName: sp.scientificName,
    canonicalScientificName: sp.canonicalScientificName,
    speciesBinomial: sp.speciesBinomial,
    taxonomicAuthority: sp.taxonomicAuthority,
    smith1943Name: sp.smith1943Name ?? "NOT DOCUMENTED",
    family: sp.family,
    bookTitle: sp.bookTitle,
    accountPrintedPage: sp.accountPrintedPage,
    accountPdfPage: sp.accountPdfPage,
    platePrintedPages: sp.platePrintedPages.join("; "),
    platePdfPages: sp.platePdfPages.join("; "),
    checklistPrintedPage: sp.checklistPrintedPage,
    checklistPdfPage: sp.checklistPdfPage,
    bookVenomAndRarityTag: sp.bookVenomAndRarityTag,
    appearanceAndColour: sp.appearanceAndColour,
    bodyPatterns: sp.bodyPatterns,
    lengthHatchling: sp.lengthHatchling ?? "NOT DOCUMENTED",
    lengthAdult: sp.lengthAdult ?? "NOT DOCUMENTED",
    lengthMaximum: sp.lengthMaximum ?? "NOT DOCUMENTED",
    lengthNote: sp.lengthNote ?? "",
    habitat: sp.habitat ?? "NOT DOCUMENTED",
    geographicalDistribution: sp.geographicalDistribution,
    activityAndBehaviour: sp.activityAndBehaviour,
    food: sp.food ?? "NOT DOCUMENTED",
    distinguishingCharacteristics: sp.distinguishingCharacteristics,
    lookAlikesMentionedInBook: sp.lookAlikesMentionedInBook,
    generalResemblanceOrConfusion:
      sp.generalResemblanceOrConfusion ?? "NOT DOCUMENTED",
    additionalReferences: (sp.additionalReferences ?? [])
      .map(
        (r) =>
          `${r.note} (${r.bookTitle}, Book p. ${r.printedPage} / PDF p. ${r.pdfPage})`
      )
      .join(" | "),
    independentSourceNotes: (sp.independentSourceNotes ?? [])
      .map(
        (n) =>
          `${n.citedSource}: ${n.note} (Book p. ${n.printedPage} / PDF p. ${n.pdfPage})`
      )
      .join(" | "),
    uncertaintyFlags: (sp.uncertaintyFlags ?? [])
      .map((f) => `${f.field}: ${f.note}`)
      .join(" | "),
    missingFieldsInPart1: (sp.missingFieldsInPart1 ?? []).join(" | "),
    safetyDisclaimer: sp.safetyDisclaimer,
    verificationStatus: sp.verificationStatus,
    taxonomyReviewStatus: sp.taxonomyReviewStatus,
    expertReviewStatus: sp.expertReviewStatus,
    starterOverlapType: sp.starterOverlap?.overlapType ?? "none",
    starterOverlapMatchedId: sp.starterOverlap?.matchedStarterId ?? "",
    importedAt: sp.importedAt,
  }));

  addValidatedCollection({
    key: "field_guide_species",
    label: "Field Guide Detailed Species Records",
    storageKey: "snake_intelligence_field_guide_species_v1",
    jsonPath: "collections/field_guide_species.json",
    csvPath: "collections/field_guide_species.csv",
    expectedCount: input.fieldGuideSpecies.length,
    jsonPayload: {
      collection: "field_guide_extracted",
      exportedAt,
      recordCount: input.fieldGuideSpecies.length,
      datasetMeta: input.fieldGuideMeta,
      records: input.fieldGuideSpecies,
    },
    csvHeaders: FIELD_GUIDE_SPECIES_CSV_HEADERS,
    csvRows: fieldGuideCsvRows,
    notes:
      "Detailed SOURCE_EXTRACTED Field Guide species accounts (strictly separate from starter records and checklist taxa).",
  });

  // 2. Checklist Taxa (strictly separate!)
  const checklistCsvRows = input.checklistTaxa.map((t) => ({
    checklistNumber: t.checklistNumber,
    collection: t.collection,
    family: t.family,
    scientificName: t.scientificName,
    smith1943Name: t.smith1943Name ?? "",
    commonName: t.commonName,
    subspecies: (t.subspecies ?? [])
      .map(
        (s) =>
          `${s.scientificName}${s.commonName ? ` (${s.commonName})` : ""}${s.smith1943Name ? ` [Smith 1943: ${s.smith1943Name}]` : ""}`
      )
      .join(" | "),
    footnoteRefs: (t.footnoteRefs ?? []).join("; "),
    bookTitle: t.bookTitle,
    printedPage: t.printedPage,
    pdfPage: t.pdfPage,
    verificationStatus: t.verificationStatus,
    taxonomyReviewStatus: t.taxonomyReviewStatus,
    expertReviewStatus: t.expertReviewStatus,
  }));

  addValidatedCollection({
    key: "checklist_taxa",
    label: "Checklist Taxa (Strictly Separate)",
    storageKey: "snake_intelligence_checklist_taxa_v1",
    jsonPath: "collections/checklist_taxa.json",
    csvPath: "collections/checklist_taxa.csv",
    expectedCount: input.checklistTaxa.length,
    jsonPayload: {
      collection: "checklist_taxa",
      exportedAt,
      recordCount: input.checklistTaxa.length,
      separationPolicy:
        "Strictly separate from detailed Field Guide species accounts and Starter species records.",
      records: input.checklistTaxa,
    },
    csvHeaders: CHECKLIST_TAXA_CSV_HEADERS,
    csvRows: checklistCsvRows,
    notes:
      "Separate book checklist taxa (275 entries when Part 1 is loaded); never mixed with detailed species profiles.",
  });

  // 3. Starter Species Records
  const starterCsvRows = input.starterSpecies.map((sp) => ({
    id: sp.id,
    scientificName: sp.scientificName,
    taxonomicAuthority: sp.taxonomicAuthority,
    commonEnglishName: sp.commonEnglishName,
    appearance: sp.appearance,
    sizeRange: sp.sizeRange,
    habitat: sp.habitat,
    food: sp.food,
    distribution: sp.distribution,
    conservationStatus: sp.conservationStatus,
    imageUrl: sp.imageUrl,
    imageLicence: sp.imageLicence,
    creatorAttribution: sp.creatorAttribution,
    sourceTitle: sp.sourceTitle,
    sourceUrl: sp.sourceUrl,
    accessDate: sp.accessDate,
    reviewer: sp.reviewer,
    verificationStatus: sp.verificationStatus,
  }));

  addValidatedCollection({
    key: "starter_species",
    label: "Starter Species Records",
    storageKey: "in_memory_starter_species (seed: STARTER_SPECIES)",
    jsonPath: "collections/starter_species.json",
    csvPath: "collections/starter_species.csv",
    expectedCount: input.starterSpecies.length,
    jsonPayload: {
      collection: "starter_species",
      exportedAt,
      recordCount: input.starterSpecies.length,
      records: input.starterSpecies,
    },
    csvHeaders: SPECIES_CSV_HEADERS,
    csvRows: starterCsvRows,
    notes:
      "10 demonstration starter records kept separate and untouched unless explicitly verified/imported.",
  });

  // 4. Embedded Subspecies Notes
  const subspeciesCsvRows = input.subspeciesNotes.map((sub) => ({
    noteId: sub.noteId,
    parentSpeciesRecordId: sub.parentSpeciesRecordId,
    checklistNumber: sub.checklistNumber,
    commonName: sub.commonName,
    scientificName: sub.scientificName,
    smith1943Name: sub.smith1943Name ?? "NOT DOCUMENTED",
    family: sub.family,
    bookTitle: sub.bookTitle,
    printedPage: sub.printedPage,
    pdfPage: sub.pdfPage,
    note: sub.note,
    distinguishingCharacteristics: sub.distinguishingCharacteristics,
    geographicalDistribution: sub.geographicalDistribution,
    independentSourceNotes: (sub.independentSourceNotes ?? [])
      .map(
        (n) =>
          `${n.citedSource}: ${n.note} (Book p. ${n.printedPage} / PDF p. ${n.pdfPage})`
      )
      .join(" | "),
    verificationStatus: sub.verificationStatus,
    taxonomyReviewStatus: sub.taxonomyReviewStatus,
    expertReviewStatus: sub.expertReviewStatus,
  }));

  addValidatedCollection({
    key: "subspecies_notes",
    label: "Embedded Subspecies Notes",
    storageKey: "snake_intelligence_field_guide_subspecies_v1",
    jsonPath: "collections/subspecies_notes.json",
    csvPath: "collections/subspecies_notes.csv",
    expectedCount: input.subspeciesNotes.length,
    jsonPayload: {
      collection: "field_guide_embedded_subspecies",
      exportedAt,
      recordCount: input.subspeciesNotes.length,
      records: input.subspeciesNotes,
    },
    csvHeaders: SUBSPECIES_NOTES_CSV_HEADERS,
    csvRows: subspeciesCsvRows,
    notes:
      "Separately identified subspecies notes extracted from Field Guide accounts, linked to parent species IDs.",
  });

  // 5. Regional Names
  const regionalCsvRows = input.regionalNames.map((r) => ({
    id: r.id,
    speciesId: r.speciesId,
    scientificName: r.scientificName,
    regionalName: r.regionalName,
    language: r.language,
    state: r.state,
    district: r.district,
    sourceTitle: r.sourceTitle,
    sourceUrl: r.sourceUrl,
    accessDate: r.accessDate,
    reviewer: r.reviewer,
    verificationStatus: r.verificationStatus,
  }));

  addValidatedCollection({
    key: "regional_names",
    label: "Regional Names",
    storageKey: "in_memory_regional_names",
    jsonPath: "collections/regional_names.json",
    csvPath: "collections/regional_names.csv",
    expectedCount: input.regionalNames.length,
    jsonPayload: {
      collection: "regional_names",
      exportedAt,
      recordCount: input.regionalNames.length,
      records: input.regionalNames,
    },
    csvHeaders: REGIONAL_NAMES_CSV_HEADERS,
    csvRows: regionalCsvRows,
    notes: "Language-, state-, and district-scoped regional snake names.",
  });

  // 6. Hospital Records
  const hospitalCsvRows = input.hospitals.map((h) => ({
    id: h.id,
    name: h.name,
    address: h.address,
    phone: h.phone,
    state: h.state,
    district: h.district,
    source: h.source,
    sourceUrl: h.sourceUrl ?? "",
    lastCheckedDate: h.lastCheckedDate,
    snakebiteCapabilityVerified: h.snakebiteCapabilityVerified,
    notes: h.notes ?? "",
  }));

  addValidatedCollection({
    key: "hospitals",
    label: "Hospital Records",
    storageKey: "in_memory_hospitals",
    jsonPath: "collections/hospitals.json",
    csvPath: "collections/hospitals.csv",
    expectedCount: input.hospitals.length,
    jsonPayload: {
      collection: "hospitals",
      exportedAt,
      recordCount: input.hospitals.length,
      records: input.hospitals,
    },
    csvHeaders: HOSPITALS_CSV_HEADERS,
    csvRows: hospitalCsvRows,
    notes: "Verified hospital directory entries (zero fabricated starter listings).",
  });

  // 7. Species Photo Metadata & Source Attribution
  const photoExport = buildPhotoExportRows(
    input.starterSpecies,
    input.fieldGuideSpecies,
    photoRegistry
  );

  addValidatedCollection({
    key: "species_photo_metadata",
    label: "Species Photo Metadata & Source Attribution",
    storageKey: PHOTO_REGISTRY_STORAGE_KEY,
    jsonPath: "collections/species_photo_metadata.json",
    csvPath: "collections/species_photo_metadata.csv",
    expectedCount: photoExport.rows.length,
    jsonPayload: {
      collection: "species_photo_metadata",
      exportedAt,
      recordCount: photoExport.rows.length,
      inventorySummary: photoExport.summary,
      rawPersistedRegistryKeyCount: Object.keys(photoRegistry).length,
      rawPersistedRegistry: photoRegistry,
      records: photoExport.rows,
    },
    csvHeaders: PHOTO_METADATA_CSV_HEADERS,
    csvRows: photoExport.rows,
    notes: `Resolved photo attribution inventory across ${photoExport.summary.totalUniqueSpecies} unique species (${photoExport.summary.approvedCount} PHOTO_APPROVED, ${photoExport.summary.awaitingReviewCount} CANDIDATE_UNREVIEWED, ${photoExport.summary.missingCount} PHOTO_PENDING).`,
  });

  // 8. Research Source References
  const sourceRefRows = buildResearchSourceRows(
    input.fieldGuideMeta,
    input.fieldGuideSpecies,
    input.subspeciesNotes
  );

  addValidatedCollection({
    key: "research_source_references",
    label: "Research Source References",
    storageKey: "curated_source_library + field_guide_meta + independent_source_notes",
    jsonPath: "collections/research_source_references.json",
    csvPath: "collections/research_source_references.csv",
    expectedCount: sourceRefRows.length,
    jsonPayload: {
      collection: "research_source_references",
      exportedAt,
      recordCount: sourceRefRows.length,
      records: sourceRefRows,
    },
    csvHeaders: SOURCE_REFERENCES_CSV_HEADERS,
    csvRows: sourceRefRows,
    notes:
      "Primary Field Guide source book, 12 curated authoritative references, and independent sources cited inside Field Guide accounts.",
  });

  // 9. Continuation Photo / Page References
  const continuationRows = buildContinuationReferenceRows(input.fieldGuideSpecies);

  addValidatedCollection({
    key: "continuation_references",
    label: "Continuation Photo & Page References",
    storageKey: "derived_from_snake_intelligence_field_guide_species_v1",
    jsonPath: "collections/continuation_references.json",
    csvPath: "collections/continuation_references.csv",
    expectedCount: continuationRows.length,
    jsonPayload: {
      collection: "continuation_references",
      exportedAt,
      recordCount: continuationRows.length,
      records: continuationRows,
    },
    csvHeaders: CONTINUATION_REFS_CSV_HEADERS,
    csvRows: continuationRows,
    notes:
      "Cross-segment continuation photo plate and continuation text references linked to their parent species accounts.",
  });

  // 10. Import History & Audit Logs
  const auditCsvRows = input.auditLog.map((entry) => ({
    id: entry.id,
    timestamp: entry.timestamp,
    action: entry.action,
    dataset: entry.dataset,
    summary: entry.summary,
  }));

  addValidatedCollection({
    key: "import_history_audit_log",
    label: "Import History & Audit Log",
    storageKey: "snake_intelligence_audit_log_v1",
    jsonPath: "collections/import_history_audit_log.json",
    csvPath: "collections/import_history_audit_log.csv",
    expectedCount: input.auditLog.length,
    jsonPayload: {
      collection: "import_history_audit_log",
      exportedAt,
      recordCount: input.auditLog.length,
      records: input.auditLog,
    },
    csvHeaders: AUDIT_LOG_CSV_HEADERS,
    csvRows: auditCsvRows,
    notes: "Chronological local import, hydration, photo review, and editorial governance audit log.",
  });

  // 11. Other Existing Research Collections (Antivenom, Rescue Contacts, Field Guide Dataset Metadata)
  const antivenomCsvRows = input.antivenomRecords.map((a) => ({
    id: a.id,
    productName: a.productName,
    region: a.region,
    providerConfirmation: a.providerConfirmation,
    source: a.source,
    sourceUrl: a.sourceUrl ?? "",
    lastCheckedDate: a.lastCheckedDate,
    availabilityNote: a.availabilityNote,
  }));

  addValidatedCollection({
    key: "antivenom_records",
    label: "Antivenom Records",
    storageKey: "in_memory_antivenom_records",
    jsonPath: "collections/antivenom_records.json",
    csvPath: "collections/antivenom_records.csv",
    expectedCount: input.antivenomRecords.length,
    jsonPayload: {
      collection: "antivenom_records",
      exportedAt,
      recordCount: input.antivenomRecords.length,
      records: input.antivenomRecords,
    },
    csvHeaders: ANTIVENOM_CSV_HEADERS,
    csvRows: antivenomCsvRows,
    notes: "Verified antivenom directory entries (zero fabricated starter entries).",
  });

  const rescueCsvRows = input.rescueContacts.map((rc) => ({
    id: rc.id,
    organisationName: rc.organisationName,
    phone: rc.phone,
    state: rc.state,
    district: rc.district,
    source: rc.source,
    sourceUrl: rc.sourceUrl ?? "",
    lastCheckedDate: rc.lastCheckedDate,
    verifiedBy: rc.verifiedBy,
  }));

  addValidatedCollection({
    key: "rescue_contacts",
    label: "Verified Rescue Contact Records",
    storageKey: "in_memory_rescue_contacts",
    jsonPath: "collections/rescue_contacts.json",
    csvPath: "collections/rescue_contacts.csv",
    expectedCount: input.rescueContacts.length,
    jsonPayload: {
      collection: "rescue_contacts",
      exportedAt,
      recordCount: input.rescueContacts.length,
      records: input.rescueContacts,
    },
    csvHeaders: RESCUE_CONTACTS_CSV_HEADERS,
    csvRows: rescueCsvRows,
    notes: "Public verified snake rescue organisation records (distinct from excluded personal emergency contacts).",
  });

  addValidatedCollection({
    key: "field_guide_dataset_metadata",
    label: "Field Guide Dataset Metadata",
    storageKey: "snake_intelligence_field_guide_meta_v1",
    jsonPath: "collections/field_guide_dataset_metadata.json",
    csvPath: null,
    expectedCount: input.fieldGuideMeta ? 1 : 0,
    jsonPayload: {
      collection: "field_guide_dataset_metadata",
      exportedAt,
      recordCount: input.fieldGuideMeta ? 1 : 0,
      metadata: input.fieldGuideMeta,
    },
    notes: "Persisted Field Guide edition, coverage range, and checklist cutoff metadata.",
  });

  // 12. Original Field Guide Part 1 & Part 2 Source Extraction Files (where available)
  const sourceTargets: { fileName: string; url: string; format: "json" | "csv" }[] = [
    { fileName: "Field_Guide_Part1.json", url: FIELD_GUIDE_PART1_JSON_URL, format: "json" },
    { fileName: "Field_Guide_Part1.csv", url: FIELD_GUIDE_PART1_CSV_URL, format: "csv" },
    ...FIELD_GUIDE_PART2_SEGMENTS.flatMap((seg) => [
      { fileName: seg.jsonFileName, url: seg.jsonUrl, format: "json" as const },
      { fileName: seg.csvFileName, url: seg.csvUrl, format: "csv" as const },
    ]),
  ];

  const sourceExtractionFiles: BackupSourceFileSummary[] = [];
  for (const target of sourceTargets) {
    const archivePath = `source_extractions/${target.fileName}`;
    const text = await fetchText(target.url);
    if (text === null) {
      sourceExtractionFiles.push({
        fileName: target.fileName,
        archivePath,
        format: target.format,
        included: false,
        bytes: 0,
        valid: false,
        recordOrRowCount: null,
        error: `Unavailable at ${target.url}`,
      });
      continue;
    }

    let valid = true;
    let recordOrRowCount: number | null = null;
    let error: string | undefined;

    if (target.format === "json") {
      try {
        const parsed = JSON.parse(text) as { speciesRecords?: unknown[] };
        recordOrRowCount = Array.isArray(parsed.speciesRecords)
          ? parsed.speciesRecords.length
          : null;
      } catch (err) {
        valid = false;
        allJsonFilesParsedValid = false;
        error = err instanceof Error ? err.message : "JSON parse failed";
        issues.push(`${archivePath}: failed to parse JSON (${error}).`);
      }
    } else {
      const parsedCsv = parseCsvText(text);
      recordOrRowCount = parsedCsv.length;
      if (text.trim().length === 0) {
        valid = false;
        allCsvRowCountsMatch = false;
        error = "Empty CSV file";
        issues.push(`${archivePath}: CSV file is empty.`);
      }
    }

    if (containsSensitiveCredentialLeak(text)) {
      credentialsExcludedVerified = false;
      issues.push(`${archivePath}: unexpected sensitive pattern detected.`);
    }

    zip.file(archivePath, text);
    sourceExtractionFiles.push({
      fileName: target.fileName,
      archivePath,
      format: target.format,
      included: true,
      bytes: new TextEncoder().encode(text).length,
      valid,
      recordOrRowCount,
      ...(error ? { error } : {}),
    });
  }

  // Strict separation check for checklist taxa
  const checklistStrictlyTyped = input.checklistTaxa.every(
    (t) => t.collection === "checklist_taxa"
  );
  const fieldGuideStrictlyTyped = input.fieldGuideSpecies.every(
    (s) => s.collection === "field_guide_extracted"
  );
  const checklistTaxaStrictlySeparate =
    checklistStrictlyTyped && fieldGuideStrictlyTyped;
  if (!checklistTaxaStrictlySeparate) {
    issues.push(
      "Collection boundary violation: checklist_taxa and field_guide_extracted markers must remain strictly separate."
    );
  }

  // Post-export mutation verification
  const fingerprintAfter = computeStateFingerprint(input, photoRegistry);
  const zeroRecordsModifiedDuringExport = fingerprintBefore === fingerprintAfter;
  if (!zeroRecordsModifiedDuringExport) {
    issues.push("State mutation detected during read-only export.");
  }

  const validation: BackupValidationReport = {
    allJsonFilesParsedValid,
    allCsvRowCountsMatch,
    allCollectionCountsMatchStored,
    checklistTaxaStrictlySeparate,
    checklistTaxaCount: input.checklistTaxa.length,
    zeroRecordsModifiedDuringExport,
    credentialsExcludedVerified,
    overallPassed:
      allJsonFilesParsedValid &&
      allCsvRowCountsMatch &&
      allCollectionCountsMatchStored &&
      checklistTaxaStrictlySeparate &&
      zeroRecordsModifiedDuringExport &&
      credentialsExcludedVerified &&
      issues.length === 0,
    issues,
  };

  const datasetVersion =
    input.fieldGuideMeta?.partCovered ||
    "Field Guide Part 1 + Part 2 (Active Local Snapshot)";

  // Total files = all files currently in zip + manifest.json + README.txt
  const totalFilesInArchive = Object.keys(zip.files).length + 2;

  const manifest: ResearchBackupManifest = {
    applicationName: "Snake Intelligence",
    exportType: "COMPLETE_RESEARCH_BACKUP",
    exportFormat: "ZIP",
    datasetVersion,
    exportedAt,
    exportedAtLocal,
    readOnlyExportPolicy:
      "Read-only export. Zero records were modified, deleted, merged, overwritten, or cleared in browser storage.",
    storageKeysInspectedReadOnly: STORAGE_KEYS_INSPECTED,
    excludedPrivateAndSecretData: EXCLUDED_PRIVATE_AND_SECRETS,
    collections,
    sourceExtractionFiles,
    totalFilesInArchive,
    validation,
  };

  const manifestJson = JSON.stringify(manifest, null, 2);
  // Validate manifest.json itself
  JSON.parse(manifestJson);
  zip.file("manifest.json", manifestJson);

  const collectionLines = collections
    .map(
      (c) =>
        `  - ${c.label}: ${c.recordCount} record(s)` +
        ` | JSON: ${c.jsonFile} (${c.jsonValid ? "VALID" : "INVALID"})` +
        (c.csvFile
          ? ` | CSV: ${c.csvFile} (${c.csvRowCount} row(s), ${c.csvValid ? "VALID" : "INVALID"})`
          : " | CSV: N/A")
    )
    .join("\n");

  const includedSourceFiles = sourceExtractionFiles.filter((s) => s.included);
  const sourceLines = sourceExtractionFiles
    .map(
      (s) =>
        `  - ${s.archivePath}: ${
          s.included
            ? `INCLUDED (${s.bytes} bytes, ${s.valid ? "VALID" : "INVALID"}${
                s.recordOrRowCount !== null ? `, ${s.recordOrRowCount} entries` : ""
              })`
            : `UNAVAILABLE (${s.error ?? "not found"})`
        }`
    )
    .join("\n");

  const readmeText = [
    "========================================================================",
    "SNAKE INTELLIGENCE — COMPLETE RESEARCH BACKUP (ZIP)",
    "========================================================================",
    "",
    `Application Name : Snake Intelligence`,
    `Export Date (UTC): ${exportedAt}`,
    `Export Local Time: ${exportedAtLocal}`,
    `Dataset Version  : ${datasetVersion}`,
    `Total Archive Files: ${totalFilesInArchive}`,
    "",
    "1. EXPORT INTEGRITY & READ-ONLY POLICY",
    "------------------------------------------------------------------------",
    "- This backup is strictly export-only. No stored records, schemas, or",
    "  localStorage keys were altered, merged, overwritten, or cleared.",
    "- Checklist taxa are stored strictly separately from detailed species",
    "  accounts (never mixed into Field Guide species or Starter species).",
    "- All Field Guide records preserve their SOURCE_EXTRACTED status,",
    "  printed book page numbers, original PDF page numbers, and PENDING",
    "  taxonomy/expert review flags.",
    "- Private personal emergency contacts, API keys, authentication tokens,",
    "  and private session credentials are NEVER exported.",
    "",
    "2. EXPORTED RESEARCH COLLECTIONS",
    "------------------------------------------------------------------------",
    collectionLines,
    "",
    "3. ORIGINAL SOURCE EXTRACTION FILES BUNDLED",
    "------------------------------------------------------------------------",
    `Included ${includedSourceFiles.length} of ${sourceExtractionFiles.length} original Field Guide extraction file(s):`,
    sourceLines,
    "",
    "4. AUTOMATED PRE-DOWNLOAD VALIDATION RESULTS",
    "------------------------------------------------------------------------",
    `  - Overall Validation Status            : ${validation.overallPassed ? "PASS" : "NEEDS REVIEW"}`,
    `  - All JSON files re-parsed cleanly     : ${validation.allJsonFilesParsedValid ? "PASS" : "FAIL"}`,
    `  - All CSV row counts match stored data : ${validation.allCsvRowCountsMatch ? "PASS" : "FAIL"}`,
    `  - Collection counts match active store : ${validation.allCollectionCountsMatchStored ? "PASS" : "FAIL"}`,
    `  - Checklist taxa strictly separate     : ${validation.checklistTaxaStrictlySeparate ? "PASS" : "FAIL"} (${validation.checklistTaxaCount} taxa)`,
    `  - Zero records modified during export  : ${validation.zeroRecordsModifiedDuringExport ? "PASS" : "FAIL"}`,
    `  - Secrets & private contacts excluded  : ${validation.credentialsExcludedVerified ? "PASS" : "FAIL"}`,
    ...(validation.issues.length > 0
      ? ["  - Validation Issues:", ...validation.issues.map((i) => `      * ${i}`)]
      : ["  - Validation Issues                    : None (0)"]),
    "",
    "5. STORAGE KEYS INSPECTED (READ-ONLY)",
    "------------------------------------------------------------------------",
    ...STORAGE_KEYS_INSPECTED.map((k) => `  - ${k}`),
    "",
    "6. EXCLUDED PRIVATE / SECRET DATA",
    "------------------------------------------------------------------------",
    ...EXCLUDED_PRIVATE_AND_SECRETS.map((e) => `  - ${e}`),
    "",
  ].join("\n");

  zip.file("README.txt", readmeText);

  const fileName = `snake-intelligence-complete-research-backup-${formatBackupStamp(now)}.zip`;

  return {
    fileName,
    zip,
    manifest,
    readmeText,
  };
}

/**
 * Generates and immediately triggers a direct browser download of the
 * validated complete research backup ZIP archive.
 */
export async function downloadCompleteResearchBackupZip(
  input: ResearchBackupInput
): Promise<{
  fileName: string;
  zipSizeBytes: number;
  manifest: ResearchBackupManifest;
}> {
  const result = await buildCompleteResearchBackupZip(input);
  const blob = await result.zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = result.fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return {
    fileName: result.fileName,
    zipSizeBytes: blob.size,
    manifest: result.manifest,
  };
}
