import {
  ChecklistTaxonRecord,
  FieldGuideDatasetMeta,
  FieldGuideEmbeddedSubspecies,
  FieldGuideIndependentSourceNote,
  FieldGuideOverlapInfo,
  FieldGuideSpeciesRecord,
  SpeciesRecord,
} from "../types";

export const FIELD_GUIDE_PART1_JSON_URL = "/Field_Guide_Part1.json";
export const FIELD_GUIDE_PART1_CSV_URL = "/Field_Guide_Part1.csv";

export interface FieldGuidePart2SegmentDescriptor {
  segmentId: string;
  label: string;
  pdfPageRange: string;
  printedPageRange: string;
  jsonUrl: string;
  csvUrl: string;
  jsonFileName: string;
  csvFileName: string;
}

export const FIELD_GUIDE_PART2_SEGMENTS: FieldGuidePart2SegmentDescriptor[] = [
  {
    segmentId: "PART2_PDF_101-120",
    label: "Part 2 · Segment 1 (PDF pp. 101–120 / Book pp. 83–102)",
    pdfPageRange: "101–120",
    printedPageRange: "83–102",
    jsonUrl: "/Field_Guide_Part2_101-120.json",
    csvUrl: "/Field_Guide_Part2_101-120.csv",
    jsonFileName: "Field_Guide_Part2_101-120.json",
    csvFileName: "Field_Guide_Part2_101-120.csv",
  },
  {
    segmentId: "PART2_PDF_121-140",
    label: "Part 2 · Segment 2 (PDF pp. 121–140 / Book pp. 103–122)",
    pdfPageRange: "121–140",
    printedPageRange: "103–122",
    jsonUrl: "/Field_Guide_Part2_121-140.json",
    csvUrl: "/Field_Guide_Part2_121-140.csv",
    jsonFileName: "Field_Guide_Part2_121-140.json",
    csvFileName: "Field_Guide_Part2_121-140.csv",
  },
  {
    segmentId: "PART2_PDF_141-160",
    label: "Part 2 · Segment 3 (PDF pp. 141–160 / Book pp. 123–142)",
    pdfPageRange: "141–160",
    printedPageRange: "123–142",
    jsonUrl: "/Field_Guide_Part2_141-160.json",
    csvUrl: "/Field_Guide_Part2_141-160.csv",
    jsonFileName: "Field_Guide_Part2_141-160.json",
    csvFileName: "Field_Guide_Part2_141-160.csv",
  },
  {
    segmentId: "PART2_PDF_161-180",
    label: "Part 2 · Segment 4 (PDF pp. 161–180 / Book pp. 143–162)",
    pdfPageRange: "161–180",
    printedPageRange: "143–162",
    jsonUrl: "/Field_Guide_Part2_161-180.json",
    csvUrl: "/Field_Guide_Part2_161-180.csv",
    jsonFileName: "Field_Guide_Part2_161-180.json",
    csvFileName: "Field_Guide_Part2_161-180.csv",
  },
  {
    segmentId: "PART2_PDF_181-200",
    label: "Part 2 · Segment 5 (PDF pp. 181–200 / Book pp. 163–182)",
    pdfPageRange: "181–200",
    printedPageRange: "163–182",
    jsonUrl: "/Field_Guide_Part2_181-200.json",
    csvUrl: "/Field_Guide_Part2_181-200.csv",
    jsonFileName: "Field_Guide_Part2_181-200.json",
    csvFileName: "Field_Guide_Part2_181-200.csv",
  },
];

/**
 * Separate pending batch (PDF pp. 201–240 / Book pp. 183–222).
 * Kept strictly outside FIELD_GUIDE_PART2_SEGMENTS so it is NEVER
 * auto-imported until explicit final import approval is granted.
 */
export const FIELD_GUIDE_PENDING_BATCH_201_240: FieldGuidePart2SegmentDescriptor = {
  segmentId: "PART2_PDF_201-240",
  label: "Part 2 · Batch 201–240 (PDF pp. 201–240 / Book pp. 183–222)",
  pdfPageRange: "201–240",
  printedPageRange: "183–222",
  jsonUrl: "/Field_Guide_Part2_201-240.json",
  csvUrl: "/Field_Guide_Part2_201-240.csv",
  jsonFileName: "Field_Guide_Part2_201-240.json",
  csvFileName: "Field_Guide_Part2_201-240.csv",
};

interface RawFact<T = string | null> {
  value: T;
  checklistNameWithAuthority?: string;
  bookTitle?: string;
  printedPage?: number;
  pdfPage?: number;
  verificationStatus?: string;
  uncertaintyFlag?: boolean;
  reviewNote?: string;
  note?: string;
}

interface RawFieldGuideSpecies {
  recordId: string;
  checklistNumber: number;
  checklistReference: {
    bookTitle: string;
    printedPage: number;
    pdfPage: number;
    verificationStatus: string;
  };
  accountReference: {
    bookTitle: string;
    sourceAttachment?: string;
    printedPage: number;
    pdfPage: number;
    platePrintedPages?: number[];
    platePdfPages?: number[];
    additionalReferences?: {
      note: string;
      bookTitle: string;
      printedPage: number;
      pdfPage: number;
      verificationStatus: string;
    }[];
    verificationStatus: string;
  };
  verificationStatus: string;
  reviewStatus?: {
    taxonomyReview?: string;
    expertReview?: string;
  };
  safetyDisclaimer?: string;
  commonName: RawFact<string>;
  scientificName: RawFact<string>;
  smith1943Name?: RawFact<string | null>;
  family: RawFact<string>;
  bookVenomAndRarityTag?: RawFact<string>;
  appearanceAndColour: RawFact<string>;
  bodyPatterns: RawFact<string>;
  length?: {
    hatchling?: RawFact<string | null>;
    hatchlingOrBirth?: RawFact<string | null>;
    adult?: RawFact<string | null>;
    maximum?: RawFact<string | null>;
    note?: RawFact<string | null>;
  };
  scalation?: RawFact<string | null>;
  habitat?: RawFact<string | null>;
  geographicalDistribution: RawFact<string>;
  activityAndBehaviour: RawFact<string>;
  food?: RawFact<string | null>;
  distinguishingCharacteristics: RawFact<string>;
  lookAlikesMentionedInBook?: RawFact<string>;
  generalResemblanceOrConfusion?: RawFact<string | null>;
  independentSourceNotes?: FieldGuideIndependentSourceNote[];
  uncertaintyFlags?: (string | { field: string; note: string })[];
  missingFieldsInPart1?: string[];
  missingFieldsNotDocumented?: string[];
}

interface RawEmbeddedSubspecies {
  noteId: string;
  parentSpeciesRecordId: string;
  checklistNumber: number;
  commonName: RawFact<string>;
  scientificName: RawFact<string>;
  smith1943Name?: RawFact<string | null>;
  family: RawFact<string>;
  accountReference: {
    bookTitle: string;
    printedPage: number;
    pdfPage: number;
    note?: string;
  };
  distinguishingCharacteristics?: RawFact<string>;
  geographicalDistribution?: RawFact<string>;
  subspeciesNote?: RawFact<string>;
  independentSourceNotes?: FieldGuideIndependentSourceNote[];
  verificationStatus?: string;
  reviewStatus?: {
    taxonomyReview?: string;
    expertReview?: string;
  };
}

