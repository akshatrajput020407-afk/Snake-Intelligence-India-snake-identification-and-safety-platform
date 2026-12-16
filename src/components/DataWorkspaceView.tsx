import React, { useState } from "react";
import {
  AlertCircle,
  Archive,
  BookOpen,
  Camera,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  ListChecks,
  Loader2,
  LogOut,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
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
import {
  HOSPITALS_CSV_HEADERS,
  REGIONAL_NAMES_CSV_HEADERS,
  SPECIES_CSV_HEADERS,
  parseCsvText,
  serializeToCsv,
  triggerFileDownload,
} from "../utils/matchingAndCsv";
import {
  FIELD_GUIDE_PART1_CSV_URL,
  FIELD_GUIDE_PART1_JSON_URL,
  FIELD_GUIDE_PART2_SEGMENTS,
  FIELD_GUIDE_PENDING_BATCH_201_240,
  FieldGuideContinuationPlateRef,
  FieldGuideContinuationTextUpdate,
  FieldGuideImportPreview,
  FieldGuidePart2ImportPreview,
  buildFieldGuideImportPreview,
  buildFieldGuidePart2ImportPreview,
} from "../utils/fieldGuideImport";
import { UNVERIFIED_TEXT } from "../data/starterData";
import { PhotoManagementPanel } from "./PhotoManagementPanel";
import type { ResearchBackupManifest } from "../utils/researchBackupExport";

type DatasetKind = "species" | "regionalNames" | "hospitals";
type WorkspaceSectionTab = "datasets" | "photos";

interface ValidatedPreviewRow {
  rowIndex: number;
  raw: Record<string, string>;
  errors: string[];
  warnings: string[];
  isDuplicateId: boolean;
  isDuplicateName: boolean;
}

interface FieldGuideImportResult {
  addedSpecies: number;
  updatedExistingFieldGuide: number;
  skippedExistingFieldGuide: number;
  skippedStarterOverlaps: number;
  flaggedStarterOverlaps: number;
  addedChecklistTaxa: number;
  skippedExistingChecklist: number;
}

interface FieldGuidePart2ImportResult {
  addedSpecies: number;
  mergedSpecies: number;
  duplicatesPrevented: number;
  continuationPlatesLinked: number;
  conflictsFlagged: number;
  addedSubspecies: number;
  skippedStarterOverlaps: number;
  flaggedStarterOverlaps: number;
  rejectedCount: number;
  totalFieldGuideSpecies: number;
}

interface DataWorkspaceViewProps {
  species: SpeciesRecord[];
  fieldGuideSpecies: FieldGuideSpeciesRecord[];
  fieldGuideSubspecies: FieldGuideEmbeddedSubspecies[];
  fieldGuideMeta: FieldGuideDatasetMeta | null;
  checklistTaxa: ChecklistTaxonRecord[];
  regionalNames: RegionalNameRecord[];
  hospitals: HospitalRecord[];
  antivenomRecords?: AntivenomRecord[];
  rescueContacts?: RescueContactRecord[];
  auditLog: AuditLogEntry[];
  onImportSpecies: (
    rows: SpeciesRecord[],
    strategy: "skip_duplicates" | "explicit_update"
  ) => void;
  onImportRegionalNames: (rows: RegionalNameRecord[]) => void;
  onImportHospitals: (rows: HospitalRecord[]) => void;
  onImportFieldGuideDataset: (payload: {
    speciesRecords: FieldGuideSpeciesRecord[];
    embeddedSubspecies: FieldGuideEmbeddedSubspecies[];
    checklistTaxa: ChecklistTaxonRecord[];
    meta: FieldGuideDatasetMeta;
    overlapStrategy: "keep_separate" | "skip_starter_overlaps";
    updateExistingFieldGuide?: boolean;
  }) => FieldGuideImportResult;
  onImportFieldGuidePart2Dataset: (payload: {
    speciesRecords: FieldGuideSpeciesRecord[];
    embeddedSubspecies: FieldGuideEmbeddedSubspecies[];
    continuationPlates: FieldGuideContinuationPlateRef[];
    continuationTextUpdates?: FieldGuideContinuationTextUpdate[];
    rejectedCount: number;
    overlapStrategy: "keep_separate" | "skip_starter_overlaps";
    mergeExistingFieldGuide?: boolean;
  }) => FieldGuidePart2ImportResult;
  onClearFieldGuideDataset: () => void;
  onOpenDirectoryTab: (
    tab: "species" | "field_guide" | "checklist" | "regional"
  ) => void;
  onLogPhotoAudit?: (action: string, summary: string) => void;
  adminToken?: string | null;
  adminAuthMode?: string;
  onAdminLogout?: () => void;
}

export function DataWorkspaceView({
  species,
  fieldGuideSpecies,
  fieldGuideSubspecies,
  fieldGuideMeta,
  checklistTaxa,
  regionalNames,
  hospitals,
  antivenomRecords = [],
  rescueContacts = [],
  auditLog,
  onImportSpecies,
  onImportRegionalNames,
  onImportHospitals,
  onImportFieldGuideDataset,
  onImportFieldGuidePart2Dataset,
  onClearFieldGuideDataset,
  onOpenDirectoryTab,
  onLogPhotoAudit,
  adminToken,
  adminAuthMode,
  onAdminLogout,
}: DataWorkspaceViewProps) {
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceSectionTab>("datasets");
  const [dataset, setDataset] = useState<DatasetKind>("species");
  const [fileName, setFileName] = useState<string>("");
  const [parseError, setParseError] = useState<string>("");
  const [previewRows, setPreviewRows] = useState<ValidatedPreviewRow[]>([]);
  const [duplicateStrategy, setDuplicateStrategy] = useState<
    "skip_duplicates" | "explicit_update"
  >("skip_duplicates");
  const [importSuccess, setImportSuccess] = useState<string>("");

  // Field Guide Part 1 dataset preview & import state
  const [fgLoading, setFgLoading] = useState<boolean>(false);
  const [fgError, setFgError] = useState<string>("");
  const [fgPreview, setFgPreview] = useState<FieldGuideImportPreview | null>(
    null
  );
  const [fgOverlapStrategy, setFgOverlapStrategy] = useState<
    "keep_separate" | "skip_starter_overlaps"
  >("keep_separate");
  const [fgUpdateExisting, setFgUpdateExisting] = useState<boolean>(false);
  const [fgImportMessage, setFgImportMessage] = useState<string>("");

  // Read-only Complete Research Backup (ZIP) state
  const [backupExporting, setBackupExporting] = useState<boolean>(false);
  const [backupError, setBackupError] = useState<string>("");
  const [lastBackupReport, setLastBackupReport] = useState<{
    fileName: string;
    zipSizeBytes: number;
    manifest: ResearchBackupManifest;
  } | null>(null);

  const handleDownloadCompleteBackupZip = async () => {
    setBackupExporting(true);
    setBackupError("");
    try {
      const { downloadCompleteResearchBackupZip } = await import(
        "../utils/researchBackupExport"
      );
      const result = await downloadCompleteResearchBackupZip({
        fieldGuideSpecies,
        checklistTaxa,
        starterSpecies: species,
        subspeciesNotes: fieldGuideSubspecies,
        regionalNames,
        hospitals,
        antivenomRecords,
        rescueContacts,
        fieldGuideMeta,
        auditLog,
      });
      setLastBackupReport(result);
    } catch (err) {
      setBackupError(
        err instanceof Error
          ? err.message
          : "Could not generate the complete research backup ZIP."
      );
    } finally {
      setBackupExporting(false);
    }
  };

  const handleLoadPart1Preview = async () => {
    setFgLoading(true);
    setFgError("");
    setFgImportMessage("");
    setFgUpdateExisting(false);
    try {
      const response = await fetch(FIELD_GUIDE_PART1_JSON_URL, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(
          `Could not load ${FIELD_GUIDE_PART1_JSON_URL} (HTTP ${response.status}).`
        );
      }
      const rawJson = await response.json();
      const preview = buildFieldGuideImportPreview(
        rawJson,
        species,
        fieldGuideSpecies,
        checklistTaxa
      );
      setFgPreview(preview);
    } catch (err) {
      setFgError(
        err instanceof Error
          ? err.message
          : "Failed to read Field_Guide_Part1.json."
      );
      setFgPreview(null);
    } finally {
      setFgLoading(false);
    }
  };

  const handleConfirmPart1Import = () => {
    if (!fgPreview) return;
    const result = onImportFieldGuideDataset({
      speciesRecords: fgPreview.speciesPreviewRows.map((r) => r.record),
      embeddedSubspecies: fgPreview.embeddedSubspecies,
      checklistTaxa: fgPreview.checklistTaxa,
      meta: fgPreview.meta,
      overlapStrategy: fgOverlapStrategy,
      updateExistingFieldGuide: fgUpdateExisting,
    });

    setFgImportMessage(
      `Imported ${result.addedSpecies} new and refreshed ${result.updatedExistingFieldGuide} existing Field Guide research record(s) (${result.flaggedStarterOverlaps} flagged with starter scientific-name overlap, ${result.skippedStarterOverlaps} starter overlaps skipped, ${result.skippedExistingFieldGuide} existing Field Guide duplicates skipped) and ${result.addedChecklistTaxa} separate checklist taxa (${result.skippedExistingChecklist} already present). All ${species.length} starter records remained untouched. Saved locally so records survive page refresh.`
    );
    setFgPreview(null);
  };

  // Field Guide Part 2 (Segments 1–4, PDF pp. 101–180 / Book pp. 83–162) preview & import state
  const [p2Loading, setP2Loading] = useState<boolean>(false);
  const [p2Error, setP2Error] = useState<string>("");
  const [p2Preview, setP2Preview] =
    useState<FieldGuidePart2ImportPreview | null>(null);
  const [p2OverlapStrategy, setP2OverlapStrategy] = useState<
    "keep_separate" | "skip_starter_overlaps"
  >("keep_separate");
  const [p2ImportMessage, setP2ImportMessage] = useState<string>("");

  const handleLoadPart2Preview = async () => {
    setP2Loading(true);
    setP2Error("");
    setP2ImportMessage("");
    try {
      const payloads: { fileName: string; rawJson: unknown }[] = [];
      for (const seg of FIELD_GUIDE_PART2_SEGMENTS) {
        const resp = await fetch(seg.jsonUrl, { cache: "no-store" });
        if (!resp.ok) {
          throw new Error(
            `Missing or unreadable file: ${seg.jsonFileName} (HTTP ${resp.status}).`
          );
        }
        payloads.push({
          fileName: seg.jsonFileName,
          rawJson: await resp.json(),
        });
      }
      const preview = buildFieldGuidePart2ImportPreview(
        payloads,
        species,
        fieldGuideSpecies
      );
      setP2Preview(preview);
    } catch (err) {
      setP2Error(
        err instanceof Error
          ? err.message
          : "Failed to load Field Guide Part 2 JSON segments."
      );
      setP2Preview(null);
    } finally {
      setP2Loading(false);
    }
  };

  const handleConfirmPart2Import = () => {
    if (!p2Preview) return;
    const result = onImportFieldGuidePart2Dataset({
      speciesRecords: p2Preview.speciesPreviewRows.map((r) => r.record),
      embeddedSubspecies: p2Preview.embeddedSubspecies,
      continuationPlates: p2Preview.continuationPlates,
      continuationTextUpdates: p2Preview.continuationTextUpdates,
      rejectedCount: p2Preview.rejectedRecords.length,
      overlapStrategy: p2OverlapStrategy,
      mergeExistingFieldGuide: true,
    });
    setP2ImportMessage(
      `Imported ${result.addedSpecies} new Part 2 species, merged ${result.mergedSpecies} existing species, prevented ${result.duplicatesPrevented} duplicate(s), linked ${result.continuationPlatesLinked} continuation photo plate(s), added ${result.addedSubspecies} embedded subspecies note(s), rejected ${result.rejectedCount}. Total Field Guide accounts: ${result.totalFieldGuideSpecies}. Saved locally across reloads.`
    );
    setP2Preview(null);
  };

  // Pending Separate Batch: PDF pp. 201–240 (Book pp. 183–222) — Manual Preview & Explicit Commit (NEVER auto-imported)
  const [batch201Loading, setBatch201Loading] = useState<boolean>(false);
  const [batch201Committing, setBatch201Committing] = useState<boolean>(false);
  const [batch201Error, setBatch201Error] = useState<string>("");
  const [batch201Preview, setBatch201Preview] =
    useState<FieldGuidePart2ImportPreview | null>(null);
  const [batch201ImportReport, setBatch201ImportReport] =
    useState<FieldGuidePart2ImportResult | null>(null);

  const batch201ExistingCount = fieldGuideSpecies.filter((s) => {
    const match = /^FG-P2-SP-(\d+)$/i.exec(s.recordId);
    if (!match) return false;
    const num = Number(match[1]);
    return num >= 38 && num <= 54;
  }).length;
  const fgP2Sp037Record = fieldGuideSpecies.find(
    (s) => s.recordId.toLowerCase() === "fg-p2-sp-037"
  );
  const batch201ContinuationMerged = Boolean(
    fgP2Sp037Record &&
      fgP2Sp037Record.platePrintedPages.includes(183) &&
      fgP2Sp037Record.platePdfPages.includes(201)
  );
  const batch201FullyImported =
    batch201ExistingCount === 17 && batch201ContinuationMerged;

  const fetchValidatedBatch201Preview = async (): Promise<FieldGuidePart2ImportPreview> => {
    const resp = await fetch(FIELD_GUIDE_PENDING_BATCH_201_240.jsonUrl, {
      cache: "no-store",
    });
    if (!resp.ok) {
      throw new Error(
        `Missing or unreadable file: ${FIELD_GUIDE_PENDING_BATCH_201_240.jsonFileName} (HTTP ${resp.status}).`
      );
    }
    const rawJson = await resp.json();
    return buildFieldGuidePart2ImportPreview(
      [
        {
          fileName: FIELD_GUIDE_PENDING_BATCH_201_240.jsonFileName,
          rawJson,
        },
      ],
      species,
      fieldGuideSpecies
    );
  };

  const handleLoadBatch201Preview = async () => {
    setBatch201Loading(true);
    setBatch201Error("");
    try {
      const preview = await fetchValidatedBatch201Preview();
      setBatch201Preview(preview);
    } catch (err) {
      setBatch201Error(
        err instanceof Error
          ? err.message
          : "Failed to load Field_Guide_Part2_201-240.json for preview."
      );
      setBatch201Preview(null);
    } finally {
      setBatch201Loading(false);
    }
  };

  const handleConfirmBatch201Import = async () => {
    setBatch201Committing(true);
    setBatch201Error("");
    try {
      const validated = await fetchValidatedBatch201Preview();
      if (validated.rejectedRecords.length > 0) {
        throw new Error(
          `Validation rejected ${validated.rejectedRecords.length} record(s) in ${FIELD_GUIDE_PENDING_BATCH_201_240.jsonFileName}. Import aborted without changing existing records.`
        );
      }
      const result = onImportFieldGuidePart2Dataset({
        speciesRecords: validated.speciesPreviewRows.map((r) => r.record),
        embeddedSubspecies: validated.embeddedSubspecies,
        continuationPlates: validated.continuationPlates,
        continuationTextUpdates: validated.continuationTextUpdates,
        rejectedCount: validated.rejectedRecords.length,
        overlapStrategy: "keep_separate",
        mergeExistingFieldGuide: true,
      });
      setBatch201ImportReport(result);
      setBatch201Preview(null);
    } catch (err) {
      setBatch201Error(
        err instanceof Error
          ? err.message
          : "Failed to import Field_Guide_Part2_201-240.json."
      );
    } finally {
      setBatch201Committing(false);
    }
  };

  const validateRows = (
    kind: DatasetKind,
    rawRows: Record<string, string>[]
  ): ValidatedPreviewRow[] => {
    const seenIds = new Set<string>();
    const seenSciNames = new Set<string>();

    const existingIds = new Set(
      kind === "species"
        ? species.map((s) => s.id.toLowerCase())
        : kind === "regionalNames"
          ? regionalNames.map((r) => r.id.toLowerCase())
          : hospitals.map((h) => h.id.toLowerCase())
    );

    const existingSciNames = new Set(
      species.map((s) => s.scientificName.toLowerCase())
    );

    return rawRows.map((row, idx) => {
      const errors: string[] = [];
      const warnings: string[] = [];
      const idVal = (row.id || "").trim().toLowerCase();
      let isDuplicateId = false;
      let isDuplicateName = false;

      if (idVal) {
        if (seenIds.has(idVal) || existingIds.has(idVal)) {
          isDuplicateId = true;
          warnings.push("Duplicate ID detected (existing or within upload).");
        }
        seenIds.add(idVal);
      }

      if (kind === "species") {
        const sci = (row.scientificName || "").trim();
        const eng = (row.commonEnglishName || "").trim();
        if (!sci) errors.push("Missing required field: scientificName");
        if (!eng) errors.push("Missing required field: commonEnglishName");
        if (sci) {
          const sciLower = sci.toLowerCase();
          if (seenSciNames.has(sciLower) || existingSciNames.has(sciLower)) {
            isDuplicateName = true;
            warnings.push("Duplicate scientificName detected.");
          }
          seenSciNames.add(sciLower);
        }
        if (!row.sourceTitle && !row.sourceUrl) {
          warnings.push("Missing sourceTitle / sourceUrl.");
        }
        if (row.imageUrl && (!row.imageLicence || !row.creatorAttribution)) {
          warnings.push(
            "Image URL present without imageLicence and creatorAttribution."
          );
        }
        if (!row.verificationStatus) {
          warnings.push(
            "Missing verificationStatus (will default to PENDING REVIEW)."
          );
        }
        if (!row.reviewer) {
          warnings.push("Missing reviewer.");
        }
      } else if (kind === "regionalNames") {
        if (!row.regionalName)
          errors.push("Missing required field: regionalName");
        if (!row.language) errors.push("Missing required field: language");
        if (!row.state) errors.push("Missing required field: state");
        if (!row.scientificName)
          errors.push("Missing required field: scientificName");
        if (!row.sourceTitle && !row.sourceUrl) {
          warnings.push("Missing sourceTitle / sourceUrl.");
        }
        if (!row.verificationStatus) {
          warnings.push("Missing verificationStatus.");
        }
      } else {
        if (!row.name) errors.push("Missing required field: name");
        if (!row.address) errors.push("Missing required field: address");
        if (!row.phone) errors.push("Missing required field: phone");
        if (!row.state) errors.push("Missing required field: state");
        if (!row.source) warnings.push("Missing hospital source.");
        if (!row.lastCheckedDate) warnings.push("Missing lastCheckedDate.");
      }

      return {
        rowIndex: idx + 1,
        raw: row,
        errors,
        warnings,
        isDuplicateId,
        isDuplicateName,
      };
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setParseError("");
    setImportSuccess("");
    setPreviewRows([]);
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
      setParseError(
        "Native .xlsx/.xls Excel import is not implemented in this version. In Excel, choose File → Save As → CSV (UTF-8), then import the .csv file here."
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? "");
        let parsed: Record<string, string>[] = [];

        if (lower.endsWith(".json")) {
          const json = JSON.parse(text);
          const arr = Array.isArray(json) ? json : [json];
          parsed = arr.map((item) => {
            const flat: Record<string, string> = {};
            Object.entries(item ?? {}).forEach(([k, v]) => {
              flat[k] = v === null || v === undefined ? "" : String(v);
            });
            return flat;
          });
        } else if (lower.endsWith(".csv")) {
          parsed = parseCsvText(text);
        } else {
          setParseError("Please upload a .json or .csv file.");
          return;
        }

        if (parsed.length === 0) {
          setParseError("No data rows were found in the selected file.");
          return;
        }

        setPreviewRows(validateRows(dataset, parsed));
      } catch (err) {
        setParseError(
          `Could not parse file: ${err instanceof Error ? err.message : "Invalid syntax"}`
        );
      }
    };
    reader.readAsText(file);
  };

  const handleCommitImport = () => {
    const validRows = previewRows.filter((r) => r.errors.length === 0);
    if (validRows.length === 0) return;

    if (dataset === "species") {
      const mapped: SpeciesRecord[] = validRows.map((row, idx) => ({
        id: row.raw.id?.trim() || `sp-imported-${Date.now()}-${idx}`,
        scientificName: row.raw.scientificName.trim(),
        taxonomicAuthority:
          row.raw.taxonomicAuthority?.trim() || UNVERIFIED_TEXT,
        commonEnglishName: row.raw.commonEnglishName.trim(),
        appearance: row.raw.appearance?.trim() || UNVERIFIED_TEXT,
        sizeRange: row.raw.sizeRange?.trim() || UNVERIFIED_TEXT,
        habitat: row.raw.habitat?.trim() || UNVERIFIED_TEXT,
        food: row.raw.food?.trim() || UNVERIFIED_TEXT,
        distribution: row.raw.distribution?.trim() || UNVERIFIED_TEXT,
        conservationStatus:
          row.raw.conservationStatus?.trim() || UNVERIFIED_TEXT,
        imageUrl: row.raw.imageUrl?.trim() || "",
        imageLicence: row.raw.imageLicence?.trim() || UNVERIFIED_TEXT,
        creatorAttribution:
          row.raw.creatorAttribution?.trim() || UNVERIFIED_TEXT,
        sourceTitle: row.raw.sourceTitle?.trim() || UNVERIFIED_TEXT,
        sourceUrl: row.raw.sourceUrl?.trim() || "",
        accessDate: row.raw.accessDate?.trim() || UNVERIFIED_TEXT,
        reviewer: row.raw.reviewer?.trim() || UNVERIFIED_TEXT,
        verificationStatus:
          row.raw.verificationStatus?.trim() || "PENDING REVIEW",
      }));
      onImportSpecies(mapped, duplicateStrategy);
      setImportSuccess(
        `Processed ${mapped.length} valid species row(s) (${duplicateStrategy === "skip_duplicates" ? "duplicates skipped — existing records preserved" : "matching records updated explicitly"}).`
      );
    } else if (dataset === "regionalNames") {
      const mapped: RegionalNameRecord[] = validRows
        .filter((r) => !r.isDuplicateId)
        .map((row, idx) => ({
          id: row.raw.id?.trim() || `rn-imported-${Date.now()}-${idx}`,
          speciesId: row.raw.speciesId?.trim() || "",
          scientificName: row.raw.scientificName.trim(),
          regionalName: row.raw.regionalName.trim(),
          language: row.raw.language.trim(),
          state: row.raw.state.trim(),
          district: row.raw.district?.trim() || UNVERIFIED_TEXT,
          sourceTitle: row.raw.sourceTitle?.trim() || UNVERIFIED_TEXT,
          sourceUrl: row.raw.sourceUrl?.trim() || "",
          accessDate: row.raw.accessDate?.trim() || UNVERIFIED_TEXT,
          reviewer: row.raw.reviewer?.trim() || UNVERIFIED_TEXT,
          verificationStatus:
            row.raw.verificationStatus?.trim() || "PENDING REVIEW",
        }));
      onImportRegionalNames(mapped);
      setImportSuccess(`Imported ${mapped.length} regional name record(s).`);
    } else {
      const mapped: HospitalRecord[] = validRows
        .filter((r) => !r.isDuplicateId)
        .map((row, idx) => ({
          id: row.raw.id?.trim() || `hosp-imported-${Date.now()}-${idx}`,
          name: row.raw.name.trim(),
          address: row.raw.address.trim(),
          phone: row.raw.phone.trim(),
          state: row.raw.state.trim(),
          district: row.raw.district?.trim() || "Unspecified district",
          source: row.raw.source?.trim() || UNVERIFIED_TEXT,
          sourceUrl: row.raw.sourceUrl?.trim() || "",
          lastCheckedDate: row.raw.lastCheckedDate?.trim() || UNVERIFIED_TEXT,
          snakebiteCapabilityVerified:
            row.raw.snakebiteCapabilityVerified?.trim().toLowerCase() ===
            "verified"
              ? "Verified"
              : "Not verified",
          notes: row.raw.notes?.trim() || "",
        }));
      onImportHospitals(mapped);
      setImportSuccess(`Imported ${mapped.length} hospital record(s).`);
    }

    setPreviewRows([]);
    setFileName("");
  };

  const handleExport = (format: "json" | "csv") => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (dataset === "species") {
      if (format === "json") {
        triggerFileDownload(
          `snake-intelligence-species-${stamp}.json`,
          JSON.stringify(species, null, 2),
          "application/json"
        );
      } else {
        triggerFileDownload(
          `snake-intelligence-species-${stamp}.csv`,
          serializeToCsv(
            SPECIES_CSV_HEADERS,
            species as unknown as Record<string, unknown>[]
          ),
          "text/csv;charset=utf-8"
        );
      }
    } else if (dataset === "regionalNames") {
      if (format === "json") {
        triggerFileDownload(
          `snake-intelligence-regional-names-${stamp}.json`,
          JSON.stringify(regionalNames, null, 2),
          "application/json"
        );
      } else {
        triggerFileDownload(
          `snake-intelligence-regional-names-${stamp}.csv`,
          serializeToCsv(
            REGIONAL_NAMES_CSV_HEADERS,
            regionalNames as unknown as Record<string, unknown>[]
          ),
          "text/csv;charset=utf-8"
        );
      }
    } else {
      if (format === "json") {
        triggerFileDownload(
          `snake-intelligence-hospitals-${stamp}.json`,
          JSON.stringify(hospitals, null, 2),
          "application/json"
        );
      } else {
        triggerFileDownload(
          `snake-intelligence-hospitals-${stamp}.csv`,
          serializeToCsv(
            HOSPITALS_CSV_HEADERS,
            hospitals as unknown as Record<string, unknown>[]
          ),
          "text/csv;charset=utf-8"
        );
      }
    }
  };

  const handleDownloadTemplate = (format: "csv" | "json") => {
    const headers =
      dataset === "species"
        ? SPECIES_CSV_HEADERS
        : dataset === "regionalNames"
          ? REGIONAL_NAMES_CSV_HEADERS
          : HOSPITALS_CSV_HEADERS;

    if (format === "csv") {
      triggerFileDownload(
        `snake-intelligence-${dataset}-template.csv`,
        `${headers.join(",")}\n`,
        "text/csv;charset=utf-8"
      );
    } else {
      const emptyObj: Record<string, string> = {};
      headers.forEach((h) => {
        emptyObj[h] = "";
      });
      triggerFileDownload(
        `snake-intelligence-${dataset}-template.json`,
        JSON.stringify([emptyObj], null, 2),
        "application/json"
      );
    }
  };

  const errorCount = previewRows.filter((r) => r.errors.length > 0).length;
  const warningCount = previewRows.filter((r) => r.warnings.length > 0).length;
  const duplicateCount = previewRows.filter(
    (r) => r.isDuplicateId || r.isDuplicateName
  ).length;

  return (
    <div className="space-y-7">
      {/* Header & Workspace Section Switcher */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#34d399]">
              Admin Research &amp; Editorial Governance · Zero Silent Overwrites
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#ecfdf5]">
              Research &amp; Data Workspace
            </h1>
            <p className="text-sm text-[#ecfdf5]/72 max-w-3xl leading-relaxed">
              Download validated Field Guide research extracts, preview and import records into strictly separate collections, review and approve species photographs, and export audited datasets.
            </p>
          </div>

          {onAdminLogout && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-xl bg-[#10b981]/12 border border-[#34d399]/30 text-[#34d399]">
                Admin Verified ·{" "}
                {adminAuthMode === "bootstrap" ? "First-Run Session" : "Env Passcode"}
              </span>
              <button
                type="button"
                onClick={onAdminLogout}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#ef4444]/35 bg-[#ef4444]/12 hover:bg-[#ef4444]/22 text-xs font-semibold text-[#fecaca] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out Admin</span>
              </button>
            </div>
          )}
        </div>

        <div
          className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#07120c]/90 border border-[#34d399]/16"
          role="tablist"
          aria-label="Research workspace sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={workspaceTab === "datasets"}
            onClick={() => setWorkspaceTab("datasets")}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-all ${
              workspaceTab === "datasets"
                ? "bg-[#10b981] text-[#040a07] font-bold"
                : "text-[#ecfdf5]/80 hover:bg-[#10261b] hover:text-[#ecfdf5]"
            }`}
          >
            <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Datasets, Imports &amp; Exports</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={workspaceTab === "photos"}
            onClick={() => setWorkspaceTab("photos")}
            data-testid="tab-photo-management"
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-all ${
              workspaceTab === "photos"
                ? "bg-[#10b981] text-[#040a07] font-bold"
                : "text-[#ecfdf5]/80 hover:bg-[#10261b] hover:text-[#ecfdf5]"
            }`}
          >
            <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Photo Management</span>
          </button>
        </div>
      </section>

      {workspaceTab === "photos" ? (
        <PhotoManagementPanel
          starterSpecies={species}
          fieldGuideSpecies={fieldGuideSpecies}
          adminToken={adminToken}
          onLogAudit={onLogPhotoAudit}
        />
      ) : (
        <>

      {/* Separate Collection Counts (Preserving all data-testid attributes) */}
      <section
        aria-label="Separate dataset collection counts"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        <button
          type="button"
          onClick={() => onOpenDirectoryTab("species")}
          className="text-left glass-panel rounded-2xl hover:border-[#34d399]/40 p-4 space-y-1.5 transition-all cursor-pointer"
        >
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#34d399]/80">
            Starter Records
          </p>
          <p
            data-testid="count-starter-records"
            className="font-mono text-3xl font-bold text-[#ecfdf5] tabular-nums"
          >
            {species.length}
          </p>
          <p className="text-[11px] text-[#f59e0b]">
            Demonstration set · Needs review
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenDirectoryTab("field_guide")}
          className="text-left glass-panel rounded-2xl hover:border-[#34d399]/40 p-4 space-y-1.5 transition-all cursor-pointer"
        >
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#34d399]/80">
            Field Guide Research
          </p>
          <p
            data-testid="count-field-guide-records"
            className="font-mono text-3xl font-bold text-[#34d399] tabular-nums"
          >
            {fieldGuideSpecies.length}
          </p>
          <p className="text-[11px] text-[#f59e0b]">
            {fieldGuideSpecies.length > 0
              ? `SOURCE_EXTRACTED · Review PENDING${fieldGuideSubspecies.length > 0 ? ` (+${fieldGuideSubspecies.length} subsp. note)` : ""}`
              : "Not yet imported · Separate collection"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenDirectoryTab("checklist")}
          className="text-left glass-panel rounded-2xl hover:border-[#34d399]/40 p-4 space-y-1.5 transition-all cursor-pointer"
        >
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#34d399]/80">
            Checklist Taxa
          </p>
          <p
            data-testid="count-checklist-taxa"
            className="font-mono text-3xl font-bold text-[#ecfdf5] tabular-nums"
          >
            {checklistTaxa.length}
          </p>
          <p className="text-[11px] text-[#f59e0b]">
            {checklistTaxa.length > 0
              ? "Separate checklist · Not mixed with species"
              : "275 taxa ready in Part 1 JSON"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenDirectoryTab("regional")}
          className="text-left glass-panel rounded-2xl hover:border-[#34d399]/40 p-4 space-y-1.5 transition-all cursor-pointer"
        >
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#34d399]/80">
            Regional Names
          </p>
          <p
            data-testid="count-regional-names"
            className="font-mono text-3xl font-bold text-[#ecfdf5] tabular-nums"
          >
            {regionalNames.length}
          </p>
          <p className="text-[11px] text-[#f59e0b]">
            Language · State · District scoped
          </p>
        </button>
      </section>

      {/* Complete Research Backup (ZIP) — Read-Only Export */}
      <section
        aria-label="Download complete research backup"
        className="glass-panel-elevated rounded-2xl border border-[#34d399]/35 p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#34d399]">
              Read-Only Research Archive · JSON + CSV + Source Extractions + Manifest
            </p>
            <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
              Download Complete Research Backup
            </h2>
            <p className="text-xs text-[#ecfdf5]/78 leading-relaxed">
              Export every stored research collection in a single validated ZIP archive: Field Guide species ({fieldGuideSpecies.length}), separate Checklist taxa ({checklistTaxa.length}), Starter species ({species.length}), Subspecies notes ({fieldGuideSubspecies.length}), Regional names ({regionalNames.length}), Hospitals ({hospitals.length}), Species photo metadata &amp; attribution, Research source references, Continuation photo/page references, Audit history ({auditLog.length}), Antivenom &amp; Rescue collections, original Part 1 &amp; Part 2 source files,{" "}
              <span className="font-mono text-[#a7f3d0]">manifest.json</span>, and{" "}
              <span className="font-mono text-[#a7f3d0]">README.txt</span>. Strictly read-only — never modifies storage and excludes API keys, tokens, and private emergency contacts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadCompleteBackupZip}
              disabled={backupExporting}
              data-testid="btn-download-complete-backup-zip"
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] disabled:opacity-60 text-xs sm:text-sm font-bold text-[#040a07] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors shadow-[0_0_24px_rgba(16,185,129,0.28)]"
            >
              {backupExporting ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Archive className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {backupExporting
                  ? "Validating & Building ZIP..."
                  : "DOWNLOAD COMPLETE BACKUP (ZIP)"}
              </span>
            </button>
          </div>
        </div>

        {backupError && (
          <div
            className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-4 text-xs text-[#fecaca] flex items-start gap-2"
            role="alert"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{backupError}</span>
          </div>
        )}

        {lastBackupReport && (
          <div
            data-testid="backup-validation-summary"
            className="rounded-2xl bg-[#07120c]/90 border border-[#34d399]/28 p-4 space-y-3 text-xs"
            role="status"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#34d399]/16 pb-3">
              <div className="flex items-start gap-2">
                <ShieldCheck
                  className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#ecfdf5]">
                    Backup Downloaded:{" "}
                    <span className="font-mono text-[#34d399]">
                      {lastBackupReport.fileName}
                    </span>
                  </p>
                  <p className="text-[#ecfdf5]/70 font-mono text-[11px]">
                    {(lastBackupReport.zipSizeBytes / 1024).toFixed(1)} KB ·{" "}
                    {lastBackupReport.manifest.totalFilesInArchive} files archived ·{" "}
                    {
                      lastBackupReport.manifest.sourceExtractionFiles.filter(
                        (s) => s.included
                      ).length
                    }
                    /{lastBackupReport.manifest.sourceExtractionFiles.length} original source extraction files bundled
                  </p>
                </div>
              </div>
              <span
                className={`font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg border self-start sm:self-center ${
                  lastBackupReport.manifest.validation.overallPassed
                    ? "bg-[#10b981]/15 border-[#34d399]/35 text-[#34d399]"
                    : "bg-[#f59e0b]/15 border-[#f59e0b]/35 text-[#fbbf24]"
                }`}
              >
                VALIDATION:{" "}
                {lastBackupReport.manifest.validation.overallPassed
                  ? "ALL CHECKS PASSED"
                  : "NEEDS REVIEW"}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {lastBackupReport.manifest.collections.map((col) => (
                <div
                  key={col.key}
                  className="rounded-xl bg-[#0b1a12] border border-[#34d399]/14 px-3 py-2 space-y-0.5"
                >
                  <p className="text-[10px] text-[#ecfdf5]/65 truncate" title={col.label}>
                    {col.label}
                  </p>
                  <p className="font-mono text-sm font-bold text-[#ecfdf5] tabular-nums">
                    {col.recordCount}
                    <span className="text-[10px] font-normal text-[#34d399] ml-1.5">
                      {col.jsonValid && (col.csvValid ?? true) ? "OK" : "CHECK"}
                    </span>
                  </p>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-[#a7f3d0]/85">
              Verified: all JSON parsed cleanly · all CSV row counts matched · {lastBackupReport.manifest.validation.checklistTaxaCount} checklist taxa kept separate · zero records modified during export · credentials &amp; private contacts excluded.
            </p>
          </div>
        )}
      </section>

      {/* Field Guide Part 1 Downloads & Research Import */}
      <section className="glass-panel-elevated rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-mono text-[11px] font-semibold text-[#f59e0b]">
              Snakes of India: The Field Guide (Whitaker &amp; Captain) · Part 1 Research Extract
            </p>
            <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
              Field Guide Part 1 Downloads &amp; Research Import
            </h2>
            <p className="text-xs text-[#ecfdf5]/75 leading-relaxed">
              Download the validated Part 1 research files directly, or inspect a pre-import preview before loading records into separate local collections. Imported records are marked{" "}
              <span className="font-mono font-semibold text-[#34d399]">
                SOURCE_EXTRACTED
              </span>{" "}
              with{" "}
              <span className="font-mono font-semibold text-[#fbbf24]">
                Taxonomy Review: PENDING
              </span>{" "}
              and{" "}
              <span className="font-mono font-semibold text-[#fbbf24]">
                Expert Review: PENDING
              </span>
              . Identification matching is not modified.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <a
              href={FIELD_GUIDE_PART1_JSON_URL}
              download="Field_Guide_Part1.json"
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#34d399]/28 bg-[#07120c] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] inline-flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <FileJson className="w-4 h-4 text-[#34d399] shrink-0" aria-hidden="true" />
              <span>Download Part 1 JSON</span>
            </a>

            <a
              href={FIELD_GUIDE_PART1_CSV_URL}
              download="Field_Guide_Part1.csv"
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#34d399]/28 bg-[#07120c] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] inline-flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <FileSpreadsheet
                className="w-4 h-4 text-[#34d399] shrink-0"
                aria-hidden="true"
              />
              <span>Download Part 1 CSV</span>
            </a>

            <button
              type="button"
              onClick={handleLoadPart1Preview}
              disabled={fgLoading}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] disabled:opacity-60 text-xs font-bold text-[#040a07] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
            >
              {fgLoading ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>Import Part 1 Dataset</span>
            </button>
          </div>
        </div>

        {/* Status of Already-Imported Collections */}
        {(fieldGuideSpecies.length > 0 || checklistTaxa.length > 0) && (
          <div className="rounded-2xl bg-[#07120c]/85 border border-[#34d399]/22 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-[#ecfdf5]">
                Persisted Field Guide Research Collections Active ({fieldGuideSpecies.length} Field Guide species · {checklistTaxa.length} Checklist taxa)
              </p>
              <p className="text-[#ecfdf5]/70">
                Verification:{" "}
                <span className="font-mono font-semibold text-[#34d399]">
                  SOURCE_EXTRACTED
                </span>{" "}
                · Taxonomy Review:{" "}
                <span className="font-mono font-semibold text-[#fbbf24]">
                  PENDING
                </span>{" "}
                · Expert Review:{" "}
                <span className="font-mono font-semibold text-[#fbbf24]">
                  PENDING
                </span>
                {fieldGuideMeta?.bookTitle
                  ? ` · Source: ${fieldGuideMeta.bookTitle}`
                  : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenDirectoryTab("field_guide")}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[#34d399]/25 bg-[#0b1a12] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#34d399]" aria-hidden="true" />
                <span>Browse Field Guide ({fieldGuideSpecies.length})</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenDirectoryTab("checklist")}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[#34d399]/25 bg-[#0b1a12] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ListChecks
                  className="w-3.5 h-3.5 text-[#34d399]"
                  aria-hidden="true"
                />
                <span>Browse Checklist ({checklistTaxa.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearFieldGuideDataset();
                  setFgImportMessage("");
                  setFgPreview(null);
                  setP2ImportMessage("");
                  setP2Preview(null);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[#ef4444]/35 bg-[#ef4444]/12 hover:bg-[#ef4444]/22 text-xs font-semibold text-[#fca5a5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear Imported Field Guide</span>
              </button>
            </div>
          </div>
        )}

        {fgError && (
          <div
            className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-4 text-xs text-[#fecaca] flex items-start gap-2"
            role="alert"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{fgError}</span>
          </div>
        )}

        {fgImportMessage && (
          <div
            className="rounded-xl bg-[#10b981]/14 border border-[#34d399]/35 p-4 text-xs text-[#a7f3d0] flex items-start gap-2"
            role="status"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#34d399]" aria-hidden="true" />
            <span>{fgImportMessage}</span>
          </div>
        )}

        {/* Pre-Import Preview Panel */}
        {fgPreview && (
          <div
            data-testid="part1-import-preview"
            className="rounded-2xl border border-[#34d399]/28 bg-[#07120c]/92 p-5 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-[#34d399]/14 pb-4">
              <div className="space-y-1">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#f59e0b]">
                  Pre-Import Review · Nothing Imported Yet
                </p>
                <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
                  {fgPreview.meta.datasetName}
                </h3>
                <p className="text-xs text-[#ecfdf5]/70">
                  {fgPreview.meta.bookTitle} ({fgPreview.meta.authors.join(" & ")}) ·{" "}
                  {fgPreview.meta.partCovered}
                </p>
              </div>
              <div className="text-xs font-mono bg-[#0b1a12] border border-[#34d399]/20 rounded-xl px-3.5 py-2.5 space-y-0.5 shrink-0">
                <p className="text-[#34d399] font-semibold">
                  Verification: {fgPreview.meta.verificationStatus}
                </p>
                <p className="text-[#fbbf24]">
                  Taxonomy Review: {fgPreview.meta.taxonomyReviewStatus}
                </p>
                <p className="text-[#fbbf24]">
                  Expert Review: {fgPreview.meta.expertReviewStatus}
                </p>
              </div>
            </div>

            {/* Separation & Counts Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-[#0b1a12] border border-[#34d399]/16 p-3.5 space-y-1">
                <p className="font-semibold text-[#34d399]">
                  Collection 2: Field Guide Species
                </p>
                <p className="font-mono text-lg text-[#ecfdf5] tabular-nums">
                  {fgPreview.speciesPreviewRows.length} detailed species
                </p>
                <p className="text-[#ecfdf5]/68">
                  {fgPreview.newFieldGuideCount} new ·{" "}
                  {fgPreview.alreadyInFieldGuideCount} already imported ·{" "}
                  {fgPreview.embeddedSubspecies.length} embedded subspecies note
                </p>
              </div>

              <div className="rounded-xl bg-[#0b1a12] border border-[#34d399]/16 p-3.5 space-y-1">
                <p className="font-semibold text-[#34d399]">
                  Collection 3: Separate Checklist Taxa
                </p>
                <p className="font-mono text-lg text-[#ecfdf5] tabular-nums">
                  {fgPreview.checklistTaxa.length} checklist taxa
                </p>
                <p className="text-[#ecfdf5]/68">
                  Printed pp. {fgPreview.meta.checklistPrintedPageRange} (PDF pp.{" "}
                  {fgPreview.meta.checklistPdfPageRange}) · Kept strictly separate from species records
                </p>
              </div>

              <div className="rounded-xl bg-[#0b1a12] border border-[#f59e0b]/35 p-3.5 space-y-1">
                <p className="font-semibold text-[#fbbf24]">
                  Starter Scientific-Name Overlaps
                </p>
                <p className="font-mono text-lg text-[#fbbf24] tabular-nums">
                  {fgPreview.starterOverlapCount} overlap(s) detected
                </p>
                <p className="text-[#ecfdf5]/68">
                  Compared against all {species.length} starter records · Zero silent overwrites
                </p>
              </div>
            </div>

            {/* Overlap Handling Strategy Control */}
            <div className="rounded-xl bg-[#0b1a12] border border-[#34d399]/18 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs">
              <div className="space-y-1">
                <label
                  htmlFor="fg-overlap-strategy"
                  className="font-semibold text-[#ecfdf5] block"
                >
                  Duplicate &amp; Starter Overlap Handling (10 Starter records are never overwritten):
                </label>
                <p className="text-[#ecfdf5]/70 leading-relaxed">
                  Scientific names in Part 1 were compared at both full taxon and species binomial level against Starter records (catching subspecies such as <em>Python molurus molurus</em> and <em>Python molurus bivittatus</em> overlapping Starter <em>Python molurus</em>).
                </p>
              </div>
              <select
                id="fg-overlap-strategy"
                value={fgOverlapStrategy}
                onChange={(e) =>
                  setFgOverlapStrategy(
                    e.target.value as "keep_separate" | "skip_starter_overlaps"
                  )
                }
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#34d399]/25 bg-[#07120c] text-xs font-medium text-[#ecfdf5] shrink-0"
              >
                <option value="keep_separate">
                  Keep Starter untouched &amp; import separately with overlap flag (
                  {fgPreview.newFieldGuideCount} new)
                </option>
                <option value="skip_starter_overlaps">
                  Keep Starter untouched &amp; skip overlapping scientific names (
                  {
                    fgPreview.speciesPreviewRows.filter(
                      (r) =>
                        !r.alreadyImportedInFieldGuide &&
                        !r.record.starterOverlap.hasStarterOverlap
                    ).length
                  }{" "}
                  new)
                </option>
              </select>
            </div>

            {fgPreview.alreadyInFieldGuideCount > 0 && (
              <label className="rounded-xl bg-[#0b1a12] border border-[#f59e0b]/35 p-3.5 flex items-start gap-2.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={fgUpdateExisting}
                  onChange={(e) => setFgUpdateExisting(e.target.checked)}
                  className="mt-0.5 accent-[#10b981]"
                />
                <span className="text-[#ecfdf5]/85 leading-relaxed">
                  <span className="font-semibold text-[#fbbf24]">
                    Explicitly refresh {fgPreview.alreadyInFieldGuideCount} already-imported Field Guide record(s)
                  </span>{" "}
                  with the audited Part 1 JSON (Starter records are never modified; leave unchecked to skip existing Field Guide entries).
                </span>
              </label>
            )}

            {/* Species Preview Table */}
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold text-[#34d399]">
                Detailed Species Records Preview ({fgPreview.speciesPreviewRows.length} accounts · Printed pp. 46–82 / PDF pp. 64–100)
              </p>
              <div className="overflow-x-auto rounded-xl border border-[#34d399]/18 bg-[#040a07] max-h-[340px] overflow-y-auto forest-scroll">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[#0b1a12] border-b border-[#34d399]/18 font-mono text-[10px] uppercase text-[#34d399]/85">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Record ID</th>
                      <th className="py-2.5 px-3 font-semibold">
                        Common &amp; Scientific Name
                      </th>
                      <th className="py-2.5 px-3 font-semibold">
                        Pages (Book / PDF)
                      </th>
                      <th className="py-2.5 px-3 font-semibold">
                        Verification &amp; Review
                      </th>
                      <th className="py-2.5 px-3 font-semibold">
                        Overlap / Duplicate Check
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#34d399]/10">
                    {fgPreview.speciesPreviewRows.map(
                      ({ record, alreadyImportedInFieldGuide }) => (
                        <tr
                          key={record.recordId}
                          className="hover:bg-[#10261b]/50"
                        >
                          <td className="py-2.5 px-3 font-mono text-[11px] text-[#ecfdf5]/70 whitespace-nowrap">
                            {record.recordId}
                            <span className="block text-[10px] text-[#34d399]/70">
                              Checklist #{record.checklistNumber}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-[#ecfdf5] block">
                              {record.commonName}
                            </span>
                            <span className="font-mono italic text-[#34d399]/85">
                              {record.scientificName}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-[#ecfdf5]/85 whitespace-nowrap">
                            Book p. {record.accountPrintedPage} / PDF p.{" "}
                            {record.accountPdfPage}
                            {record.platePrintedPages.length > 0 ? (
                              <span className="block text-[10px] text-[#ecfdf5]/60">
                                Plates: p. {record.platePrintedPages.join(", ")} (PDF{" "}
                                {record.platePdfPages.join(", ")})
                              </span>
                            ) : (
                              <span className="block text-[10px] text-[#f59e0b]">
                                Plate in Part 2 (p. 83)
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[10px] whitespace-nowrap">
                            <span className="font-semibold text-[#34d399] block">
                              {record.verificationStatus}
                            </span>
                            <span className="text-[#fbbf24]">
                              Taxonomy: {record.taxonomyReviewStatus} · Expert:{" "}
                              {record.expertReviewStatus}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-[11px]">
                            {alreadyImportedInFieldGuide ? (
                              <span className="font-semibold text-[#fbbf24]">
                                {fgUpdateExisting
                                  ? "Already in Field Guide collection (will refresh with audited fields)"
                                  : "Already in Field Guide collection (will skip — no duplicate)"}
                              </span>
                            ) : record.starterOverlap.hasStarterOverlap ? (
                              <span className="font-semibold text-[#fca5a5]">
                                Starter overlap:{" "}
                                {record.starterOverlap.matchedStarterScientificName}{" "}
                                ({record.starterOverlap.matchedStarterCommonName}) —{" "}
                                {fgOverlapStrategy === "skip_starter_overlaps"
                                  ? "will skip"
                                  : "will store separately & flag"}
                              </span>
                            ) : (
                              <span className="text-[#34d399] font-medium">
                                No overlap — ready for Field Guide collection
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Separate Checklist Taxa Preview Snippet */}
            <div className="rounded-xl bg-[#0b1a12] border border-[#34d399]/16 p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#ecfdf5]">
                  Separate Checklist Section Preview ({fgPreview.checklistTaxa.length} taxa · Printed pp. {fgPreview.meta.checklistPrintedPageRange} / PDF pp. {fgPreview.meta.checklistPdfPageRange})
                </p>
                <span className="font-mono text-[10px] text-[#fbbf24] font-medium">
                  Imported strictly into Checklist Taxa collection (never mixed with detailed species)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
                {fgPreview.checklistTaxa.slice(0, 6).map((t) => (
                  <div
                    key={t.checklistNumber}
                    className="rounded-xl bg-[#07120c] border border-[#34d399]/14 px-3 py-2 text-[11px]"
                  >
                    <span className="font-mono text-[#34d399] mr-1.5">
                      #{t.checklistNumber}
                    </span>
                    <span className="font-semibold text-[#ecfdf5]">
                      {t.commonName}
                    </span>
                    <span className="block font-mono italic text-[#a7f3d0]/75 truncate">
                      {t.scientificName}
                    </span>
                    <span className="block font-mono text-[10px] text-[#ecfdf5]/55">
                      {t.family} · Book p. {t.printedPage} / PDF p. {t.pdfPage}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#ecfdf5]/60">
                Showing first 6 of {fgPreview.checklistTaxa.length} checklist entries (#1 through #{fgPreview.checklistTaxa.length}).
              </p>
            </div>

            {/* Confirm / Cancel Preview Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleConfirmPart1Import}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-xs font-bold text-[#040a07] cursor-pointer whitespace-nowrap"
              >
                Confirm Import into Separate Collections
              </button>
              <button
                type="button"
                onClick={() => setFgPreview(null)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#34d399]/25 bg-[#0b1a12] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] cursor-pointer"
              >
                Cancel Preview
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Field Guide Part 2 (Segments 1–5) Downloads & Research Import */}
      <section className="glass-panel-elevated rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-mono text-[11px] font-semibold text-[#f59e0b]">
              Snakes of India: The Field Guide (Whitaker &amp; Captain) · Part 2 Segments 1–5 (PDF pp. 101–200 / Book pp. 83–182)
            </p>
            <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
              Field Guide Part 2 Downloads &amp; Research Import
            </h2>
            <p className="text-xs text-[#ecfdf5]/75 leading-relaxed">
              Download the five validated Part 2 segment files (37 detailed species accounts + 4 separate embedded subspecies notes) or preview and merge them into the existing Field Guide research collection. Duplicate identities are prevented, continuation text &amp; photo plates are linked to their parent accounts, all 10 starter records stay untouched, and all 275 checklist taxa remain strictly separate.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleLoadPart2Preview}
              disabled={p2Loading}
              data-testid="btn-preview-part2"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] disabled:opacity-60 text-xs font-bold text-[#040a07] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
            >
              {p2Loading ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>Preview &amp; Import Part 2 (5 Segments)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {FIELD_GUIDE_PART2_SEGMENTS.map((seg) => (
            <div
              key={seg.segmentId}
              className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/18 p-3.5 space-y-2.5"
            >
              <div className="space-y-0.5">
                <p className="font-mono text-[10px] text-[#34d399] font-semibold">
                  PDF pp. {seg.pdfPageRange}
                </p>
                <p className="text-xs font-semibold text-[#ecfdf5]">
                  Book pp. {seg.printedPageRange}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={seg.jsonUrl}
                  download={seg.jsonFileName}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#34d399]/24 bg-[#0b1a12] hover:bg-[#10261b] text-[11px] font-semibold text-[#ecfdf5] inline-flex items-center gap-1.5"
                >
                  <FileJson className="w-3.5 h-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>JSON</span>
                </a>
                <a
                  href={seg.csvUrl}
                  download={seg.csvFileName}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#34d399]/24 bg-[#0b1a12] hover:bg-[#10261b] text-[11px] font-semibold text-[#ecfdf5] inline-flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>CSV</span>
                </a>
              </div>
            </div>
          ))}
        </div>

        {p2Error && (
          <div
            className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-4 text-xs text-[#fecaca] flex items-start gap-2"
            role="alert"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{p2Error}</span>
          </div>
        )}

        {p2ImportMessage && (
          <div
            className="rounded-xl bg-[#10b981]/14 border border-[#34d399]/35 p-4 text-xs text-[#a7f3d0] flex items-start gap-2"
            role="status"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#34d399]" aria-hidden="true" />
            <span>{p2ImportMessage}</span>
          </div>
        )}

        {p2Preview && (
          <div
            data-testid="part2-import-preview"
            className="rounded-2xl border border-[#34d399]/28 bg-[#07120c]/92 p-5 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl bg-[#0b1a12] border border-[#34d399]/16 p-3.5 space-y-1">
                <p className="font-semibold text-[#34d399]">Validated Part 2</p>
                <p className="font-mono text-lg text-[#ecfdf5] tabular-nums">
                  {p2Preview.speciesPreviewRows.length} species
                </p>
                <p className="text-[#ecfdf5]/68">
                  {p2Preview.newFieldGuideCount} new · {p2Preview.alreadyInFieldGuideCount} already in Field Guide
                </p>
              </div>
              <div className="rounded-xl bg-[#0b1a12] border border-[#34d399]/16 p-3.5 space-y-1">
                <p className="font-semibold text-[#34d399]">Embedded Subspecies</p>
                <p className="font-mono text-lg text-[#ecfdf5] tabular-nums">
                  {p2Preview.embeddedSubspecies.length} note(s)
                </p>
                <p className="text-[#ecfdf5]/68">Stored separately from species accounts</p>
              </div>
              <div className="rounded-xl bg-[#0b1a12] border border-[#34d399]/16 p-3.5 space-y-1">
                <p className="font-semibold text-[#34d399]">Continuation Plates</p>
                <p className="font-mono text-lg text-[#ecfdf5] tabular-nums">
                  {p2Preview.continuationPlates.length} page ref(s)
                </p>
                <p className="text-[#ecfdf5]/68">Merged onto parent species without duplicating</p>
              </div>
              <div className="rounded-xl bg-[#0b1a12] border border-[#f59e0b]/35 p-3.5 space-y-1">
                <p className="font-semibold text-[#fbbf24]">Overlaps / Rejected</p>
                <p className="font-mono text-lg text-[#fbbf24] tabular-nums">
                  {p2Preview.starterOverlapCount} starter · {p2Preview.rejectedRecords.length} rejected
                </p>
                <p className="text-[#ecfdf5]/68">Starter records never overwritten</p>
              </div>
            </div>

            <div className="rounded-xl bg-[#0b1a12] border border-[#34d399]/18 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs">
              <label htmlFor="p2-overlap-strategy" className="font-semibold text-[#ecfdf5]">
                Starter Scientific-Name Overlap Handling (e.g. <em>Ptyas mucosa</em>):
              </label>
              <select
                id="p2-overlap-strategy"
                value={p2OverlapStrategy}
                onChange={(e) =>
                  setP2OverlapStrategy(
                    e.target.value as "keep_separate" | "skip_starter_overlaps"
                  )
                }
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#34d399]/25 bg-[#07120c] text-xs font-medium text-[#ecfdf5]"
              >
                <option value="keep_separate">
                  Keep Starter untouched &amp; store separately with overlap flag
                </option>
                <option value="skip_starter_overlaps">
                  Keep Starter untouched &amp; skip starter-overlapping records
                </option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleConfirmPart2Import}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-xs font-bold text-[#040a07] cursor-pointer whitespace-nowrap"
              >
                Confirm Part 2 Import &amp; Merge
              </button>
              <button
                type="button"
                onClick={() => setP2Preview(null)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#34d399]/25 bg-[#0b1a12] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] cursor-pointer"
              >
                Cancel Preview
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Separate Batch: Field Guide Part 2 (PDF pp. 201–240 / Book pp. 183–222) — Downloads, Preview & Explicit Commit */}
      <section
        aria-label="Field Guide Part 2 batch pages 201 to 240"
        data-testid="pending-batch-201-240-section"
        className={`glass-panel-elevated rounded-2xl border p-6 space-y-5 ${
          batch201FullyImported
            ? "border-[#34d399]/40"
            : "border-[#f59e0b]/35"
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-[11px] font-semibold text-[#fbbf24]">
                Separate Batch · PDF pp. 201–240 / Book pp. 183–222 (40 pages)
              </p>
              {batch201FullyImported ? (
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#10b981]/18 border border-[#34d399]/45 text-[#34d399]">
                  IMPORTED &amp; MERGED
                </span>
              ) : (
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#f59e0b]/15 border border-[#f59e0b]/40 text-[#fbbf24]">
                  IMPORT PREVIEW PENDING
                </span>
              )}
            </div>
            <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
              Field Guide Part 2 — Batch 201–240 Downloads
            </h2>
            <p className="text-xs text-[#ecfdf5]/78 leading-relaxed">
              Validated standalone extraction from{" "}
              <span className="font-mono text-[#a7f3d0]">
                Field_Guide_Part2_201-240.json
              </span>{" "}
              covering{" "}
              <span className="font-semibold text-[#ecfdf5]">
                17 new species accounts
              </span>{" "}
              (<span className="font-mono">FG-P2-SP-038</span>–
              <span className="font-mono">FG-P2-SP-054</span>) and{" "}
              <span className="font-semibold text-[#ecfdf5]">
                1 incoming continuation photo plate
              </span>{" "}
              (<span className="font-mono">FG-P2-SP-037</span>, Book p. 183 / PDF p. 201). Printed pp. 208–209 are absent from the source PDF scan and duplicate scan pp. 210–211 (PDF pp. 228–229) are deduplicated. PDF pages 241–280 are not included in this batch. Never auto-imported — commits only when you click confirm.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <a
              href={FIELD_GUIDE_PENDING_BATCH_201_240.jsonUrl}
              download={FIELD_GUIDE_PENDING_BATCH_201_240.jsonFileName}
              data-testid="download-batch-201-240-json"
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#34d399]/30 bg-[#07120c] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] inline-flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <FileJson className="w-4 h-4 text-[#34d399] shrink-0" aria-hidden="true" />
              <span>Download 201–240 JSON</span>
            </a>
            <a
              href={FIELD_GUIDE_PENDING_BATCH_201_240.csvUrl}
              download={FIELD_GUIDE_PENDING_BATCH_201_240.csvFileName}
              data-testid="download-batch-201-240-csv"
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#34d399]/30 bg-[#07120c] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] inline-flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#34d399] shrink-0" aria-hidden="true" />
              <span>Download 201–240 CSV</span>
            </a>
            <button
              type="button"
              onClick={handleLoadBatch201Preview}
              disabled={batch201Loading || batch201Committing}
              data-testid="btn-inspect-batch-201-240-preview"
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#f59e0b]/40 bg-[#f59e0b]/12 hover:bg-[#f59e0b]/22 disabled:opacity-60 text-xs font-bold text-[#fbbf24] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
            >
              {batch201Loading ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>Inspect Preview</span>
            </button>
            <button
              type="button"
              onClick={handleConfirmBatch201Import}
              disabled={batch201Committing || batch201Loading}
              data-testid="btn-confirm-batch-201-240-import"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] disabled:opacity-60 text-xs font-bold text-[#040a07] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors shadow-[0_0_20px_rgba(16,185,129,0.25)]"
            >
              {batch201Committing ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>CONFIRM BATCH 201–240 IMPORT &amp; MERGE</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/18 p-3.5 space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#34d399]/80">
              Page Coverage
            </p>
            <p className="font-mono text-sm font-bold text-[#ecfdf5]">
              PDF 201–240 (40 pp.)
            </p>
            <p className="text-[11px] text-[#ecfdf5]/65">
              Book pp. 183–222 · pp. 208–209 missing in scan
            </p>
          </div>
          <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/18 p-3.5 space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#34d399]/80">
              Batch Species
            </p>
            <p className="font-mono text-sm font-bold text-[#ecfdf5]">
              17 species ({batch201ExistingCount}/17 in DB)
            </p>
            <p className="text-[11px] text-[#ecfdf5]/65">
              FG-P2-SP-038 to FG-P2-SP-054 · Duplicate-safe
            </p>
          </div>
          <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/18 p-3.5 space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#34d399]/80">
              Continuation Plate
            </p>
            <p className="font-mono text-sm font-bold text-[#ecfdf5]">
              {batch201ContinuationMerged ? "1/1 merged" : "1 pending"}
            </p>
            <p className="text-[11px] text-[#ecfdf5]/65">
              FG-P2-SP-037 (Book p. 183 / PDF p. 201)
            </p>
          </div>
          <div
            className={`rounded-xl bg-[#07120c]/85 border p-3.5 space-y-1 ${
              batch201FullyImported ? "border-[#34d399]/35" : "border-[#f59e0b]/30"
            }`}
          >
            <p
              className={`font-mono text-[10px] uppercase tracking-wider ${
                batch201FullyImported ? "text-[#34d399]" : "text-[#fbbf24]"
              }`}
            >
              Import Status
            </p>
            <p
              className={`font-mono text-sm font-bold ${
                batch201FullyImported ? "text-[#34d399]" : "text-[#fbbf24]"
              }`}
            >
              {batch201FullyImported ? "IMPORTED" : "PENDING APPROVAL"}
            </p>
            <p className="text-[11px] text-[#ecfdf5]/65">
              Active Field Guide accounts: {fieldGuideSpecies.length}
            </p>
          </div>
        </div>

        {batch201Error && (
          <div
            className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-4 text-xs text-[#fecaca] flex items-start gap-2"
            role="alert"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{batch201Error}</span>
          </div>
        )}

        {batch201ImportReport && (
          <div
            data-testid="batch-201-240-import-report"
            className="rounded-2xl bg-[#10b981]/12 border border-[#34d399]/40 p-5 space-y-3.5 text-xs"
            role="status"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#34d399]/20 pb-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="w-5 h-5 text-[#34d399] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="font-mono text-xs font-bold text-[#34d399] uppercase tracking-wider">
                    Batch 201–240 Import &amp; Merge Confirmed
                  </p>
                  <p className="text-[#ecfdf5]">
                    Processed validated{" "}
                    <span className="font-mono text-[#a7f3d0]">
                      Field_Guide_Part2_201-240.json
                    </span>{" "}
                    (PDF pp. 201–240 / Book pp. 183–222). Saved locally across reloads and logged in Audit History.
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#07120c] border border-[#34d399]/35 text-[#34d399] self-start sm:self-center whitespace-nowrap">
                TOTAL FIELD GUIDE: {batch201ImportReport.totalFieldGuideSpecies}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/20 p-3 space-y-0.5">
                <p className="text-[11px] text-[#ecfdf5]/65">New Species Imported</p>
                <p className="font-mono text-base font-bold text-[#34d399] tabular-nums">
                  {batch201ImportReport.addedSpecies}
                </p>
              </div>
              <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/20 p-3 space-y-0.5">
                <p className="text-[11px] text-[#ecfdf5]/65">Continuation Linked</p>
                <p className="font-mono text-base font-bold text-[#34d399] tabular-nums">
                  {batch201ImportReport.continuationPlatesLinked} (FG-P2-SP-037)
                </p>
              </div>
              <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/20 p-3 space-y-0.5">
                <p className="text-[11px] text-[#ecfdf5]/65">Duplicates Prevented</p>
                <p className="font-mono text-base font-bold text-[#ecfdf5] tabular-nums">
                  {batch201ImportReport.duplicatesPrevented}
                </p>
              </div>
              <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/20 p-3 space-y-0.5">
                <p className="text-[11px] text-[#ecfdf5]/65">Starter Overlaps Flagged</p>
                <p className="font-mono text-base font-bold text-[#fbbf24] tabular-nums">
                  {batch201ImportReport.flaggedStarterOverlaps} exact (+1 synonym)
                </p>
              </div>
            </div>

            <p className="text-[11px] text-[#a7f3d0]/90">
              Preserved: all prior Part 1 &amp; Part 2 (pp. 101–200) accounts, {checklistTaxa.length} separate Checklist taxa, {fieldGuideSubspecies.length} Subspecies notes, {species.length} untouched Starter species, {regionalNames.length} Regional names, and all source/page references. Verification statuses preserved as{" "}
              <span className="font-mono font-semibold text-[#34d399]">SOURCE_EXTRACTED</span>{" "}
              (Taxonomy &amp; Expert Review{" "}
              <span className="font-mono font-semibold text-[#fbbf24]">PENDING</span>).
            </p>
          </div>
        )}

        {batch201Preview && (
          <div
            data-testid="batch-201-240-readonly-preview"
            className="rounded-2xl border border-[#f59e0b]/35 bg-[#07120c]/92 p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#34d399]/16 pb-3">
              <div className="space-y-0.5">
                <p className="font-mono text-xs font-bold text-[#fbbf24]">
                  IMPORT PREVIEW · Field_Guide_Part2_201-240.json
                </p>
                <p className="text-xs text-[#ecfdf5]/75">
                  Validated against {fieldGuideSpecies.length} existing Field Guide accounts and {species.length} starter records. Starter records remain untouched and duplicate identities are prevented.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBatch201Preview(null)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#34d399]/25 bg-[#0b1a12] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] cursor-pointer self-start sm:self-center"
              >
                Close Preview
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl bg-[#0b1a12] border border-[#34d399]/16 p-3 space-y-0.5">
                <p className="text-[#34d399] font-semibold">New Species</p>
                <p className="font-mono text-base font-bold text-[#ecfdf5] tabular-nums">
                  {batch201Preview.newFieldGuideCount} / {batch201Preview.speciesPreviewRows.length}
                </p>
                <p className="text-[11px] text-[#ecfdf5]/65">
                  {batch201Preview.alreadyInFieldGuideCount} already in DB
                </p>
              </div>
              <div className="rounded-xl bg-[#0b1a12] border border-[#34d399]/16 p-3 space-y-0.5">
                <p className="text-[#34d399] font-semibold">Continuation Plates</p>
                <p className="font-mono text-base font-bold text-[#ecfdf5] tabular-nums">
                  {batch201Preview.continuationPlates.length}
                </p>
                <p className="text-[11px] text-[#ecfdf5]/65">
                  Links to FG-P2-SP-037
                </p>
              </div>
              <div className="rounded-xl bg-[#0b1a12] border border-[#34d399]/16 p-3 space-y-0.5">
                <p className="text-[#34d399] font-semibold">Subspecies Notes</p>
                <p className="font-mono text-base font-bold text-[#ecfdf5] tabular-nums">
                  {batch201Preview.embeddedSubspecies.length}
                </p>
                <p className="text-[11px] text-[#ecfdf5]/65">
                  Checklist kept separate (275)
                </p>
              </div>
              <div className="rounded-xl bg-[#0b1a12] border border-[#f59e0b]/30 p-3 space-y-0.5">
                <p className="text-[#fbbf24] font-semibold">Overlaps / Rejected</p>
                <p className="font-mono text-base font-bold text-[#fbbf24] tabular-nums">
                  {batch201Preview.starterOverlapCount} exact · {batch201Preview.rejectedRecords.length} rejected
                </p>
                <p className="text-[11px] text-[#ecfdf5]/65">
                  +1 synonym (Xenochrophis/Fowlea piscator)
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#34d399]/16">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0b1a12] font-mono text-[10px] uppercase tracking-wider text-[#34d399]">
                  <tr>
                    <th className="px-3 py-2">Record ID</th>
                    <th className="px-3 py-2">Common Name</th>
                    <th className="px-3 py-2">Scientific Name</th>
                    <th className="px-3 py-2">Book / PDF</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#34d399]/10">
                  {batch201Preview.speciesPreviewRows.map((row) => (
                    <tr key={row.record.recordId} className="hover:bg-[#10261b]/50">
                      <td className="px-3 py-2 font-mono text-[#a7f3d0] whitespace-nowrap">
                        {row.record.recordId}
                      </td>
                      <td className="px-3 py-2 text-[#ecfdf5] font-medium">
                        {row.record.commonName}
                      </td>
                      <td className="px-3 py-2 italic text-[#ecfdf5]/85">
                        {row.record.scientificName}
                      </td>
                      <td className="px-3 py-2 font-mono text-[#ecfdf5]/75 whitespace-nowrap">
                        p. {row.record.accountPrintedPage} / PDF {row.record.accountPdfPage}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] whitespace-nowrap">
                        {row.alreadyImportedInFieldGuide ? (
                          <span className="text-[#a7f3d0]">ALREADY IN DB · Skipped</span>
                        ) : row.record.starterOverlap.hasStarterOverlap ? (
                          <span className="text-[#fbbf24]">NEW · Starter overlap</span>
                        ) : row.record.recordId === "FG-P2-SP-054" ? (
                          <span className="text-[#fbbf24]">NEW · Synonym overlap</span>
                        ) : (
                          <span className="text-[#34d399]">NEW · Ready</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleConfirmBatch201Import}
                disabled={batch201Committing}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] disabled:opacity-60 text-xs font-bold text-[#040a07] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
              >
                {batch201Committing ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>CONFIRM BATCH 201–240 IMPORT &amp; MERGE</span>
              </button>
              <button
                type="button"
                onClick={() => setBatch201Preview(null)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#34d399]/25 bg-[#0b1a12] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] cursor-pointer"
              >
                Cancel Preview
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Generic Local Dataset Selector */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#ecfdf5]">
          Custom CSV / JSON Upload &amp; Export Tools
        </h2>
        <div
          className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#07120c]/90 border border-[#34d399]/16"
          role="tablist"
          aria-label="Dataset type"
        >
          {[
            { id: "species", label: `Starter Species (${species.length})` },
            {
              id: "regionalNames",
              label: `Regional Names (${regionalNames.length})`,
            },
            { id: "hospitals", label: `Hospitals (${hospitals.length})` },
          ].map((tab) => {
            const active = dataset === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setDataset(tab.id as DatasetKind);
                  setPreviewRows([]);
                  setFileName("");
                  setParseError("");
                  setImportSuccess("");
                }}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap transition-all ${
                  active
                    ? "bg-[#10b981] text-[#040a07] font-bold"
                    : "text-[#ecfdf5]/80 hover:bg-[#10261b] hover:text-[#ecfdf5]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Export & Empty Templates Bar */}
      <section className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#ecfdf5]">
              Templates &amp; Current Data Export
            </h2>
            <p className="text-xs text-[#ecfdf5]/68 mt-0.5">
              Preserve source URLs, titles, access dates, image licences, attribution, reviewer, and verification status.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleDownloadTemplate("csv")}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#34d399]/25 bg-[#07120c] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet
                className="w-3.5 h-3.5 text-[#34d399]"
                aria-hidden="true"
              />
              <span>Empty CSV Template</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadTemplate("json")}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#34d399]/25 bg-[#07120c] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download
                className="w-3.5 h-3.5 text-[#34d399]"
                aria-hidden="true"
              />
              <span>Empty JSON Template</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport("csv")}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-xs font-bold text-[#040a07] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport("json")}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-xs font-bold text-[#040a07] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>
      </section>

      {/* Local Import Dropzone & Validation Preview */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-[#ecfdf5]">
            Import Local JSON or CSV File
          </h2>
          <p className="text-xs text-[#ecfdf5]/68 mt-1">
            Files are parsed locally in your browser so you can inspect every row and validation warning before committing changes.
          </p>
        </div>

        <label className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#34d399]/35 bg-[#07120c]/80 hover:bg-[#10261b]/70 hover:border-[#34d399]/60 px-6 py-8 text-center cursor-pointer transition-all">
          <Upload className="w-6 h-6 text-[#34d399]" aria-hidden="true" />
          <span className="font-display text-sm font-bold text-[#ecfdf5]">
            {fileName
              ? `Selected: ${fileName}`
              : `Choose a .csv or .json file for ${dataset}`}
          </span>
          <span className="font-mono text-[11px] text-[#ecfdf5]/60">
            Excel users: export your sheet as CSV (UTF-8) first
          </span>
          <input
            type="file"
            accept=".csv,.json,text/csv,application/json"
            onChange={handleFileUpload}
            className="sr-only"
          />
        </label>

        {parseError && (
          <div
            className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-4 text-xs text-[#fecaca]"
            role="alert"
          >
            {parseError}
          </div>
        )}

        {importSuccess && (
          <div
            className="rounded-xl bg-[#10b981]/14 border border-[#34d399]/35 p-4 text-xs text-[#a7f3d0] flex items-center gap-2"
            role="status"
          >
            <CheckCircle2
              className="w-4 h-4 shrink-0 text-[#34d399]"
              aria-hidden="true"
            />
            <span>{importSuccess}</span>
          </div>
        )}

        {previewRows.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#07120c] border border-[#34d399]/18 p-4 text-xs">
              <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                <span className="text-[#ecfdf5]">
                  Rows parsed: {previewRows.length}
                </span>
                <span className="text-[#fca5a5] font-semibold">
                  Errors: {errorCount}
                </span>
                <span className="text-[#fbbf24] font-semibold">
                  Warnings: {warningCount}
                </span>
                <span className="text-[#34d399] font-semibold">
                  Duplicates: {duplicateCount}
                </span>
              </div>

              {dataset === "species" && duplicateCount > 0 && (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="dup-strategy"
                    className="font-semibold text-[#ecfdf5]"
                  >
                    Duplicate handling:
                  </label>
                  <select
                    id="dup-strategy"
                    value={duplicateStrategy}
                    onChange={(e) =>
                      setDuplicateStrategy(
                        e.target.value as "skip_duplicates" | "explicit_update"
                      )
                    }
                    className="min-h-[36px] px-2.5 py-1 rounded-xl border border-[#34d399]/25 bg-[#0b1a12] text-xs text-[#ecfdf5]"
                  >
                    <option value="skip_duplicates">
                      Skip duplicates (preserve existing records)
                    </option>
                    <option value="explicit_update">
                      Explicitly merge matching scientificName / ID
                    </option>
                  </select>
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#34d399]/18 bg-[#040a07]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0b1a12] border-b border-[#34d399]/16 font-mono text-[10px] uppercase text-[#34d399]/85">
                    <th className="py-2.5 px-3 font-semibold">Row</th>
                    <th className="py-2.5 px-3 font-semibold">
                      Primary Identifier
                    </th>
                    <th className="py-2.5 px-3 font-semibold">
                      Source / Status
                    </th>
                    <th className="py-2.5 px-3 font-semibold">
                      Validation Findings
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#34d399]/10">
                  {previewRows.map((row) => (
                    <tr key={row.rowIndex} className="hover:bg-[#10261b]/50">
                      <td className="py-2.5 px-3 font-mono tabular-nums text-[#34d399]">
                        {row.rowIndex}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#ecfdf5]">
                        {row.raw.scientificName ||
                          row.raw.regionalName ||
                          row.raw.name ||
                          "—"}
                        {row.raw.commonEnglishName
                          ? ` (${row.raw.commonEnglishName})`
                          : ""}
                      </td>
                      <td className="py-2.5 px-3 text-[#ecfdf5]/72">
                        {row.raw.verificationStatus ||
                          row.raw.source ||
                          "Unspecified"}
                      </td>
                      <td className="py-2.5 px-3 space-y-1">
                        {row.errors.map((err) => (
                          <p key={err} className="text-[#fca5a5] font-semibold">
                            Error: {err}
                          </p>
                        ))}
                        {row.warnings.map((warn) => (
                          <p key={warn} className="text-[#fbbf24]">
                            Flag: {warn}
                          </p>
                        ))}
                        {row.errors.length === 0 &&
                          row.warnings.length === 0 && (
                            <p className="text-[#34d399] font-medium">
                              Ready to import
                            </p>
                          )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCommitImport}
                disabled={previewRows.length === errorCount}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] disabled:opacity-50 text-[#040a07] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                Import {previewRows.length - errorCount} Valid Row(s)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewRows([]);
                  setFileName("");
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#34d399]/25 bg-[#0b1a12] text-xs font-semibold text-[#ecfdf5] hover:bg-[#10261b] cursor-pointer"
              >
                Discard Preview
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Audit / Change Log */}
      <section className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#ecfdf5]">
              Local Audit &amp; Change Log
            </h2>
            <p className="text-xs text-[#ecfdf5]/68 mt-0.5">
              Records imports, manual record additions, and mode switches during your session.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#34d399]">
            {auditLog.length} entries
          </span>
        </div>

        {auditLog.length === 0 ? (
          <p className="text-sm text-[#ecfdf5]/55 italic">
            No changes recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-[#34d399]/12 border border-[#34d399]/16 rounded-2xl overflow-hidden bg-[#07120c]/85">
            {auditLog.map((entry) => (
              <div
                key={entry.id}
                className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#ecfdf5]">
                    {entry.action}
                  </span>{" "}
                  <span className="font-mono text-[#34d399]">
                    · {entry.dataset}
                  </span>
                  <p className="text-[#ecfdf5]/70 mt-0.5 leading-relaxed">
                    {entry.summary}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-[#ecfdf5]/55 shrink-0">
                  {entry.timestamp}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
