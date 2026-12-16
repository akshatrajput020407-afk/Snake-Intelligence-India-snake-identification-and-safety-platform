export type VerificationStatus =
  | "STARTER RECORD — NEEDS TAXONOMIC / EXPERT REVIEW"
  | "SOURCE_EXTRACTED"
  | "VERIFIED"
  | "PENDING REVIEW"
  | "DEMO SAMPLE — FICTIONAL OBSERVATION";

export type ReviewStatus = "PENDING" | "IN_REVIEW" | "REVIEWED";

export interface FieldGuidePageReference {
  bookTitle: string;
  printedPage: number;
  pdfPage: number;
  verificationStatus: "SOURCE_EXTRACTED" | "NOT DOCUMENTED" | "NOT_DOCUMENTED_IN_PART_1";
}

export interface FieldGuideIndependentSourceNote {
  citedSource: string;
  note: string;
  bookTitle: string;
  printedPage: number;
  pdfPage: number;
  verificationStatus: string;
}

export interface FieldGuideOverlapInfo {
  hasStarterOverlap: boolean;
  overlapType: "none" | "exact_scientific_name" | "species_binomial";
  matchedStarterId?: string;
  matchedStarterScientificName?: string;
  matchedStarterCommonName?: string;
  note?: string;
}

export interface FieldGuideSpeciesRecord {
  id: string;
  recordId: string;
  collection: "field_guide_extracted";
  checklistNumber: number;
  commonName: string;
  scientificName: string;
  canonicalScientificName: string;
  speciesBinomial: string;
  taxonomicAuthority: string;
  smith1943Name: string | null;
  family: string;
  bookTitle: string;
  accountPrintedPage: number;
  accountPdfPage: number;
  platePrintedPages: number[];
  platePdfPages: number[];
  checklistPrintedPage: number;
  checklistPdfPage: number;
  additionalReferences: {
    note: string;
    bookTitle: string;
    printedPage: number;
    pdfPage: number;
    verificationStatus: string;
  }[];
  bookVenomAndRarityTag: string;
  appearanceAndColour: string;
  bodyPatterns: string;
  lengthHatchling: string | null;
  lengthAdult: string | null;
  lengthMaximum: string | null;
  lengthNote: string | null;
  habitat: string | null;
  geographicalDistribution: string;
  activityAndBehaviour: string;
  food: string | null;
  distinguishingCharacteristics: string;
  lookAlikesMentionedInBook: string;
  generalResemblanceOrConfusion?: string;
  independentSourceNotes?: FieldGuideIndependentSourceNote[];
  uncertaintyFlags: { field: string; note: string }[];
  missingFieldsInPart1: string[];
  safetyDisclaimer: string;
  verificationStatus: "SOURCE_EXTRACTED";
  taxonomyReviewStatus: ReviewStatus;
  expertReviewStatus: ReviewStatus;
  starterOverlap: FieldGuideOverlapInfo;
  importedAt: string;
}

export interface FieldGuideEmbeddedSubspecies {
  noteId: string;
  parentSpeciesRecordId: string;
  checklistNumber: number;
  commonName: string;
  scientificName: string;
  smith1943Name: string | null;
  family: string;
  bookTitle: string;
  printedPage: number;
  pdfPage: number;
  note: string;
  distinguishingCharacteristics: string;
  geographicalDistribution: string;
  independentSourceNotes?: FieldGuideIndependentSourceNote[];
  verificationStatus: "SOURCE_EXTRACTED";
  taxonomyReviewStatus: ReviewStatus;
  expertReviewStatus: ReviewStatus;
}

export interface ChecklistTaxonRecord {
  checklistNumber: number;
  collection: "checklist_taxa";
  family: string;
  scientificName: string;
  smith1943Name: string | null;
  commonName: string;
  subspecies: {
    scientificName: string;
    smith1943Name: string | null;
    commonName: string | null;
  }[];
  footnoteRefs: string[];
  bookTitle: string;
  printedPage: number;
  pdfPage: number;
  verificationStatus: "SOURCE_EXTRACTED";
  taxonomyReviewStatus: ReviewStatus;
  expertReviewStatus: ReviewStatus;
}

export interface FieldGuideDatasetMeta {
  datasetName: string;
  bookTitle: string;
  authors: string[];
  partCovered: string;
  pageMappingRule: string;
  checklistPrintedPageRange: string;
  checklistPdfPageRange: string;
  checklistCutoffDate: string;
  importedAt: string;
  verificationStatus: "SOURCE_EXTRACTED";
  taxonomyReviewStatus: ReviewStatus;
  expertReviewStatus: ReviewStatus;
  countDiscrepancyNote?: string;
}

export type MedicalSignificanceLevel =
  | "VENOMOUS_BIG_FOUR"
  | "VENOMOUS_MEDICALLY_IMPORTANT"
  | "MILDLY_VENOMOUS"
  | "NON_VENOMOUS"
  | "UNKNOWN_CAUTION";