interface RawChecklistTaxon {
  checklistNumber: number;
  family: string;
  scientificName: string;
  smith1943Name: string | null;
  commonName: string;
  subspecies?: {
    scientificName: string;
    smith1943Name: string | null;
    commonName: string | null;
  }[];
  footnoteRefs?: string[];
  bookTitle: string;
  printedPage: number;
  pdfPage: number;
}

interface RawFieldGuidePart1Json {
  datasetMetadata: {
    datasetName: string;
    sourceBook: {
      title: string;
      authors: string[];
    };
    partCovered: string;
    pageMappingRule: string;
    countDiscrepancyAudit?: {
      explanation?: string;
    };
  };
  speciesRecords: RawFieldGuideSpecies[];
  embeddedSubspeciesNotes?: RawEmbeddedSubspecies[];
  checklistSection: {
    printedPageRange: string;
    pdfPageRange: string;
    cutoffDateInBook: string;
    totalTaxa: number;
    taxa: RawChecklistTaxon[];
  };
}

interface RawPart2PageCoverageEntry {
  filePage?: number;
  originalPdfPage?: number;
  printedPage?: number;
  contentType?: string;
  species?: string;
  recordRef?: string;
}

interface RawContinuationTextUpdate {
  targetRecordId: string;
  commonName?: string;
  scientificName?: string;
  continuationPrintedPage: number;
  continuationPdfPage: number;
  bookTitle?: string;
  geographicalDistribution?: RawFact<string>;
  lookAlikesMentionedInBook?: RawFact<string>;
  habitat?: RawFact<string>;
  activityAndBehaviour?: RawFact<string>;
  food?: RawFact<string>;
  generalResemblanceOrConfusion?: RawFact<string>;
  additionalReferences?: {
    note: string;
    bookTitle: string;
    printedPage: number;
    pdfPage: number;
    verificationStatus: string;
  }[];
  verificationStatus?: string;
}

interface RawFieldGuidePart2SegmentJson {
  datasetMetadata: {
    datasetName?: string;
    segmentId?: string;
    sourceBook?: {
      title?: string;
      authors?: string[];
    };
    partCovered?: string;
    pageMappingRule?: string;
    verificationStatus?: string;
    reviewStatus?: {
      taxonomyReview?: string;
      expertReview?: string;
    };
    pageByPageCoverage?: RawPart2PageCoverageEntry[];
  };
  continuationTextUpdates?: RawContinuationTextUpdate[];
  speciesRecords: RawFieldGuideSpecies[];
  embeddedSubspeciesNotes?: RawEmbeddedSubspecies[];
}

export interface ParsedScientificName {
  fullRaw: string;
  canonicalName: string;
  binomial: string;
  authority: string;
}

/**
 * Splits a full scientific name with taxonomic authority (e.g.
 * "Python molurus molurus (Linnaeus, 1758)" or "Elaphe porphyracea*")
 * into canonical taxon name (stripped of trailing footnote markers),
 * species binomial, and taxonomic authority while preserving fullRaw verbatim.
 */
export function parseScientificName(raw: string): ParsedScientificName {
  const trimmed = raw.trim();
  const tokens = trimmed.split(/\s+/);
  if (tokens.length === 0) {
    return { fullRaw: trimmed, canonicalName: "", binomial: "", authority: "" };
  }

  const cleanToken = (tok: string) => tok.replace(/[*†‡]+$/g, "");
  const nameTokens: string[] = [cleanToken(tokens[0])];
  let idx = 1;

  // Accept 1 or 2 lowercase specific/subspecific epithets (e.g. "molurus", "molurus")
  while (
    idx < tokens.length &&
    nameTokens.length < 3 &&
    /^[a-z][a-z-]*$/.test(cleanToken(tokens[idx])) &&
    cleanToken(tokens[idx]) !== "in:" &&
    cleanToken(tokens[idx]) !== "in"
  ) {
    nameTokens.push(cleanToken(tokens[idx]));
    idx++;
  }

  const canonicalName = nameTokens.join(" ");
  const binomial = nameTokens.slice(0, 2).join(" ");
  const authority = tokens.slice(idx).join(" ").trim();

  return {
    fullRaw: trimmed,
    canonicalName,
    binomial,
    authority,
  };
}

export function detectStarterOverlap(
  incomingScientificName: string,
  starterSpecies: SpeciesRecord[]
): FieldGuideOverlapInfo {
  const parsedIncoming = parseScientificName(incomingScientificName);
  const incomingCanonical = parsedIncoming.canonicalName.toLowerCase();
  const incomingBinomial = parsedIncoming.binomial.toLowerCase();

  for (const starter of starterSpecies) {
    const parsedStarter = parseScientificName(starter.scientificName);
    const starterCanonical = parsedStarter.canonicalName.toLowerCase();
    const starterBinomial = parsedStarter.binomial.toLowerCase();

    if (incomingCanonical && incomingCanonical === starterCanonical) {
      return {
        hasStarterOverlap: true,
        overlapType: "exact_scientific_name",
        matchedStarterId: starter.id,
        matchedStarterScientificName: starter.scientificName,
        matchedStarterCommonName: starter.commonEnglishName,
        note: `Matches starter record "${starter.scientificName}" (${starter.commonEnglishName}). Existing starter record will remain untouched.`,
      };
    }

    if (incomingBinomial && incomingBinomial === starterBinomial) {
      return {
        hasStarterOverlap: true,
        overlapType: "species_binomial",
        matchedStarterId: starter.id,
        matchedStarterScientificName: starter.scientificName,
        matchedStarterCommonName: starter.commonEnglishName,
        note: `Subspecies under species binomial "${parsedIncoming.binomial}", which overlaps starter record "${starter.scientificName}" (${starter.commonEnglishName}). Existing starter record will remain untouched.`,
      };
    }
  }

  return {
    hasStarterOverlap: false,
    overlapType: "none",
  };
}

export interface FieldGuidePreviewRow {
  record: FieldGuideSpeciesRecord;
  alreadyImportedInFieldGuide: boolean;
}

export interface FieldGuideImportPreview {
  meta: FieldGuideDatasetMeta;
  speciesPreviewRows: FieldGuidePreviewRow[];
  embeddedSubspecies: FieldGuideEmbeddedSubspecies[];
  checklistTaxa: ChecklistTaxonRecord[];
  starterOverlapCount: number;
  alreadyInFieldGuideCount: number;
  newFieldGuideCount: number;
  existingChecklistCount: number;
  newChecklistCount: number;
}

