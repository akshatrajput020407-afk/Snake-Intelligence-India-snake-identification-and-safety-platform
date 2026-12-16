import {
  ExperimentalPhotoFeatures,
  FieldGuideSpeciesRecord,
  MatchCandidate,
  MedicalSignificanceLevel,
  SightingFormState,
  SpeciesRecord,
} from "../types";
import { UNVERIFIED_TEXT } from "../data/starterData";

function inferFieldGuideMedicalSignificance(
  tag: string | null | undefined
): { level: MedicalSignificanceLevel; warning: string } {
  const low = (tag || "").toLowerCase();
  if (low.includes("non-venomous") || low.includes("harmless")) {
    return {
      level: "NON_VENOMOUS",
      warning:
        "Field Guide classification: Non-venomous. Keep a safe distance and avoid handling any wild snake.",
    };
  }
  if (low.includes("mildly venomous") || low.includes("rear-fanged")) {
    return {
      level: "MILDLY_VENOMOUS",
      warning:
        "Field Guide classification: Mildly venomous. Do not handle; seek medical care if bitten or experiencing local reaction.",
    };
  }
  if (low.includes("venomous") || low.includes("dangerously")) {
    return {
      level: "VENOMOUS_MEDICALLY_IMPORTANT",
      warning:
        "Field Guide classification: Venomous / medically significant. Keep distance; if bitten, go to an emergency hospital immediately (call 112).",
    };
  }
  return {
    level: "UNKNOWN_CAUTION",
    warning:
      "Treat with caution: medical significance requires expert confirmation. Do not approach or handle; seek hospital evaluation for any bite.",
  };
}

function fieldGuideToMatchSpecies(fg: FieldGuideSpeciesRecord): SpeciesRecord {
  const med = inferFieldGuideMedicalSignificance(fg.bookVenomAndRarityTag);
  const sizeParts = [
    fg.lengthAdult ? `Adult: ${fg.lengthAdult}` : "",
    fg.lengthMaximum ? `Max: ${fg.lengthMaximum}` : "",
  ].filter(Boolean);
  return {
    id: fg.id,
    scientificName: fg.scientificName,
    taxonomicAuthority: fg.taxonomicAuthority || UNVERIFIED_TEXT,
    commonEnglishName: fg.commonName,
    family: fg.family,
    medicalSignificance: med.level,
    venomWarning: med.warning,
    behaviourSummary: fg.activityAndBehaviour || UNVERIFIED_TEXT,
    lookAlikes: fg.lookAlikesMentionedInBook || UNVERIFIED_TEXT,
    appearance: `${fg.appearanceAndColour || ""} ${fg.bodyPatterns || ""} ${fg.distinguishingCharacteristics || ""}`.trim() || UNVERIFIED_TEXT,
    sizeRange: sizeParts.join(" · ") || UNVERIFIED_TEXT,
    habitat: fg.habitat || UNVERIFIED_TEXT,
    food: fg.food || UNVERIFIED_TEXT,
    distribution: fg.geographicalDistribution || UNVERIFIED_TEXT,
    conservationStatus: fg.bookVenomAndRarityTag || UNVERIFIED_TEXT,
    imageUrl: "",
    imageLicence: "See Species Photo Registry",
    creatorAttribution: "Whitaker & Captain",
    sourceTitle: `${fg.bookTitle} (Book p. ${fg.accountPrintedPage})`,
    sourceUrl: "",
    accessDate: fg.importedAt?.slice(0, 10) || UNVERIFIED_TEXT,
    reviewer: "SOURCE_EXTRACTED",
    verificationStatus: fg.verificationStatus,
  };
}

/**
 * Compares user-provided observations (and optional experimental photo features)
 * against curated verified records, loaded Field Guide records, or Demo Mode entries.
 * Never returns confidence percentages or replaces clinical care.
 * Returns at most 3 candidates.
 */