export interface SpeciesRecord {
  id: string;
  scientificName: string;
  taxonomicAuthority: string;
  commonEnglishName: string;
  family?: string;
  medicalSignificance?: MedicalSignificanceLevel;
  venomWarning?: string;
  behaviourSummary?: string;
  lookAlikes?: string;
  safetyGuidance?: string;
  appearance: string;
  sizeRange: string;
  habitat: string;
  food: string;
  distribution: string;
  conservationStatus: string;
  imageUrl: string;
  imageLicence: string;
  creatorAttribution: string;
  sourceTitle: string;
  sourceUrl: string;
  accessDate: string;
  reviewer: string;
  verificationStatus: VerificationStatus | string;
  /** Optional structured tags used strictly for transparent feature comparison when verified or demo-enabled */
  matchKeywords?: {
    colours?: string[];
    patterns?: string[];
    habitats?: string[];
    locationsSeen?: string[];
    sizeCategories?: string[];
    states?: string[];
    activityTimes?: string[];
  };
  isDemoRecord?: boolean;
}

export interface RegionalNameRecord {
  id: string;
  speciesId: string;
  scientificName: string;
  regionalName: string;
  language: string;
  state: string;
  district: string;
  sourceTitle: string;
  sourceUrl: string;
  accessDate: string;
  reviewer: string;
  verificationStatus: VerificationStatus | string;
  isDemoRecord?: boolean;
}

export interface HospitalRecord {
  id: string;
  name: string;
  address: string;
  phone: string;
  state: string;
  district: string;
  source: string;
  sourceUrl?: string;
  lastCheckedDate: string;
  snakebiteCapabilityVerified: "Verified" | "Not verified";
  notes?: string;
  isDemoRecord?: boolean;
}

export interface AntivenomRecord {
  id: string;
  productName: string;
  region: string;
  providerConfirmation: string;
  source: string;
  sourceUrl?: string;
  lastCheckedDate: string;
  availabilityNote: string;
  isDemoRecord?: boolean;
}

export interface RescueContactRecord {
  id: string;
  organisationName: string;
  phone: string;
  state: string;
  district: string;
  source: string;
  sourceUrl?: string;
  lastCheckedDate: string;
  verifiedBy: string;
  isDemoRecord?: boolean;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  savedAt: string;
}

export interface SightingFormState {
  pathMode: "guided" | "photo_only" | "no_photo";
  state: string;
  district: string;
  habitat: string;
  sizeCategory: string;
  visibleColours: string[];
  visiblePatterns: string[];
  whereSeen: string;
  timeOfSighting: string;
  additionalNotes: string;
}

export interface PhotoSpeciesCandidate {
  recordId: string;
  collection: "starter" | "field_guide";
  commonName: string;
  scientificName: string;
  family?: string;
  medicalSignificance?: string;
  venomWarning?: string;
  appearanceSummary?: string;
  habitatSummary?: string;
  distributionSummary?: string;
  verificationStatus: string;
  supportingVisibleFeatures: string[];
  similarLookingAlternatives: string[];
  cautionNote: string;
}

export type ScannerClassificationStatus =
  | "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION"
  | "SNAKE_DETECTED_SPECIES_UNCERTAIN"
  | "SNAKE_DETECTED_NO_INDIAN_MATCH"
  | "NO_SNAKE_DETECTED"
  | "IMAGE_TOO_UNCLEAR";

export interface ExperimentalPhotoFeatures {
  snakeVisible: boolean;
  classificationStatus?: ScannerClassificationStatus;
  outsideIndianCatalog?: boolean;
  imageTooUnclear?: boolean;
  visibleColours: string[];
  visiblePatterns: string[];
  visibleSetting: string;
  apparentBuild: string;
  observationalSummary: string;
  /** Broad morphology hint only; never a species identification or venom assessment. */
  broadVisualGroupCue?: string;
  limitationsNote: string;
  insufficientInformation?: boolean;
  insufficientReason?: string;
  possibleCandidates?: PhotoSpeciesCandidate[];
  similarLookingAlternatives?: string[];
  analyzedModel?: string;
  fallbackUsed?: boolean;
  timings?: {
    validationAndDecodeMs: number;
    catalogPrepMs: number;
    geminiApiMs: number;
    catalogMatchMs: number;
    totalServerMs: number;
  };
}

export interface MatchCandidate {
  species: SpeciesRecord;
  matchedReasons: string[];
  unmatchedOrUncertain: string[];
  isDemoMatch: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  dataset: string;
  summary: string;
}

export interface SourceReference {
  id: string;
  title: string;
  organisation: string;
  url: string;
  category: string;
  reviewNote: string;
}

export type AppRoute =
  | "home"
  | "identify"
  | "directory"
  | "hospitals"
  | "health"
  | "safety"
  | "sos"
  | "workspace"
  | "sources"
  | "readme";