export function buildFieldGuideImportPreview(
  rawJson: unknown,
  starterSpecies: SpeciesRecord[],
  existingFieldGuideSpecies: FieldGuideSpeciesRecord[],
  existingChecklistTaxa: ChecklistTaxonRecord[]
): FieldGuideImportPreview {
  const data = rawJson as RawFieldGuidePart1Json;
  if (
    !data ||
    !data.datasetMetadata ||
    !Array.isArray(data.speciesRecords) ||
    !data.checklistSection ||
    !Array.isArray(data.checklistSection.taxa)
  ) {
    throw new Error(
      "Invalid Field Guide Part 1 JSON structure. Expected datasetMetadata, speciesRecords, and a separate checklistSection.taxa array."
    );
  }

  const nowIso = new Date().toISOString();
  const bookTitle =
    data.datasetMetadata.sourceBook?.title || "Snakes of India: The Field Guide";

  const existingFgIds = new Set(
    existingFieldGuideSpecies.map((r) => r.recordId.toLowerCase())
  );
  const existingFgCanonical = new Set(
    existingFieldGuideSpecies.map((r) => r.canonicalScientificName.toLowerCase())
  );

  const speciesPreviewRows: FieldGuidePreviewRow[] = data.speciesRecords.map(
    (raw) => {
      const parsedSci = parseScientificName(raw.scientificName.value);
      const starterOverlap = detectStarterOverlap(
        raw.scientificName.value,
        starterSpecies
      );

      const uncertaintyFlags: { field: string; note: string }[] = [];
      const checkUncertainty = (fieldName: string, fact?: RawFact<unknown>) => {
        if (fact?.uncertaintyFlag) {
          uncertaintyFlags.push({
            field: fieldName,
            note: fact.reviewNote || "Flagged as uncertain in source book.",
          });
        }
      };

      checkUncertainty("Scientific Name / Taxonomy", raw.scientificName);
      checkUncertainty("Habitat", raw.habitat);
      checkUncertainty("Geographical Distribution", raw.geographicalDistribution);
      checkUncertainty("Activity & Behaviour", raw.activityAndBehaviour);
      checkUncertainty("Food / Diet", raw.food);

      const record: FieldGuideSpeciesRecord = {
        id: `fg-${raw.recordId.toLowerCase()}`,
        recordId: raw.recordId,
        collection: "field_guide_extracted",
        checklistNumber: raw.checklistNumber,
        commonName: raw.commonName.value,
        scientificName: raw.scientificName.value,
        canonicalScientificName: parsedSci.canonicalName,
        speciesBinomial: parsedSci.binomial,
        taxonomicAuthority: parsedSci.authority || "Not documented in source",
        smith1943Name: raw.smith1943Name?.value ?? null,
        family: raw.family.value,
        bookTitle: raw.accountReference.bookTitle || bookTitle,
        accountPrintedPage: raw.accountReference.printedPage,
        accountPdfPage: raw.accountReference.pdfPage,
        platePrintedPages: raw.accountReference.platePrintedPages ?? [],
        platePdfPages: raw.accountReference.platePdfPages ?? [],
        checklistPrintedPage: raw.checklistReference.printedPage,
        checklistPdfPage: raw.checklistReference.pdfPage,
        additionalReferences: raw.accountReference.additionalReferences ?? [],
        bookVenomAndRarityTag:
          raw.bookVenomAndRarityTag?.value || "NOT DOCUMENTED",
        appearanceAndColour: raw.appearanceAndColour.value,
        bodyPatterns: raw.bodyPatterns.value || "NOT DOCUMENTED",
        lengthHatchling: raw.length?.hatchling?.value ?? "NOT DOCUMENTED",
        lengthAdult: raw.length?.adult?.value ?? "NOT DOCUMENTED",
        lengthMaximum: raw.length?.maximum?.value ?? "NOT DOCUMENTED",
        lengthNote: raw.length?.note?.value ?? null,
        habitat: raw.habitat?.value ?? "NOT DOCUMENTED",
        geographicalDistribution: raw.geographicalDistribution.value,
        activityAndBehaviour: raw.activityAndBehaviour.value,
        food: raw.food?.value ?? "NOT DOCUMENTED",
        distinguishingCharacteristics: raw.distinguishingCharacteristics.value,
        lookAlikesMentionedInBook:
          raw.lookAlikesMentionedInBook?.value || "NOT DOCUMENTED",
        generalResemblanceOrConfusion:
          raw.generalResemblanceOrConfusion?.value ?? "NOT DOCUMENTED",
        independentSourceNotes: raw.independentSourceNotes ?? [],
        uncertaintyFlags,
        missingFieldsInPart1: raw.missingFieldsInPart1 ?? [],
        safetyDisclaimer:
          raw.safetyDisclaimer ||
          "SOURCE_EXTRACTED book note only. Never judge whether a snake is safe from appearance alone.",
        verificationStatus: "SOURCE_EXTRACTED",
        taxonomyReviewStatus: "PENDING",
        expertReviewStatus: "PENDING",
        starterOverlap,
        importedAt: nowIso,
      };

      const alreadyImportedInFieldGuide =
        existingFgIds.has(record.recordId.toLowerCase()) ||
        existingFgCanonical.has(record.canonicalScientificName.toLowerCase());

      return { record, alreadyImportedInFieldGuide };
    }
  );

  const embeddedSubspecies: FieldGuideEmbeddedSubspecies[] = (
    data.embeddedSubspeciesNotes ?? []
  ).map((sub) => ({
    noteId: sub.noteId,
    parentSpeciesRecordId: sub.parentSpeciesRecordId,
    checklistNumber: sub.checklistNumber,
    commonName: sub.commonName.value,
    scientificName: sub.scientificName.value,
    smith1943Name: sub.smith1943Name?.value ?? "NOT DOCUMENTED",
    family: sub.family.value,
    bookTitle: sub.accountReference.bookTitle || bookTitle,
    printedPage: sub.accountReference.printedPage,
    pdfPage: sub.accountReference.pdfPage,
    note: sub.accountReference.note || "",
    distinguishingCharacteristics:
      sub.distinguishingCharacteristics?.value ??
      sub.subspeciesNote?.value ??
      "NOT DOCUMENTED",
    geographicalDistribution:
      sub.geographicalDistribution?.value ?? "NOT DOCUMENTED",
    independentSourceNotes: sub.independentSourceNotes ?? [],
    verificationStatus: "SOURCE_EXTRACTED",
    taxonomyReviewStatus: "PENDING",
    expertReviewStatus: "PENDING",
  }));

  const checklistTaxa: ChecklistTaxonRecord[] = data.checklistSection.taxa.map(
    (taxon) => ({
      checklistNumber: taxon.checklistNumber,
      collection: "checklist_taxa",
      family: taxon.family,
      scientificName: taxon.scientificName,
      smith1943Name: taxon.smith1943Name ?? null,
      commonName: taxon.commonName,
      subspecies: taxon.subspecies ?? [],
      footnoteRefs: taxon.footnoteRefs ?? [],
      bookTitle: taxon.bookTitle || bookTitle,
      printedPage: taxon.printedPage,
      pdfPage: taxon.pdfPage,
      verificationStatus: "SOURCE_EXTRACTED",
      taxonomyReviewStatus: "PENDING",
      expertReviewStatus: "PENDING",
    })
  );

  const existingChecklistNums = new Set(
    existingChecklistTaxa.map((t) => t.checklistNumber)
  );
  const newChecklistCount = checklistTaxa.filter(
    (t) => !existingChecklistNums.has(t.checklistNumber)
  ).length;

  const meta: FieldGuideDatasetMeta = {
    datasetName: data.datasetMetadata.datasetName,
    bookTitle,
    authors: data.datasetMetadata.sourceBook?.authors ?? [
      "Romulus Whitaker",
      "Ashok Captain",
    ],
    partCovered: data.datasetMetadata.partCovered,
    pageMappingRule: data.datasetMetadata.pageMappingRule,
    checklistPrintedPageRange: data.checklistSection.printedPageRange,
    checklistPdfPageRange: data.checklistSection.pdfPageRange,
    checklistCutoffDate: data.checklistSection.cutoffDateInBook,
    importedAt: nowIso,
    verificationStatus: "SOURCE_EXTRACTED",
    taxonomyReviewStatus: "PENDING",
    expertReviewStatus: "PENDING",
    countDiscrepancyNote:
      data.datasetMetadata.countDiscrepancyAudit?.explanation,
  };

  return {
    meta,
    speciesPreviewRows,
    embeddedSubspecies,
    checklistTaxa,
    starterOverlapCount: speciesPreviewRows.filter(
      (r) => r.record.starterOverlap.hasStarterOverlap
    ).length,
    alreadyInFieldGuideCount: speciesPreviewRows.filter(
      (r) => r.alreadyImportedInFieldGuide
    ).length,
    newFieldGuideCount: speciesPreviewRows.filter(
      (r) => !r.alreadyImportedInFieldGuide
    ).length,
    existingChecklistCount: checklistTaxa.length - newChecklistCount,
    newChecklistCount,
  };
}