export function evaluateSightingMatches(
  speciesList: SpeciesRecord[],
  form: SightingFormState,
  photoFeatures: ExperimentalPhotoFeatures | null,
  demoMode: boolean,
  fieldGuideList: FieldGuideSpeciesRecord[] = []
): {
  candidates: MatchCandidate[];
  insufficientReason: string | null;
  eligibleRecordCount: number;
} {
  const seenBinomials = new Set<string>();
  const eligibleSpecies: SpeciesRecord[] = [];

  for (const sp of speciesList) {
    if (sp.verificationStatus === "VERIFIED" || (demoMode && sp.isDemoRecord)) {
      eligibleSpecies.push(sp);
      seenBinomials.add(sp.scientificName.trim().toLowerCase());
    }
  }

  for (const fg of fieldGuideList) {
    const key = (fg.speciesBinomial || fg.canonicalScientificName || fg.scientificName)
      .trim()
      .toLowerCase();
    if (!seenBinomials.has(key)) {
      seenBinomials.add(key);
      eligibleSpecies.push(fieldGuideToMatchSpecies(fg));
    }
  }

  if (eligibleSpecies.length === 0) {
    return {
      candidates: [],
      eligibleRecordCount: 0,
      insufficientReason:
        "Insufficient information — ask a qualified local expert. None of the currently loaded species records have verified descriptive fields yet.",
    };
  }

  const hasManualGuidedInput =
    form.visibleColours.some((c) => c !== "Not sure") ||
    form.visiblePatterns.some((p) => p !== "Not sure") ||
    (form.habitat && form.habitat !== "Not sure") ||
    (form.whereSeen && form.whereSeen !== "Not sure") ||
    (form.sizeCategory && form.sizeCategory !== "Not sure") ||
    Boolean(form.state) ||
    (form.timeOfSighting && form.timeOfSighting !== "Not sure");

  if (!hasManualGuidedInput && photoFeatures) {
    if (!photoFeatures.snakeVisible && photoFeatures.classificationStatus !== "IMAGE_TOO_UNCLEAR") {
      return {
        candidates: [],
        eligibleRecordCount: eligibleSpecies.length,
        insufficientReason:
          "No snake detected in this submitted image. Do not move closer to retake a shot; use the Guided Form if you observed a snake from a safe distance.",
      };
    }
    if (photoFeatures.classificationStatus === "IMAGE_TOO_UNCLEAR" || photoFeatures.imageTooUnclear) {
      return {
        candidates: [],
        eligibleRecordCount: eligibleSpecies.length,
        insufficientReason:
          photoFeatures.insufficientReason ||
          "Image too unclear to analyse reliably. Blur, lighting, distance, or occlusion prevents safe species matching.",
      };
    }
    if (
      photoFeatures.classificationStatus === "SNAKE_DETECTED_NO_INDIAN_MATCH" ||
      photoFeatures.outsideIndianCatalog
    ) {
      return {
        candidates: [],
        eligibleRecordCount: eligibleSpecies.length,
        insufficientReason:
          photoFeatures.insufficientReason ||
          "A snake is visible, but its traits do not match the Indian Snake Intelligence catalog. It may belong to a species outside this geographic database, so no Indian match was forced.",
      };
    }
  }

  const usablePhotoFeatures =
    photoFeatures &&
    photoFeatures.snakeVisible &&
    photoFeatures.classificationStatus !== "SNAKE_DETECTED_NO_INDIAN_MATCH" &&
    photoFeatures.classificationStatus !== "IMAGE_TOO_UNCLEAR"
      ? photoFeatures
      : null;

  const userColours = form.visibleColours.filter((c) => c !== "Not sure");
  const photoColours = (usablePhotoFeatures?.visibleColours ?? []).filter(
    (c) => c !== "Mixed / Unclear" && c !== "Unclear"
  );
  const effectiveColours = new Set<string>([...userColours, ...photoColours]);

  const userPatterns = form.visiblePatterns.filter((p) => p !== "Not sure");
  const photoPatterns = (usablePhotoFeatures?.visiblePatterns ?? []).filter(
    (p) => p !== "Unclear"
  );
  const effectivePatterns = new Set<string>([...userPatterns, ...photoPatterns]);

  const photoSetting =
    usablePhotoFeatures?.visibleSetting &&
    usablePhotoFeatures.visibleSetting !== "Unclear"
      ? usablePhotoFeatures.visibleSetting
      : "";

  const effectiveWhereSeen =
    form.whereSeen && form.whereSeen !== "Not sure"
      ? form.whereSeen
      : photoSetting;

  const hasAnySignal =
    effectiveColours.size > 0 ||
    effectivePatterns.size > 0 ||
    (form.habitat && form.habitat !== "Not sure") ||
    Boolean(effectiveWhereSeen) ||
    (form.sizeCategory && form.sizeCategory !== "Not sure") ||
    Boolean(form.state) ||
    (form.timeOfSighting && form.timeOfSighting !== "Not sure");

  if (!hasAnySignal) {
    if (photoFeatures && !photoFeatures.snakeVisible) {
      return {
        candidates: [],
        eligibleRecordCount: eligibleSpecies.length,
        insufficientReason:
          "No snake detected in this submitted image. Do not move closer to take another photo; switch to the Guided Form to enter what you saw from a safe distance.",
      };
    }
    return {
      candidates: [],
      eligibleRecordCount: eligibleSpecies.length,
      insufficientReason:
        "Insufficient observation detail — ask a qualified local expert. Please provide at least one safe observation (such as state, general colour, visible pattern, habitat, or where the snake was seen) without approaching the snake.",
    };
  }

  const scored: { candidate: MatchCandidate; score: number }[] = [];

  for (const sp of eligibleSpecies) {
    const reasons: string[] = [];
    const uncertain: string[] = [];
    let score = 0;

    const blobAppearance = `${sp.appearance} ${sp.habitat} ${sp.distribution} ${sp.sizeRange}`.toLowerCase();
    const kw = sp.matchKeywords;

    // 1. State match
    if (form.state) {
      const stateMatch =
        kw?.states?.some((s) => s.toLowerCase() === form.state.toLowerCase()) ||
        (sp.distribution !== UNVERIFIED_TEXT &&
          sp.distribution.toLowerCase().includes(form.state.toLowerCase()));
      if (stateMatch) {
        score += 2;
        const locLabel = form.district.trim()
          ? `${form.district.trim()}, ${form.state}`
          : form.state;
        reasons.push(`Location (${locLabel}) overlaps with recorded state range notes.`);
      } else {
        uncertain.push(`State (${form.state}) is not listed in this record's current range notes.`);
      }
    }

    // 2. Visible colours
    if (effectiveColours.size > 0) {
      const matchedCols: string[] = [];
      const fromPhotoCols: string[] = [];
      effectiveColours.forEach((col) => {
        const token = col.split("/")[0].trim().toLowerCase();
        if (
          kw?.colours?.includes(col) ||
          (sp.appearance !== UNVERIFIED_TEXT && blobAppearance.includes(token))
        ) {
          matchedCols.push(col);
          if (!userColours.includes(col) && photoColours.includes(col)) {
            fromPhotoCols.push(col);
          }
        }
      });
      if (matchedCols.length > 0) {
        score += matchedCols.length * 2;
        const sourceNote =
          fromPhotoCols.length === matchedCols.length
            ? "from experimental photo features"
            : fromPhotoCols.length > 0
              ? "from form & experimental photo features"
              : "from your observation";
        reasons.push(
          `Visible colour (${matchedCols.join(", ")}) ${sourceNote} overlaps with appearance notes.`
        );
      } else {
        uncertain.push(
          `Selected colour (${Array.from(effectiveColours).join(", ")}) did not match this record's appearance notes.`
        );
      }
    }

    // 3. Visible patterns
    if (effectivePatterns.size > 0) {
      const matchedPats: string[] = [];
      const fromPhotoPats: string[] = [];
      effectivePatterns.forEach((pat) => {
        const token = pat.split("/")[0].trim().toLowerCase();
        if (
          kw?.patterns?.includes(pat) ||
          (sp.appearance !== UNVERIFIED_TEXT && blobAppearance.includes(token))
        ) {
          matchedPats.push(pat);
          if (!userPatterns.includes(pat) && photoPatterns.includes(pat)) {
            fromPhotoPats.push(pat);
          }
        }
      });
      if (matchedPats.length > 0) {
        score += matchedPats.length * 2.5;
        const sourceNote =
          fromPhotoPats.length === matchedPats.length
            ? "from experimental photo features"
            : fromPhotoPats.length > 0
              ? "from form & experimental photo features"
              : "from your observation";
        reasons.push(
          `Visible pattern (${matchedPats.join(", ")}) ${sourceNote} overlaps with pattern notes.`
        );
      } else {
        uncertain.push(
          `Selected pattern (${Array.from(effectivePatterns).join(", ")}) did not match this record's pattern notes.`
        );
      }
    }

    // 4. Habitat
    if (form.habitat && form.habitat !== "Not sure") {
      const habToken = form.habitat.split("/")[0].trim().toLowerCase();
      if (
        kw?.habitats?.includes(form.habitat) ||
        (sp.habitat !== UNVERIFIED_TEXT && sp.habitat.toLowerCase().includes(habToken))
      ) {
        score += 2;
        reasons.push(`Habitat / setting (${form.habitat}) aligns with recorded habitat notes.`);
      } else {
        uncertain.push(`Habitat (${form.habitat}) is not listed in this record.`);
      }
    }

    // 5. Where seen (or experimental photo visibleSetting fallback)
    if (effectiveWhereSeen) {
      const whereToken = effectiveWhereSeen.split("/")[0].trim().toLowerCase();
      const matchedWhere =
        kw?.locationsSeen?.some(
          (loc) =>
            loc.toLowerCase() === effectiveWhereSeen.toLowerCase() ||
            loc.toLowerCase().includes(whereToken)
        ) ||
        (sp.habitat !== UNVERIFIED_TEXT &&
          sp.habitat.toLowerCase().includes(whereToken));
      if (matchedWhere) {
        score += 1.5;
        const usingPhotoSetting =
          (!form.whereSeen || form.whereSeen === "Not sure") && Boolean(photoSetting);
        reasons.push(
          `Where seen (${effectiveWhereSeen}${usingPhotoSetting ? ", experimental photo setting" : ""}) matches recorded notes.`
        );
      } else {
        uncertain.push(`Position (${effectiveWhereSeen}) was not listed in this record.`);
      }
    }

    // 6. Size category
    if (form.sizeCategory && form.sizeCategory !== "Not sure") {
      const sizeWord = form.sizeCategory.split(" ")[0].toLowerCase();
      if (
        kw?.sizeCategories?.includes(form.sizeCategory) ||
        (sp.sizeRange !== UNVERIFIED_TEXT && sp.sizeRange.toLowerCase().includes(sizeWord))
      ) {
        score += 1.5;
        reasons.push(`Approximate size (${form.sizeCategory}) overlaps with size notes.`);
      } else {
        uncertain.push(`Size category (${form.sizeCategory}) differs from this record's typical size notes.`);
      }
    }

    // 7. Time of sighting
    if (form.timeOfSighting && form.timeOfSighting !== "Not sure") {
      if (kw?.activityTimes?.includes(form.timeOfSighting)) {
        score += 1;
        reasons.push(`Time of sighting (${form.timeOfSighting}) matches recorded activity notes.`);
      } else {
        uncertain.push(`Time of sighting (${form.timeOfSighting}) is outside this record's primary activity notes.`);
      }
    }

    if (reasons.length > 0) {
      scored.push({
        score,
        candidate: {
          species: sp,
          matchedReasons: reasons,
          unmatchedOrUncertain: uncertain,
          isDemoMatch: Boolean(sp.isDemoRecord),
        },
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const topThree = scored.slice(0, 3).map((item) => item.candidate);

  if (topThree.length === 0) {
    return {
      candidates: [],
      eligibleRecordCount: eligibleSpecies.length,
      insufficientReason:
        "Insufficient information — ask a qualified local expert. No verified records in the current dataset overlapped with the provided sighting features.",
    };
  }

  return {
    candidates: topThree,
    insufficientReason: null,
    eligibleRecordCount: eligibleSpecies.length,
  };
}

/** RFC-4180 aware CSV parser */
export function parseCsvText(csvText: string): Record<string, string>[] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        currentRow.push(currentField.trim());
        currentField = "";
      } else if (ch === "\n") {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = "";
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());

  return rows.slice(1).map((values) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = values[idx] ?? "";
    });
    return obj;
  });
}

export function serializeToCsv(
  headers: string[],
  rows: Record<string, unknown>[]
): string {
  const escapeCell = (val: unknown): string => {
    const str = val === null || val === undefined ? "" : String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(",")),
  ];
  return lines.join("\n");
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const SPECIES_CSV_HEADERS = [
  "id",
  "scientificName",
  "taxonomicAuthority",
  "commonEnglishName",
  "appearance",
  "sizeRange",
  "habitat",
  "food",
  "distribution",
  "conservationStatus",
  "imageUrl",
  "imageLicence",
  "creatorAttribution",
  "sourceTitle",
  "sourceUrl",
  "accessDate",
  "reviewer",
  "verificationStatus",
];

export const REGIONAL_NAMES_CSV_HEADERS = [
  "id",
  "speciesId",
  "scientificName",
  "regionalName",
  "language",
  "state",
  "district",
  "sourceTitle",
  "sourceUrl",
  "accessDate",
  "reviewer",
  "verificationStatus",
];

export const HOSPITALS_CSV_HEADERS = [
  "id",
  "name",
  "address",
  "phone",
  "state",
  "district",
  "source",
  "sourceUrl",
  "lastCheckedDate",
  "snakebiteCapabilityVerified",
  "notes",
];