export interface FieldGuideContinuationPlateRef {
  targetRecordId: string;
  speciesLabel: string;
  printedPage: number;
  pdfPage: number;
  bookTitle: string;
  sourceFileName: string;
  contentType: string;
}

export interface FieldGuideContinuationTextUpdate {
  targetRecordId: string;
  speciesLabel: string;
  continuationPrintedPage: number;
  continuationPdfPage: number;
  bookTitle: string;
  sourceFileName: string;
  geographicalDistribution?: string;
  lookAlikesMentionedInBook?: string;
  habitat?: string;
  activityAndBehaviour?: string;
  food?: string;
  generalResemblanceOrConfusion?: string;
  additionalReferences: {
    note: string;
    bookTitle: string;
    printedPage: number;
    pdfPage: number;
    verificationStatus: string;
  }[];
}

export interface RejectedPart2Record {
  fileName: string;
  recordId: string;
  scientificName: string;
  reasons: string[];
}

export interface FieldGuidePart2SegmentSummary {
  fileName: string;
  segmentId: string;
  partCovered: string;
  speciesCount: number;
  subspeciesCount: number;
  rejectedCount: number;
  continuationPlateCount: number;
  continuationTextUpdateCount: number;
}

export interface FieldGuidePart2PreviewRow {
  fileName: string;
  record: FieldGuideSpeciesRecord;
  alreadyImportedInFieldGuide: boolean;
  matchedExistingRecordId?: string;
  isDuplicateWithinPart2: boolean;
}

export interface FieldGuidePart2ImportPreview {
  segments: FieldGuidePart2SegmentSummary[];
  speciesPreviewRows: FieldGuidePart2PreviewRow[];
  embeddedSubspecies: FieldGuideEmbeddedSubspecies[];
  continuationPlates: FieldGuideContinuationPlateRef[];
  continuationTextUpdates: FieldGuideContinuationTextUpdate[];
  rejectedRecords: RejectedPart2Record[];
  starterOverlapCount: number;
  alreadyInFieldGuideCount: number;
  duplicateWithinPart2Count: number;
  newFieldGuideCount: number;
}

function isUndocumentedValue(val: string | null | undefined): boolean {
  if (!val) return true;
  const norm = val.trim().toUpperCase();
  return (
    norm === "" ||
    norm === "NOT DOCUMENTED" ||
    norm === "NOT_DOCUMENTED_IN_PART_1" ||
    norm === "NOT DOCUMENTED IN PART 1"
  );
}

function parseUncertaintyFlags(
  raw: RawFieldGuideSpecies
): { field: string; note: string }[] {
  const out: { field: string; note: string }[] = [];
  const seen = new Set<string>();
  const pushFlag = (field: string, note: string) => {
    const key = `${field.toLowerCase()}::${note.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ field, note });
    }
  };

  const checkFact = (fieldName: string, fact?: RawFact<unknown>) => {
    if (fact?.uncertaintyFlag) {
      pushFlag(
        fieldName,
        fact.reviewNote || "Flagged as uncertain in source book."
      );
    }
  };

  checkFact("Scientific Name / Taxonomy", raw.scientificName);
  checkFact("Habitat", raw.habitat);
  checkFact("Geographical Distribution", raw.geographicalDistribution);
  checkFact("Activity & Behaviour", raw.activityAndBehaviour);
  checkFact("Food / Diet", raw.food);

  for (const item of raw.uncertaintyFlags ?? []) {
    if (typeof item === "string") {
      const colonIdx = item.indexOf(":");
      if (colonIdx > 0 && colonIdx < 48) {
        pushFlag(item.slice(0, colonIdx).trim(), item.slice(colonIdx + 1).trim());
      } else {
        pushFlag("Source Audit Note", item.trim());
      }
    } else if (item && typeof item === "object" && item.field && item.note) {
      pushFlag(item.field, item.note);
    }
  }

  return out;
}

/**
 * Validates and converts all four Part 2 segment JSON payloads (PDF pp. 101–180 /
 * Printed pp. 83–162) into the existing FieldGuideSpeciesRecord and
 * FieldGuideEmbeddedSubspecies schemas without modifying existing data schemas.
 */
export function buildFieldGuidePart2ImportPreview(
  segmentPayloads: { fileName: string; rawJson: unknown }[],
  starterSpecies: SpeciesRecord[],
  existingFieldGuideSpecies: FieldGuideSpeciesRecord[]
): FieldGuidePart2ImportPreview {
  const nowIso = new Date().toISOString();

  const existingById = new Map(
    existingFieldGuideSpecies.map((r) => [r.recordId.toLowerCase(), r])
  );
  const existingByCanonical = new Map(
    existingFieldGuideSpecies.map((r) => [
      r.canonicalScientificName.toLowerCase(),
      r,
    ])
  );

  const seenPart2Ids = new Set<string>();
  const seenPart2Canonical = new Set<string>();

  const segments: FieldGuidePart2SegmentSummary[] = [];
  const speciesPreviewRows: FieldGuidePart2PreviewRow[] = [];
  const embeddedSubspecies: FieldGuideEmbeddedSubspecies[] = [];
  const continuationPlates: FieldGuideContinuationPlateRef[] = [];
  const continuationTextUpdates: FieldGuideContinuationTextUpdate[] = [];
  const rejectedRecords: RejectedPart2Record[] = [];

  for (const { fileName, rawJson } of segmentPayloads) {
    const data = rawJson as RawFieldGuidePart2SegmentJson;
    if (!data || !data.datasetMetadata || !Array.isArray(data.speciesRecords)) {
      rejectedRecords.push({
        fileName,
        recordId: "FILE_LEVEL",
        scientificName: "N/A",
        reasons: ["Malformed JSON structure: missing datasetMetadata or speciesRecords array."],
      });
      continue;
    }

    const bookTitle =
      data.datasetMetadata.sourceBook?.title || "Snakes of India: The Field Guide";
    let segSpeciesValid = 0;
    let segRejected = 0;
    let segContinuations = 0;
    let segContinuationTexts = 0;

    for (const pageEntry of data.datasetMetadata.pageByPageCoverage ?? []) {
      if (
        pageEntry.contentType &&
        pageEntry.contentType.includes("PHOTO_PLATE") &&
        pageEntry.contentType.includes("CONTINUATION") &&
        pageEntry.recordRef &&
        typeof pageEntry.printedPage === "number" &&
        typeof pageEntry.originalPdfPage === "number"
      ) {
        continuationPlates.push({
          targetRecordId: pageEntry.recordRef,
          speciesLabel: pageEntry.species || pageEntry.recordRef,
          printedPage: pageEntry.printedPage,
          pdfPage: pageEntry.originalPdfPage,
          bookTitle,
          sourceFileName: fileName,
          contentType: pageEntry.contentType,
        });
        segContinuations++;
      }
    }

    for (const upd of data.continuationTextUpdates ?? []) {
      if (
        !upd ||
        !upd.targetRecordId ||
        typeof upd.continuationPrintedPage !== "number" ||
        typeof upd.continuationPdfPage !== "number"
      ) {
        continue;
      }
      continuationTextUpdates.push({
        targetRecordId: upd.targetRecordId,
        speciesLabel: upd.commonName
          ? `${upd.commonName}${upd.scientificName ? ` (${upd.scientificName})` : ""}`
          : upd.targetRecordId,
        continuationPrintedPage: upd.continuationPrintedPage,
        continuationPdfPage: upd.continuationPdfPage,
        bookTitle: upd.bookTitle || bookTitle,
        sourceFileName: fileName,
        geographicalDistribution: upd.geographicalDistribution?.value,
        lookAlikesMentionedInBook: upd.lookAlikesMentionedInBook?.value,
        habitat: upd.habitat?.value,
        activityAndBehaviour: upd.activityAndBehaviour?.value,
        food: upd.food?.value,
        generalResemblanceOrConfusion: upd.generalResemblanceOrConfusion?.value,
        additionalReferences: upd.additionalReferences ?? [],
      });
      segContinuationTexts++;
    }

    for (const raw of data.speciesRecords) {
      const reasons: string[] = [];
      if (!raw || typeof raw !== "object") {
        reasons.push("Record is not an object.");
      } else {
        if (!raw.recordId || typeof raw.recordId !== "string") {
          reasons.push("Missing recordId.");
        }
        if (!raw.commonName?.value || typeof raw.commonName.value !== "string") {
          reasons.push("Missing commonName.");
        }
        if (
          !raw.scientificName?.value ||
          typeof raw.scientificName.value !== "string"
        ) {
          reasons.push("Missing scientificName.");
        }
        if (typeof raw.accountReference?.printedPage !== "number") {
          reasons.push("Missing numeric accountReference.printedPage.");
        }
        if (typeof raw.accountReference?.pdfPage !== "number") {
          reasons.push("Missing numeric accountReference.pdfPage.");
        }
        if (!raw.accountReference?.bookTitle) {
          reasons.push("Missing source book attribution.");
        }
        if (raw.verificationStatus !== "SOURCE_EXTRACTED") {
          reasons.push(
            `Expected verificationStatus SOURCE_EXTRACTED, found "${raw.verificationStatus ?? "missing"}".`
          );
        }
        if (
          raw.reviewStatus?.taxonomyReview !== "PENDING" ||
          raw.reviewStatus?.expertReview !== "PENDING"
        ) {
          reasons.push("Taxonomy and expert review statuses must remain PENDING.");
        }
      }

      if (reasons.length > 0) {
        rejectedRecords.push({
          fileName,
          recordId: raw?.recordId || "UNKNOWN",
          scientificName: raw?.scientificName?.value || "UNKNOWN",
          reasons,
        });
        segRejected++;
        continue;
      }

      const parsedSci = parseScientificName(raw.scientificName.value);
      const authorityFromChecklist = raw.scientificName.checklistNameWithAuthority
        ? parseScientificName(raw.scientificName.checklistNameWithAuthority)
            .authority
        : "";
      const starterOverlap = detectStarterOverlap(
        raw.scientificName.value,
        starterSpecies
      );

      const additionalReferences = [
        ...(raw.accountReference.additionalReferences ?? []),
      ];
      if (raw.scalation?.value && !isUndocumentedValue(raw.scalation.value)) {
        additionalReferences.push({
          note: `Scalation: ${raw.scalation.value}`,
          bookTitle: raw.scalation.bookTitle || bookTitle,
          printedPage:
            raw.scalation.printedPage ?? raw.accountReference.printedPage,
          pdfPage: raw.scalation.pdfPage ?? raw.accountReference.pdfPage,
          verificationStatus:
            raw.scalation.verificationStatus || "SOURCE_EXTRACTED",
        });
      }

      const record: FieldGuideSpeciesRecord = {
        id: `fg-${raw.recordId.toLowerCase()}`,
        recordId: raw.recordId,
        collection: "field_guide_extracted",
        checklistNumber: raw.checklistNumber,
        commonName: raw.commonName.value,
        scientificName: raw.scientificName.value,
        canonicalScientificName: parsedSci.canonicalName,
        speciesBinomial: parsedSci.binomial,
        taxonomicAuthority:
          parsedSci.authority ||
          authorityFromChecklist ||
          "Not documented in source",
        smith1943Name: raw.smith1943Name?.value ?? null,
        family: raw.family?.value || "NOT DOCUMENTED",
        bookTitle: raw.accountReference.bookTitle || bookTitle,
        accountPrintedPage: raw.accountReference.printedPage,
        accountPdfPage: raw.accountReference.pdfPage,
        platePrintedPages: raw.accountReference.platePrintedPages ?? [],
        platePdfPages: raw.accountReference.platePdfPages ?? [],
        checklistPrintedPage: raw.checklistReference?.printedPage ?? 0,
        checklistPdfPage: raw.checklistReference?.pdfPage ?? 0,
        additionalReferences,
        bookVenomAndRarityTag:
          raw.bookVenomAndRarityTag?.value || "NOT DOCUMENTED",
        appearanceAndColour: raw.appearanceAndColour?.value || "NOT DOCUMENTED",
        bodyPatterns: raw.bodyPatterns?.value || "NOT DOCUMENTED",
        lengthHatchling:
          raw.length?.hatchling?.value ??
          raw.length?.hatchlingOrBirth?.value ??
          "NOT DOCUMENTED",
        lengthAdult: raw.length?.adult?.value ?? "NOT DOCUMENTED",
        lengthMaximum: raw.length?.maximum?.value ?? "NOT DOCUMENTED",
        lengthNote: raw.length?.note?.value ?? null,
        habitat: raw.habitat?.value ?? "NOT DOCUMENTED",
        geographicalDistribution:
          raw.geographicalDistribution?.value || "NOT DOCUMENTED",
        activityAndBehaviour:
          raw.activityAndBehaviour?.value || "NOT DOCUMENTED",
        food: raw.food?.value ?? "NOT DOCUMENTED",
        distinguishingCharacteristics:
          raw.distinguishingCharacteristics?.value || "NOT DOCUMENTED",
        lookAlikesMentionedInBook:
          raw.lookAlikesMentionedInBook?.value || "NOT DOCUMENTED",
        generalResemblanceOrConfusion:
          raw.generalResemblanceOrConfusion?.value ?? "NOT DOCUMENTED",
        independentSourceNotes: raw.independentSourceNotes ?? [],
        uncertaintyFlags: parseUncertaintyFlags(raw),
        missingFieldsInPart1:
          raw.missingFieldsNotDocumented ?? raw.missingFieldsInPart1 ?? [],
        safetyDisclaimer:
          raw.safetyDisclaimer ||
          "SOURCE_EXTRACTED book note only. Never judge whether a snake is safe from appearance alone.",
        verificationStatus: "SOURCE_EXTRACTED",
        taxonomyReviewStatus: "PENDING",
        expertReviewStatus: "PENDING",
        starterOverlap,
        importedAt: nowIso,
      };

      const existingMatch =
        existingById.get(record.recordId.toLowerCase()) ||
        existingByCanonical.get(record.canonicalScientificName.toLowerCase());

      const isDuplicateWithinPart2 =
        seenPart2Ids.has(record.recordId.toLowerCase()) ||
        seenPart2Canonical.has(record.canonicalScientificName.toLowerCase());

      seenPart2Ids.add(record.recordId.toLowerCase());
      seenPart2Canonical.add(record.canonicalScientificName.toLowerCase());

      speciesPreviewRows.push({
        fileName,
        record,
        alreadyImportedInFieldGuide: Boolean(existingMatch),
        matchedExistingRecordId: existingMatch?.recordId,
        isDuplicateWithinPart2,
      });
      segSpeciesValid++;
    }

    let segSubspeciesCount = 0;
    for (const sub of data.embeddedSubspeciesNotes ?? []) {
      if (!sub?.noteId || !sub?.scientificName?.value) continue;
      embeddedSubspecies.push({
        noteId: sub.noteId,
        parentSpeciesRecordId: sub.parentSpeciesRecordId,
        checklistNumber: sub.checklistNumber,
        commonName: sub.commonName?.value || "NOT DOCUMENTED",
        scientificName: sub.scientificName.value,
        smith1943Name: sub.smith1943Name?.value ?? "NOT DOCUMENTED",
        family: sub.family?.value || "NOT DOCUMENTED",
        bookTitle: sub.accountReference?.bookTitle || bookTitle,
        printedPage: sub.accountReference?.printedPage ?? 0,
        pdfPage: sub.accountReference?.pdfPage ?? 0,
        note: sub.accountReference?.note || "",
        distinguishingCharacteristics:
          sub.distinguishingCharacteristics?.value ??
          sub.subspeciesNote?.value ??
          "NOT DOCUMENTED",
        geographicalDistribution:
          sub.geographicalDistribution?.value ?? "NOT DOCUMENTED",
        independentSourceNotes: sub.independentSourceNotes ?? [],
        verificationStatus: "SOURCE_EXTRACTED",
        taxonomyReviewStatus: "PENDING",
        expertReviewStatus: "PENDING",
      });
      segSubspeciesCount++;
    }

    segments.push({
      fileName,
      segmentId: data.datasetMetadata.segmentId || fileName,
      partCovered: data.datasetMetadata.partCovered || fileName,
      speciesCount: segSpeciesValid,
      subspeciesCount: segSubspeciesCount,
      rejectedCount: segRejected,
      continuationPlateCount: segContinuations,
      continuationTextUpdateCount: segContinuationTexts,
    });
  }

  return {
    segments,
    speciesPreviewRows,
    embeddedSubspecies,
    continuationPlates,
    continuationTextUpdates,
    rejectedRecords,
    starterOverlapCount: speciesPreviewRows.filter(
      (r) => r.record.starterOverlap.hasStarterOverlap
    ).length,
    alreadyInFieldGuideCount: speciesPreviewRows.filter(
      (r) => r.alreadyImportedInFieldGuide
    ).length,
    duplicateWithinPart2Count: speciesPreviewRows.filter(
      (r) => r.isDuplicateWithinPart2
    ).length,
    newFieldGuideCount: speciesPreviewRows.filter(
      (r) => !r.alreadyImportedInFieldGuide && !r.isDuplicateWithinPart2
    ).length,
  };
}

export interface FieldGuideMergeResult {
  speciesRecords: FieldGuideSpeciesRecord[];
  embeddedSubspecies: FieldGuideEmbeddedSubspecies[];
  addedSpecies: number;
  mergedSpecies: number;
  duplicatesPrevented: number;
  continuationPlatesLinked: number;
  conflictsFlagged: number;
  addedSubspecies: number;
  skippedStarterOverlaps: number;
  flaggedStarterOverlaps: number;
}

/**
 * Merges an incoming Field Guide species record into an existing record for the
 * same accepted species identity:
 * - Preserves all separate source references and page references.
 * - Fills only undocumented/missing fields with compatible source-backed facts.
 * - Flags any conflicting non-empty descriptions in uncertaintyFlags for review.
 * - Never upgrades verificationStatus or reviewStatus.
 */
function mergeCompatibleFieldGuideRecord(
  existing: FieldGuideSpeciesRecord,
  incoming: FieldGuideSpeciesRecord
): { merged: FieldGuideSpeciesRecord; changed: boolean; conflictsAdded: number } {
  let changed = false;
  let conflictsAdded = 0;

  const mergedFlags = [...existing.uncertaintyFlags];
  const flagKeys = new Set(
    mergedFlags.map((f) => `${f.field.toLowerCase()}::${f.note.toLowerCase()}`)
  );
  const addFlag = (field: string, note: string) => {
    const key = `${field.toLowerCase()}::${note.toLowerCase()}`;
    if (!flagKeys.has(key)) {
      flagKeys.add(key);
      mergedFlags.push({ field, note });
      changed = true;
    }
  };

  for (const f of incoming.uncertaintyFlags) {
    addFlag(f.field, f.note);
  }

  const mergeStringField = (
    fieldLabel: string,
    curr: string | null | undefined,
    next: string | null | undefined
  ): string => {
    const currMissing = isUndocumentedValue(curr);
    const nextMissing = isUndocumentedValue(next);
    if (currMissing && !nextMissing && next) {
      changed = true;
      return next;
    }
    if (!currMissing && !nextMissing && curr && next) {
      const normCurr = curr.replace(/\s+/g, " ").trim().toLowerCase();
      const normNext = next.replace(/\s+/g, " ").trim().toLowerCase();
      if (normCurr !== normNext) {
        conflictsAdded++;
        addFlag(
          `Cross-Segment Conflict (${fieldLabel})`,
          `Existing p. ${existing.accountPrintedPage} text differs from ${incoming.recordId} (Book p. ${incoming.accountPrintedPage} / PDF p. ${incoming.accountPdfPage}) — flagged for expert review.`
        );
      }
    }
    return curr ?? "NOT DOCUMENTED";
  };

  const platePrinted = Array.from(
    new Set([...existing.platePrintedPages, ...incoming.platePrintedPages])
  ).sort((a, b) => a - b);
  const platePdf = Array.from(
    new Set([...existing.platePdfPages, ...incoming.platePdfPages])
  ).sort((a, b) => a - b);
  if (
    platePrinted.length !== existing.platePrintedPages.length ||
    platePdf.length !== existing.platePdfPages.length
  ) {
    changed = true;
  }

  const mergedRefs = [...existing.additionalReferences];
  const refKeys = new Set(
    mergedRefs.map((r) => `${r.printedPage}:${r.pdfPage}:${r.note}`)
  );
  const appendRef = (ref: {
    note: string;
    bookTitle: string;
    printedPage: number;
    pdfPage: number;
    verificationStatus: string;
  }) => {
    const key = `${ref.printedPage}:${ref.pdfPage}:${ref.note}`;
    if (!refKeys.has(key)) {
      refKeys.add(key);
      mergedRefs.push(ref);
      changed = true;
    }
  };

  if (
    incoming.accountPrintedPage !== existing.accountPrintedPage ||
    incoming.accountPdfPage !== existing.accountPdfPage
  ) {
    appendRef({
      note: `Cross-referenced account ${incoming.recordId} (${incoming.scientificName})`,
      bookTitle: incoming.bookTitle,
      printedPage: incoming.accountPrintedPage,
      pdfPage: incoming.accountPdfPage,
      verificationStatus: "SOURCE_EXTRACTED",
    });
  }
  for (const r of incoming.additionalReferences) {
    appendRef(r);
  }

  const mergedIndep = [...(existing.independentSourceNotes ?? [])];
  const indepKeys = new Set(
    mergedIndep.map((n) => `${n.citedSource}:${n.printedPage}:${n.note}`)
  );
  for (const n of incoming.independentSourceNotes ?? []) {
    const key = `${n.citedSource}:${n.printedPage}:${n.note}`;
    if (!indepKeys.has(key)) {
      indepKeys.add(key);
      mergedIndep.push(n);
      changed = true;
    }
  }

  const merged: FieldGuideSpeciesRecord = {
    ...existing,
    platePrintedPages: platePrinted,
    platePdfPages: platePdf,
    additionalReferences: mergedRefs,
    independentSourceNotes: mergedIndep,
    appearanceAndColour: mergeStringField(
      "Appearance & Colour",
      existing.appearanceAndColour,
      incoming.appearanceAndColour
    ),
    bodyPatterns: mergeStringField(
      "Body Patterns",
      existing.bodyPatterns,
      incoming.bodyPatterns
    ),
    lengthHatchling: mergeStringField(
      "Hatchling Length",
      existing.lengthHatchling,
      incoming.lengthHatchling
    ),
    lengthAdult: mergeStringField(
      "Adult Length",
      existing.lengthAdult,
      incoming.lengthAdult
    ),
    lengthMaximum: mergeStringField(
      "Maximum Length",
      existing.lengthMaximum,
      incoming.lengthMaximum
    ),
    habitat: mergeStringField("Habitat", existing.habitat, incoming.habitat),
    geographicalDistribution: mergeStringField(
      "Geographical Distribution",
      existing.geographicalDistribution,
      incoming.geographicalDistribution
    ),
    activityAndBehaviour: mergeStringField(
      "Activity & Behaviour",
      existing.activityAndBehaviour,
      incoming.activityAndBehaviour
    ),
    food: mergeStringField("Food", existing.food, incoming.food),
    distinguishingCharacteristics: mergeStringField(
      "Distinguishing Characteristics",
      existing.distinguishingCharacteristics,
      incoming.distinguishingCharacteristics
    ),
    lookAlikesMentionedInBook: mergeStringField(
      "Look-alikes",
      existing.lookAlikesMentionedInBook,
      incoming.lookAlikesMentionedInBook
    ),
    generalResemblanceOrConfusion: mergeStringField(
      "General Resemblance",
      existing.generalResemblanceOrConfusion,
      incoming.generalResemblanceOrConfusion
    ),
    uncertaintyFlags: mergedFlags,
    verificationStatus: "SOURCE_EXTRACTED",
    taxonomyReviewStatus: "PENDING",
    expertReviewStatus: "PENDING",
  };

  return { merged, changed, conflictsAdded };
}

export function mergeFieldGuideCollection(
  existingSpecies: FieldGuideSpeciesRecord[],
  existingSubspecies: FieldGuideEmbeddedSubspecies[],
  incomingSpecies: FieldGuideSpeciesRecord[],
  incomingSubspecies: FieldGuideEmbeddedSubspecies[],
  continuationPlates: FieldGuideContinuationPlateRef[] = [],
  options: {
    overlapStrategy?: "keep_separate" | "skip_starter_overlaps";
    allowMergeExisting?: boolean;
    continuationTextUpdates?: FieldGuideContinuationTextUpdate[];
  } = {}
): FieldGuideMergeResult {
  const overlapStrategy = options.overlapStrategy ?? "keep_separate";
  const allowMergeExisting = options.allowMergeExisting ?? true;
  const continuationTextUpdates = options.continuationTextUpdates ?? [];

  const nextSpecies = [...existingSpecies];
  const indexByRecordId = new Map<string, number>();
  const indexByCanonical = new Map<string, number>();

  nextSpecies.forEach((rec, idx) => {
    indexByRecordId.set(rec.recordId.toLowerCase(), idx);
    indexByCanonical.set(rec.canonicalScientificName.toLowerCase(), idx);
  });

  let addedSpecies = 0;
  let mergedSpecies = 0;
  let duplicatesPrevented = 0;
  let continuationPlatesLinked = 0;
  let conflictsFlagged = 0;
  let skippedStarterOverlaps = 0;
  let flaggedStarterOverlaps = 0;

  for (const rec of incomingSpecies) {
    const existingIdx =
      indexByRecordId.get(rec.recordId.toLowerCase()) ??
      indexByCanonical.get(rec.canonicalScientificName.toLowerCase());

    if (existingIdx !== undefined) {
      duplicatesPrevented++;
      if (allowMergeExisting) {
        const { merged, changed, conflictsAdded } =
          mergeCompatibleFieldGuideRecord(nextSpecies[existingIdx], rec);
        conflictsFlagged += conflictsAdded;
        if (changed) {
          nextSpecies[existingIdx] = merged;
          mergedSpecies++;
        }
      }
      continue;
    }

    if (
      rec.starterOverlap.hasStarterOverlap &&
      overlapStrategy === "skip_starter_overlaps"
    ) {
      skippedStarterOverlaps++;
      continue;
    }

    if (rec.starterOverlap.hasStarterOverlap) {
      flaggedStarterOverlaps++;
    }

    const newIdx = nextSpecies.length;
    nextSpecies.push(rec);
    indexByRecordId.set(rec.recordId.toLowerCase(), newIdx);
    indexByCanonical.set(rec.canonicalScientificName.toLowerCase(), newIdx);
    addedSpecies++;
  }

  // Merge cross-segment continuation text updates (e.g., Distribution / Look-alikes
  // spilling into the next PDF segment) onto their existing species record without
  // duplicating species identity or overwriting existing non-empty fields.
  for (const upd of continuationTextUpdates) {
    const targetIdx = indexByRecordId.get(upd.targetRecordId.toLowerCase());
    if (targetIdx === undefined) continue;
    const target = nextSpecies[targetIdx];

    let changed = false;
    const mergedFlags = [...target.uncertaintyFlags];
    const flagKeys = new Set(
      mergedFlags.map((f) => `${f.field.toLowerCase()}::${f.note.toLowerCase()}`)
    );
    const addFlag = (field: string, note: string) => {
      const key = `${field.toLowerCase()}::${note.toLowerCase()}`;
      if (!flagKeys.has(key)) {
        flagKeys.add(key);
        mergedFlags.push({ field, note });
        changed = true;
      }
    };

    const mergeContinuationField = (
      fieldLabel: string,
      curr: string | null | undefined,
      next: string | null | undefined
    ): string => {
      const currMissing = isUndocumentedValue(curr);
      const nextMissing = isUndocumentedValue(next);
      if (currMissing && !nextMissing && next) {
        changed = true;
        return next;
      }
      if (!currMissing && !nextMissing && curr && next) {
        const normCurr = curr.replace(/\s+/g, " ").trim().toLowerCase();
        const normNext = next.replace(/\s+/g, " ").trim().toLowerCase();
        if (normCurr !== normNext) {
          conflictsFlagged++;
          addFlag(
            `Cross-Segment Conflict (${fieldLabel})`,
            `Existing p. ${target.accountPrintedPage} text differs from continuation p. ${upd.continuationPrintedPage} / PDF p. ${upd.continuationPdfPage} (${upd.sourceFileName}) — flagged for expert review.`
          );
        }
      }
      return curr ?? "NOT DOCUMENTED";
    };

    const nextGeo = mergeContinuationField(
      "Geographical Distribution",
      target.geographicalDistribution,
      upd.geographicalDistribution
    );
    const nextLookAlikes = mergeContinuationField(
      "Look-alikes",
      target.lookAlikesMentionedInBook,
      upd.lookAlikesMentionedInBook
    );
    const nextHabitat = mergeContinuationField(
      "Habitat",
      target.habitat,
      upd.habitat
    );
    const nextActivity = mergeContinuationField(
      "Activity & Behaviour",
      target.activityAndBehaviour,
      upd.activityAndBehaviour
    );
    const nextFood = mergeContinuationField("Food", target.food, upd.food);
    const nextResemblance = mergeContinuationField(
      "General Resemblance",
      target.generalResemblanceOrConfusion,
      upd.generalResemblanceOrConfusion
    );

    const mergedRefs = [...target.additionalReferences];
    const refKeys = new Set(
      mergedRefs.map((r) => `${r.printedPage}:${r.pdfPage}:${r.note}`)
    );
    for (const ref of upd.additionalReferences) {
      const key = `${ref.printedPage}:${ref.pdfPage}:${ref.note}`;
      if (!refKeys.has(key)) {
        refKeys.add(key);
        mergedRefs.push(ref);
        changed = true;
      }
    }

    const nextMissing = (target.missingFieldsInPart1 ?? []).filter((entry) => {
      const low = entry.toLowerCase();
      if (
        !isUndocumentedValue(nextGeo) &&
        low.startsWith("geographicaldistribution") &&
        low.includes("continues in")
      ) {
        changed = true;
        return false;
      }
      if (
        !isUndocumentedValue(nextLookAlikes) &&
        low.startsWith("lookalikesmentionedinbook") &&
        low.includes("continues in")
      ) {
        changed = true;
        return false;
      }
      return true;
    });

    if (changed) {
      nextSpecies[targetIdx] = {
        ...target,
        geographicalDistribution: nextGeo,
        lookAlikesMentionedInBook: nextLookAlikes,
        habitat: nextHabitat,
        activityAndBehaviour: nextActivity,
        food: nextFood,
        generalResemblanceOrConfusion: nextResemblance,
        additionalReferences: mergedRefs,
        uncertaintyFlags: mergedFlags,
        missingFieldsInPart1: nextMissing,
        verificationStatus: "SOURCE_EXTRACTED",
        taxonomyReviewStatus: "PENDING",
        expertReviewStatus: "PENDING",
      };
      mergedSpecies++;
    }
  }

  // Link continuation photo plates to their parent accounts without creating duplicates
  const plateModifiedIds = new Set<string>();
  for (const plate of continuationPlates) {
    const targetIdx = indexByRecordId.get(plate.targetRecordId.toLowerCase());
    if (targetIdx === undefined) continue;
    const target = nextSpecies[targetIdx];

    const hasPrinted = target.platePrintedPages.includes(plate.printedPage);
    const hasPdf = target.platePdfPages.includes(plate.pdfPage);
    const noteText = `Continuation photo plate (${plate.sourceFileName})`;
    const hasRef = target.additionalReferences.some(
      (r) => r.printedPage === plate.printedPage && r.pdfPage === plate.pdfPage && r.note === noteText
    );

    if (!hasPrinted || !hasPdf || !hasRef) {
      const nextPlatePrinted = hasPrinted
        ? target.platePrintedPages
        : [...target.platePrintedPages, plate.printedPage].sort((a, b) => a - b);
      const nextMissing = (target.missingFieldsInPart1 ?? []).filter((entry) => {
        const low = entry.toLowerCase();
        return !(
          nextPlatePrinted.length > 0 &&
          low.startsWith("plateprintedpages") &&
          low.includes("continues in")
        );
      });

      nextSpecies[targetIdx] = {
        ...target,
        platePrintedPages: nextPlatePrinted,
        platePdfPages: hasPdf
          ? target.platePdfPages
          : [...target.platePdfPages, plate.pdfPage].sort((a, b) => a - b),
        additionalReferences: hasRef
          ? target.additionalReferences
          : [
              ...target.additionalReferences,
              {
                note: noteText,
                bookTitle: plate.bookTitle,
                printedPage: plate.printedPage,
                pdfPage: plate.pdfPage,
                verificationStatus: "SOURCE_EXTRACTED",
              },
            ],
        missingFieldsInPart1: nextMissing,
      };
      continuationPlatesLinked++;
      plateModifiedIds.add(target.recordId);
    }
  }

  // Keep embedded subspecies notes separate and deduplicated by noteId
  const nextSubspecies = [...existingSubspecies];
  const subIndex = new Map<string, number>();
  nextSubspecies.forEach((s, idx) => subIndex.set(s.noteId.toLowerCase(), idx));

  let addedSubspecies = 0;
  for (const sub of incomingSubspecies) {
    const key = sub.noteId.toLowerCase();
    if (!subIndex.has(key)) {
      subIndex.set(key, nextSubspecies.length);
      nextSubspecies.push(sub);
      addedSubspecies++;
    }
  }

  return {
    speciesRecords: nextSpecies,
    embeddedSubspecies: nextSubspecies,
    addedSpecies,
    mergedSpecies,
    duplicatesPrevented,
    continuationPlatesLinked,
    conflictsFlagged,
    addedSubspecies,
    skippedStarterOverlaps,
    flaggedStarterOverlaps,
  };
}

