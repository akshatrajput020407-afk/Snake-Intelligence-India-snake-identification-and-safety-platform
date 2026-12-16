import React, { useEffect, useMemo, useState } from "react";
import {
  AntivenomRecord,
  AppRoute,
  AuditLogEntry,
  ChecklistTaxonRecord,
  EmergencyContact,
  FieldGuideDatasetMeta,
  FieldGuideEmbeddedSubspecies,
  FieldGuideSpeciesRecord,
  HospitalRecord,
  RegionalNameRecord,
  RescueContactRecord,
  SpeciesRecord,
} from "./types";
import {
  DEMO_ANTIVENOM,
  DEMO_HOSPITALS,
  DEMO_REGIONAL_NAMES,
  DEMO_SPECIES_OVERLAY,
  STARTER_ANTIVENOM,
  STARTER_HOSPITALS,
  STARTER_REGIONAL_NAMES,
  STARTER_RESCUE_CONTACTS,
  STARTER_SPECIES,
} from "./data/starterData";
import { NavigationShell } from "./components/NavigationShell";
import { DemoModeBanner } from "./components/BrandVisuals";
import { SnakeLoadingTracker } from "./components/SnakeLoadingTracker";
import { CursorSnakeCanvas } from "./components/CursorSnakeCanvas";
import { HomeView } from "./components/HomeView";
import { IdentifyView } from "./components/IdentifyView";
import { SpeciesDirectoryView } from "./components/SpeciesDirectoryView";
import { HospitalsView } from "./components/HospitalsView";
import { HealthConservationView } from "./components/HealthConservationView";
import { SafetyFaqsView } from "./components/SafetyFaqsView";
import { SosView } from "./components/SosView";
import { AdminWorkspaceGate } from "./components/AdminWorkspaceGate";
import { DataWorkspaceView } from "./components/DataWorkspaceView";
import { ReadmeView, SourcesView } from "./components/SourcesAndReadmeView";
import {
  FIELD_GUIDE_PART1_JSON_URL,
  FIELD_GUIDE_PART2_SEGMENTS,
  FIELD_GUIDE_PENDING_BATCH_201_240,
  FieldGuideContinuationPlateRef,
  FieldGuideContinuationTextUpdate,
  buildFieldGuideImportPreview,
  buildFieldGuidePart2ImportPreview,
  mergeFieldGuideCollection,
} from "./utils/fieldGuideImport";
import {
  type ServerPhotoOverride,
  applyServerPhotoOverrides,
} from "./utils/speciesPhotoRegistry";

const CONTACTS_STORAGE_KEY = "snake_intelligence_emergency_contacts_v1";
const CONTACTS_CONSENT_KEY = "snake_intelligence_contacts_consent_v1";
const FIELD_GUIDE_SPECIES_STORAGE_KEY = "snake_intelligence_field_guide_species_v1";
const FIELD_GUIDE_SUBSPECIES_STORAGE_KEY = "snake_intelligence_field_guide_subspecies_v1";
const FIELD_GUIDE_META_STORAGE_KEY = "snake_intelligence_field_guide_meta_v1";
const CHECKLIST_TAXA_STORAGE_KEY = "snake_intelligence_checklist_taxa_v1";
const AUDIT_LOG_STORAGE_KEY = "snake_intelligence_audit_log_v1";

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function nowStamp(): string {
  return new Date().toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export interface RecentlyExploredItem {
  id: string;
  collection: "starter" | "field_guide";
  commonName: string;
  scientificName: string;
  status: string;
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState<AppRoute>(() => {
    try {
      const hash = window.location.hash.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      if (hash === "#admin" || params.get("admin") === "1") {
        return "workspace";
      }
    } catch {
      // Ignore URL parsing issues
    }
    return "home";
  });
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminAuthMode, setAdminAuthMode] = useState<string | undefined>(undefined);
  const [directorySubTab, setDirectorySubTab] = useState<
    "species" | "field_guide" | "checklist" | "regional"
  >("species");
  const [healthSection, setHealthSection] = useState<"health" | "conservation">(
    "health"
  );
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string | null>(null);
  const [selectedFieldGuideId, setSelectedFieldGuideId] = useState<string | null>(
    null
  );
  const [detailReturnRoute, setDetailReturnRoute] = useState<"identify" | "directory">(
    "directory"
  );
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [forestBackdropEnabled, setForestBackdropEnabled] = useState<boolean>(true);
  const [cursorSnakeEnabled, setCursorSnakeEnabled] = useState<boolean>(true);
  const [showSnakeLoader, setShowSnakeLoader] = useState<boolean>(true);
  const [loaderIsReplay, setLoaderIsReplay] = useState<boolean>(false);
  const [recentlyExplored, setRecentlyExplored] = useState<RecentlyExploredItem[]>(
    []
  );

  // Collection 1: Starter demonstration species (10 starter records, never deleted or silently overwritten)
  const [baseSpecies, setBaseSpecies] = useState<SpeciesRecord[]>(STARTER_SPECIES);

  // Collection 2: Field Guide extracted species (strictly separate from starter & checklist, persisted locally)
  const [fieldGuideSpecies, setFieldGuideSpecies] = useState<FieldGuideSpeciesRecord[]>(
    () => loadStoredJson<FieldGuideSpeciesRecord[]>(FIELD_GUIDE_SPECIES_STORAGE_KEY, [])
  );
  const [fieldGuideSubspecies, setFieldGuideSubspecies] = useState<
    FieldGuideEmbeddedSubspecies[]
  >(() =>
    loadStoredJson<FieldGuideEmbeddedSubspecies[]>(
      FIELD_GUIDE_SUBSPECIES_STORAGE_KEY,
      []
    )
  );
  const [fieldGuideMeta, setFieldGuideMeta] = useState<FieldGuideDatasetMeta | null>(
    () => loadStoredJson<FieldGuideDatasetMeta | null>(FIELD_GUIDE_META_STORAGE_KEY, null)
  );

  // Collection 3: Checklist taxa (275 entries, strictly separate from detailed species records, persisted locally)
  const [checklistTaxa, setChecklistTaxa] = useState<ChecklistTaxonRecord[]>(() =>
    loadStoredJson<ChecklistTaxonRecord[]>(CHECKLIST_TAXA_STORAGE_KEY, [])
  );

  const [baseRegionalNames, setBaseRegionalNames] = useState<RegionalNameRecord[]>(
    STARTER_REGIONAL_NAMES
  );
  const [baseHospitals, setBaseHospitals] =
    useState<HospitalRecord[]>(STARTER_HOSPITALS);
  const [baseAntivenom] = useState<AntivenomRecord[]>(STARTER_ANTIVENOM);
  const [rescueContacts, setRescueContacts] = useState<RescueContactRecord[]>(
    STARTER_RESCUE_CONTACTS
  );

  // Explicit-consent local emergency contacts
  const [contactsConsentGranted, setContactsConsentGranted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(CONTACTS_CONSENT_KEY) === "granted";
    } catch {
      return false;
    }
  });
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>(() => {
    try {
      if (localStorage.getItem(CONTACTS_CONSENT_KEY) !== "granted") return [];
      const saved = localStorage.getItem(CONTACTS_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as EmergencyContact[]) : [];
    } catch {
      return [];
    }
  });

  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(() =>
    loadStoredJson<AuditLogEntry[]>(AUDIT_LOG_STORAGE_KEY, [
      {
        id: "audit-init",
        timestamp: nowStamp(),
        action: "Session Initialised",
        dataset: "Curated Core & Field Guide Records",
        summary:
          "Loaded 10 curated core Indian snake profiles (Big Four, medically important, and common species) with WHO/NCDC/Field Guide references.",
      },
    ])
  );

  const appendAudit = (action: string, dataset: string, summary: string) => {
    setAuditLog((prev) => [
      {
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowStamp(),
        action,
        dataset,
        summary,
      },
      ...prev,
    ]);
  };

  useEffect(() => {
    if (!contactsConsentGranted) return;
    try {
      localStorage.setItem(CONTACTS_CONSENT_KEY, "granted");
      localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(emergencyContacts));
    } catch {
      // Ignore storage quota / private-mode restrictions
    }
  }, [emergencyContacts, contactsConsentGranted]);

  const [fieldGuideStorageReady, setFieldGuideStorageReady] =
    useState<boolean>(false);

  // Sync persisted server-side admin photo approvals / rejections on startup
  useEffect(() => {
    let cancelled = false;
    fetch("/api/photo-overrides", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { overrides?: Record<string, ServerPhotoOverride> } | null) => {
        if (!cancelled && data?.overrides) {
          applyServerPhotoOverrides(data.overrides);
        }
      })
      .catch(() => {
        // Offline / local baseline remains active
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Hydrate validated Field Guide Part 1 (17) + Part 2 (31) research records on startup
  // without altering localStorage keys, schemas, starter records, or separate checklist taxa.
  useEffect(() => {
    let cancelled = false;

    const hydrateFieldGuideCollections = async () => {
      try {
        let rawStoredSpecies: string | null = null;
        let rawStoredMeta: string | null = null;
        try {
          rawStoredSpecies = localStorage.getItem(FIELD_GUIDE_SPECIES_STORAGE_KEY);
          rawStoredMeta = localStorage.getItem(FIELD_GUIDE_META_STORAGE_KEY);
        } catch {
          rawStoredSpecies = null;
          rawStoredMeta = null;
        }

        // Respect an explicit user "Clear" action (stored as "[]" with no metadata)
        if (rawStoredSpecies === "[]" && rawStoredMeta === null) {
          if (!cancelled) setFieldGuideStorageReady(true);
          return;
        }

        const currentSpecies = loadStoredJson<FieldGuideSpeciesRecord[]>(
          FIELD_GUIDE_SPECIES_STORAGE_KEY,
          []
        );
        const currentSubspecies = loadStoredJson<FieldGuideEmbeddedSubspecies[]>(
          FIELD_GUIDE_SUBSPECIES_STORAGE_KEY,
          []
        );
        const currentChecklist = loadStoredJson<ChecklistTaxonRecord[]>(
          CHECKLIST_TAXA_STORAGE_KEY,
          []
        );
        const currentMeta = loadStoredJson<FieldGuideDatasetMeta | null>(
          FIELD_GUIDE_META_STORAGE_KEY,
          null
        );

        const existingIds = new Set(
          currentSpecies.map((s) => s.recordId.toLowerCase())
        );
        const fgP2Sp031 = currentSpecies.find(
          (s) => s.recordId.toLowerCase() === "fg-p2-sp-031"
        );
        const hasPart1 = existingIds.has("fg-p1-sp-001");
        const hasAllPart2 =
          existingIds.has("fg-p2-sp-001") &&
          existingIds.has("fg-p2-sp-008") &&
          existingIds.has("fg-p2-sp-018") &&
          existingIds.has("fg-p2-sp-025") &&
          existingIds.has("fg-p2-sp-031") &&
          existingIds.has("fg-p2-sp-032") &&
          existingIds.has("fg-p2-sp-037") &&
          Boolean(
            fgP2Sp031 &&
              fgP2Sp031.geographicalDistribution &&
              fgP2Sp031.geographicalDistribution.trim().toUpperCase() !==
                "NOT DOCUMENTED" &&
              fgP2Sp031.platePrintedPages.includes(167)
          );
        const hasBatch201 =
          existingIds.has("fg-p2-sp-038") && existingIds.has("fg-p2-sp-054");
        const hasChecklist = currentChecklist.length >= 275;

        if (hasPart1 && hasAllPart2 && hasBatch201 && hasChecklist) {
          if (!cancelled) setFieldGuideStorageReady(true);
          return;
        }

        let workingSpecies = currentSpecies;
        let workingSubspecies = currentSubspecies;
        let workingChecklist = currentChecklist;
        let workingMeta = currentMeta;
        let addedPart1Count = 0;
        let addedChecklistCount = 0;

        // 1. Load Part 1 + separate 275 checklist taxa if not already present
        if (!hasPart1 || !hasChecklist) {
          const p1Resp = await fetch(FIELD_GUIDE_PART1_JSON_URL, {
            cache: "no-store",
          });
          if (p1Resp.ok) {
            const p1Json = await p1Resp.json();
            const p1Preview = buildFieldGuideImportPreview(
              p1Json,
              STARTER_SPECIES,
              workingSpecies,
              workingChecklist
            );
            const mergedP1 = mergeFieldGuideCollection(
              workingSpecies,
              workingSubspecies,
              p1Preview.speciesPreviewRows.map((r) => r.record),
              p1Preview.embeddedSubspecies,
              [],
              { overlapStrategy: "keep_separate", allowMergeExisting: true }
            );
            workingSpecies = mergedP1.speciesRecords;
            workingSubspecies = mergedP1.embeddedSubspecies;
            addedPart1Count = mergedP1.addedSpecies;

            const existingNums = new Set(
              workingChecklist.map((t) => t.checklistNumber)
            );
            const newChecklist = p1Preview.checklistTaxa.filter(
              (t) => !existingNums.has(t.checklistNumber)
            );
            if (newChecklist.length > 0) {
              workingChecklist = [...workingChecklist, ...newChecklist].sort(
                (a, b) => a.checklistNumber - b.checklistNumber
              );
              addedChecklistCount = newChecklist.length;
            }
            if (!workingMeta) {
              workingMeta = p1Preview.meta;
            }
          }
        }

        // 2. Load & validate all Part 2 segment JSON files (PDF pp. 101–240 / Book pp. 83–222)
        const segmentPayloads: { fileName: string; rawJson: unknown }[] = [];
        for (const seg of [...FIELD_GUIDE_PART2_SEGMENTS, FIELD_GUIDE_PENDING_BATCH_201_240]) {
          const resp = await fetch(seg.jsonUrl, { cache: "no-store" });
          if (resp.ok) {
            segmentPayloads.push({
              fileName: seg.jsonFileName,
              rawJson: await resp.json(),
            });
          }
        }

        let addedPart2Count = 0;
        let mergedPart2Count = 0;
        let duplicatesPrevented = 0;
        let continuationPlatesLinked = 0;
        let rejectedPart2Count = 0;

        if (segmentPayloads.length > 0) {
          const p2Preview = buildFieldGuidePart2ImportPreview(
            segmentPayloads,
            STARTER_SPECIES,
            workingSpecies
          );
          rejectedPart2Count = p2Preview.rejectedRecords.length;
          const mergedP2 = mergeFieldGuideCollection(
            workingSpecies,
            workingSubspecies,
            p2Preview.speciesPreviewRows.map((r) => r.record),
            p2Preview.embeddedSubspecies,
            p2Preview.continuationPlates,
            {
              overlapStrategy: "keep_separate",
              allowMergeExisting: true,
              continuationTextUpdates: p2Preview.continuationTextUpdates,
            }
          );
          workingSpecies = mergedP2.speciesRecords;
          workingSubspecies = mergedP2.embeddedSubspecies;
          addedPart2Count = mergedP2.addedSpecies;
          mergedPart2Count = mergedP2.mergedSpecies;
          duplicatesPrevented = mergedP2.duplicatesPrevented;
          continuationPlatesLinked = mergedP2.continuationPlatesLinked;

          if (workingMeta) {
            workingMeta = {
              ...workingMeta,
              partCovered:
                "Part 1 (Printed pp. 46–82 / PDF pp. 64–100) + Part 2 (Printed pp. 83–222 / PDF pp. 101–240)",
            };
          }
        }

        if (
          !cancelled &&
          (addedPart1Count > 0 ||
            addedPart2Count > 0 ||
            mergedPart2Count > 0 ||
            continuationPlatesLinked > 0 ||
            addedChecklistCount > 0)
        ) {
          setFieldGuideSpecies(workingSpecies);
          setFieldGuideSubspecies(workingSubspecies);
          setChecklistTaxa(workingChecklist);
          if (workingMeta) setFieldGuideMeta(workingMeta);

          appendAudit(
            "Field Guide Part 2 Research Import",
            "Field Guide & Checklist Collections",
            `Loaded ${addedPart2Count} Part 2 research species (+${addedPart1Count} Part 1; ${mergedPart2Count} merged, ${continuationPlatesLinked} continuation plate references linked, ${duplicatesPrevented} duplicates prevented, ${rejectedPart2Count} rejected) and ${addedChecklistCount} separate checklist taxa. Active totals: ${workingSpecies.length} Field Guide accounts, ${workingSubspecies.length} embedded subspecies notes, ${workingChecklist.length} checklist taxa, 10 starter records untouched. Status: SOURCE_EXTRACTED; taxonomy & expert review PENDING.`
          );
        }
      } catch {
        // Keep existing localStorage state untouched on fetch/parse error
      } finally {
        if (!cancelled) setFieldGuideStorageReady(true);
      }
    };

    hydrateFieldGuideCollections();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist imported Field Guide species, checklist taxa, metadata, and audit log across page refreshes
  useEffect(() => {
    if (!fieldGuideStorageReady) return;
    try {
      localStorage.setItem(
        FIELD_GUIDE_SPECIES_STORAGE_KEY,
        JSON.stringify(fieldGuideSpecies)
      );
      localStorage.setItem(
        FIELD_GUIDE_SUBSPECIES_STORAGE_KEY,
        JSON.stringify(fieldGuideSubspecies)
      );
      if (fieldGuideMeta) {
        localStorage.setItem(
          FIELD_GUIDE_META_STORAGE_KEY,
          JSON.stringify(fieldGuideMeta)
        );
      } else {
        localStorage.removeItem(FIELD_GUIDE_META_STORAGE_KEY);
      }
      localStorage.setItem(
        CHECKLIST_TAXA_STORAGE_KEY,
        JSON.stringify(checklistTaxa)
      );
      localStorage.setItem(AUDIT_LOG_STORAGE_KEY, JSON.stringify(auditLog.slice(0, 100)));
    } catch {
      // Ignore storage quota / private-mode restrictions
    }
  }, [
    fieldGuideStorageReady,
    fieldGuideSpecies,
    fieldGuideSubspecies,
    fieldGuideMeta,
    checklistTaxa,
    auditLog,
  ]);

  // Active views with optional clearly labelled Demo Mode overlay (Identification uses activeSpecies untouched)
  const activeSpecies = useMemo<SpeciesRecord[]>(() => {
    if (!demoMode) return baseSpecies;
    return baseSpecies.map((sp) => {
      const overlay = DEMO_SPECIES_OVERLAY[sp.id];
      if (!overlay || sp.verificationStatus === "VERIFIED") return sp;
      return { ...sp, ...overlay };
    });
  }, [baseSpecies, demoMode]);

  const activeRegionalNames = useMemo<RegionalNameRecord[]>(() => {
    return demoMode
      ? [...baseRegionalNames, ...DEMO_REGIONAL_NAMES]
      : baseRegionalNames;
  }, [baseRegionalNames, demoMode]);

  const activeHospitals = useMemo<HospitalRecord[]>(() => {
    return demoMode ? [...baseHospitals, ...DEMO_HOSPITALS] : baseHospitals;
  }, [baseHospitals, demoMode]);

  const activeAntivenom = useMemo<AntivenomRecord[]>(() => {
    return demoMode ? [...baseAntivenom, ...DEMO_ANTIVENOM] : baseAntivenom;
  }, [baseAntivenom, demoMode]);

  const handleNavigate = (route: AppRoute, subContext?: string) => {
    if (route === "directory") {
      setSelectedSpeciesId(null);
      setSelectedFieldGuideId(null);
      setDetailReturnRoute("directory");
      if (subContext === "regional") {
        setDirectorySubTab("regional");
      } else if (subContext === "field_guide") {
        setDirectorySubTab("field_guide");
      } else if (subContext === "checklist") {
        setDirectorySubTab("checklist");
      } else {
        setDirectorySubTab("species");
      }
    }
    if (route === "health") {
      setHealthSection(subContext === "conservation" ? "conservation" : "health");
    }
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenSpeciesDetail = (speciesId: string) => {
    setDetailReturnRoute("identify");
    setDirectorySubTab("species");
    setSelectedFieldGuideId(null);
    setSelectedSpeciesId(speciesId);
    setActiveRoute("directory");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAdminLogout = async () => {
    const tokenToRevoke = adminToken;
    setAdminToken(null);
    setAdminAuthMode(undefined);
    setActiveRoute("home");
    if (tokenToRevoke) {
      try {
        await fetch("/api/admin/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${tokenToRevoke}` },
        });
      } catch {
        // Session cleared locally regardless of network state
      }
    }
  };

  const handleToggleDemoMode = () => {
    setDemoMode((prev) => {
      const next = !prev;
      appendAudit(
        next ? "Demo Mode Enabled" : "Demo Mode Disabled",
        "Workspace",
        next
          ? "Activated clearly labelled fictional sample observations for end-to-end walkthrough."
          : "Returned strictly to starter and imported records."
      );
      return next;
    });
  };

  const handleAddEmergencyContact = (
    contact: Omit<EmergencyContact, "id" | "savedAt">,
    consentChecked: boolean
  ) => {
    if (!consentChecked) return;
    setContactsConsentGranted(true);
    const created: EmergencyContact = {
      ...contact,
      id: `ec-${Date.now()}`,
      savedAt: nowStamp(),
    };
    setEmergencyContacts((prev) => [...prev, created]);
    appendAudit(
      "Emergency Contact Saved",
      "SOS Local Settings",
      `Saved emergency contact "${created.name}" locally with explicit user consent.`
    );
  };

  const handleRemoveEmergencyContact = (id: string) => {
    setEmergencyContacts((prev) => prev.filter((c) => c.id !== id));
    appendAudit(
      "Emergency Contact Removed",
      "SOS Local Settings",
      "Removed a locally stored emergency contact."
    );
  };

  const handleAddRescueContact = (contact: Omit<RescueContactRecord, "id">) => {
    const created: RescueContactRecord = {
      ...contact,
      id: `rc-${Date.now()}`,
    };
    setRescueContacts((prev) => [created, ...prev]);
    appendAudit(
      "Rescue Contact Added",
      "Verified Rescue Directory",
      `Added ${created.organisationName} (${created.state}) with source "${created.source}".`
    );
  };

  const handleAddHospital = (record: Omit<HospitalRecord, "id">) => {
    const created: HospitalRecord = {
      ...record,
      id: `hosp-${Date.now()}`,
    };
    setBaseHospitals((prev) => [created, ...prev]);
    appendAudit(
      "Hospital Record Added",
      "Hospitals",
      `Added ${created.name} (${created.state}) — capability: ${created.snakebiteCapabilityVerified}.`
    );
  };

  const handleImportSpecies = (
    rows: SpeciesRecord[],
    strategy: "skip_duplicates" | "explicit_update"
  ) => {
    setBaseSpecies((prev) => {
      const updated = [...prev];
      let addedCount = 0;
      let mergedCount = 0;

      for (const incoming of rows) {
        const matchIdx = updated.findIndex(
          (item) =>
            item.id.toLowerCase() === incoming.id.toLowerCase() ||
            item.scientificName.toLowerCase() ===
              incoming.scientificName.toLowerCase()
        );
        if (matchIdx === -1) {
          updated.push(incoming);
          addedCount++;
        } else if (strategy === "explicit_update") {
          updated[matchIdx] = {
            ...updated[matchIdx],
            ...incoming,
            id: updated[matchIdx].id,
          };
          mergedCount++;
        }
      }

      appendAudit(
        "CSV/JSON Import",
        "Species",
        `Added ${addedCount} new species, updated ${mergedCount} existing (${strategy}).`
      );
      return updated;
    });
  };

  const handleImportRegionalNames = (rows: RegionalNameRecord[]) => {
    setBaseRegionalNames((prev) => [...prev, ...rows]);
    appendAudit(
      "CSV/JSON Import",
      "Regional Names",
      `Imported ${rows.length} language/state/district scoped regional name record(s).`
    );
  };

  const handleImportHospitals = (rows: HospitalRecord[]) => {
    setBaseHospitals((prev) => [...prev, ...rows]);
    appendAudit(
      "CSV/JSON Import",
      "Hospitals",
      `Imported ${rows.length} hospital directory record(s).`
    );
  };

  const handleImportFieldGuideDataset = (payload: {
    speciesRecords: FieldGuideSpeciesRecord[];
    embeddedSubspecies: FieldGuideEmbeddedSubspecies[];
    checklistTaxa: ChecklistTaxonRecord[];
    meta: FieldGuideDatasetMeta;
    overlapStrategy: "keep_separate" | "skip_starter_overlaps";
    updateExistingFieldGuide?: boolean;
  }) => {
    const existingById = new Map(
      fieldGuideSpecies.map((s) => [s.recordId.toLowerCase(), s])
    );
    const existingByCanonical = new Map(
      fieldGuideSpecies.map((s) => [s.canonicalScientificName.toLowerCase(), s])
    );

    const nextSpeciesList = [...fieldGuideSpecies];
    let addedSpecies = 0;
    let updatedExistingFieldGuide = 0;
    let skippedExistingFieldGuide = 0;
    let skippedStarterOverlaps = 0;
    let flaggedStarterOverlaps = 0;

    for (const rec of payload.speciesRecords) {
      const existingMatch =
        existingById.get(rec.recordId.toLowerCase()) ||
        existingByCanonical.get(rec.canonicalScientificName.toLowerCase());

      if (existingMatch) {
        if (payload.updateExistingFieldGuide) {
          const idx = nextSpeciesList.findIndex(
            (s) => s.recordId.toLowerCase() === existingMatch.recordId.toLowerCase()
          );
          if (idx !== -1) {
            nextSpeciesList[idx] = rec;
            updatedExistingFieldGuide++;
          }
        } else {
          skippedExistingFieldGuide++;
        }
        continue;
      }

      if (
        rec.starterOverlap.hasStarterOverlap &&
        payload.overlapStrategy === "skip_starter_overlaps"
      ) {
        skippedStarterOverlaps++;
        continue;
      }

      if (rec.starterOverlap.hasStarterOverlap) {
        flaggedStarterOverlaps++;
      }
      nextSpeciesList.push(rec);
      addedSpecies++;
    }

    const nextSubspeciesList = [...fieldGuideSubspecies];
    let updatedSubspecies = false;
    for (const sub of payload.embeddedSubspecies) {
      const idx = nextSubspeciesList.findIndex((s) => s.noteId === sub.noteId);
      if (idx === -1) {
        nextSubspeciesList.push(sub);
        updatedSubspecies = true;
      } else if (payload.updateExistingFieldGuide) {
        nextSubspeciesList[idx] = sub;
        updatedSubspecies = true;
      }
    }

    const existingChecklistNums = new Set(
      checklistTaxa.map((t) => t.checklistNumber)
    );
    const newChecklistToAdd = payload.checklistTaxa.filter(
      (t) => !existingChecklistNums.has(t.checklistNumber)
    );
    const skippedExistingChecklist =
      payload.checklistTaxa.length - newChecklistToAdd.length;

    if (addedSpecies > 0 || updatedExistingFieldGuide > 0) {
      setFieldGuideSpecies(nextSpeciesList);
    }
    if (updatedSubspecies) {
      setFieldGuideSubspecies(nextSubspeciesList);
    }
    if (newChecklistToAdd.length > 0) {
      setChecklistTaxa((prev) =>
        [...prev, ...newChecklistToAdd].sort(
          (a, b) => a.checklistNumber - b.checklistNumber
        )
      );
    }
    setFieldGuideMeta(payload.meta);

    appendAudit(
      "Field Guide Part 1 Import",
      "Field Guide & Checklist Collections",
      `Imported ${addedSpecies} new and updated ${updatedExistingFieldGuide} existing Field Guide species (${flaggedStarterOverlaps} flagged as overlapping Starter scientific names, ${skippedStarterOverlaps} starter overlaps skipped, ${skippedExistingFieldGuide} existing Field Guide duplicates skipped) and ${newChecklistToAdd.length} separate checklist taxa (${skippedExistingChecklist} already present). All 10 Starter records remained untouched. Status: SOURCE_EXTRACTED; taxonomy & expert review PENDING.`
    );

    return {
      addedSpecies,
      updatedExistingFieldGuide,
      skippedExistingFieldGuide,
      skippedStarterOverlaps,
      flaggedStarterOverlaps,
      addedChecklistTaxa: newChecklistToAdd.length,
      skippedExistingChecklist,
    };
  };

  const handleImportFieldGuidePart2Dataset = (payload: {
    speciesRecords: FieldGuideSpeciesRecord[];
    embeddedSubspecies: FieldGuideEmbeddedSubspecies[];
    continuationPlates: FieldGuideContinuationPlateRef[];
    continuationTextUpdates?: FieldGuideContinuationTextUpdate[];
    rejectedCount: number;
    overlapStrategy: "keep_separate" | "skip_starter_overlaps";
    mergeExistingFieldGuide?: boolean;
  }) => {
    const merged = mergeFieldGuideCollection(
      fieldGuideSpecies,
      fieldGuideSubspecies,
      payload.speciesRecords,
      payload.embeddedSubspecies,
      payload.continuationPlates,
      {
        overlapStrategy: payload.overlapStrategy,
        allowMergeExisting: payload.mergeExistingFieldGuide ?? true,
        continuationTextUpdates: payload.continuationTextUpdates ?? [],
      }
    );

    setFieldGuideSpecies(merged.speciesRecords);
    setFieldGuideSubspecies(merged.embeddedSubspecies);
    if (fieldGuideMeta) {
      const hasBatch201 = merged.speciesRecords.some(
        (r) => r.recordId.toLowerCase() === "fg-p2-sp-038"
      );
      setFieldGuideMeta({
        ...fieldGuideMeta,
        partCovered: hasBatch201
          ? "Part 1 (Printed pp. 46–82 / PDF pp. 64–100) + Part 2 Segments 1–5 (Printed pp. 83–182 / PDF pp. 101–200) + Part 2 Batch 201–240 (Printed pp. 183–222 / PDF pp. 201–240)"
          : "Part 1 (Printed pp. 46–82 / PDF pp. 64–100) + Part 2 Segments 1–5 (Printed pp. 83–182 / PDF pp. 101–200)",
      });
    }

    appendAudit(
      "Field Guide Part 2 Import",
      "Field Guide & Checklist Collections",
      `Imported ${merged.addedSpecies} new Part 2 species, merged ${merged.mergedSpecies} existing species, prevented ${merged.duplicatesPrevented} duplicate(s), linked ${merged.continuationPlatesLinked} continuation photo plate(s), flagged ${merged.conflictsFlagged} conflict(s), added ${merged.addedSubspecies} embedded subspecies note(s), rejected ${payload.rejectedCount}. Total Field Guide accounts: ${merged.speciesRecords.length}; Checklist taxa untouched (${checklistTaxa.length}); 10 Starter records untouched. Status: SOURCE_EXTRACTED; taxonomy & expert review PENDING.`
    );

    return {
      addedSpecies: merged.addedSpecies,
      mergedSpecies: merged.mergedSpecies,
      duplicatesPrevented: merged.duplicatesPrevented,
      continuationPlatesLinked: merged.continuationPlatesLinked,
      conflictsFlagged: merged.conflictsFlagged,
      addedSubspecies: merged.addedSubspecies,
      skippedStarterOverlaps: merged.skippedStarterOverlaps,
      flaggedStarterOverlaps: merged.flaggedStarterOverlaps,
      rejectedCount: payload.rejectedCount,
      totalFieldGuideSpecies: merged.speciesRecords.length,
    };
  };

  const handleClearFieldGuideDataset = () => {
    setFieldGuideStorageReady(true);
    setFieldGuideSpecies([]);
    setFieldGuideSubspecies([]);
    setChecklistTaxa([]);
    setFieldGuideMeta(null);
    setSelectedFieldGuideId(null);
    appendAudit(
      "Field Guide Collections Cleared",
      "Field Guide & Checklist Collections",
      "Cleared imported Field Guide research species and checklist taxa from local storage. All 10 Starter records were preserved untouched."
    );
  };

  const recordRecentlyExplored = (item: RecentlyExploredItem) => {
    setRecentlyExplored((prev) => {
      const filtered = prev.filter(
        (entry) =>
          !(entry.id === item.id && entry.collection === item.collection)
      );
      return [item, ...filtered].slice(0, 6);
    });
  };

  const handleOpenRecentSpecies = (item: RecentlyExploredItem) => {
    setDetailReturnRoute("directory");
    if (item.collection === "field_guide") {
      setDirectorySubTab("field_guide");
      setSelectedSpeciesId(null);
      setSelectedFieldGuideId(item.id);
    } else {
      setDirectorySubTab("species");
      setSelectedFieldGuideId(null);
      setSelectedSpeciesId(item.id);
    }
    recordRecentlyExplored(item);
    setActiveRoute("directory");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <SnakeLoadingTracker
        visible={showSnakeLoader}
        onComplete={() => setShowSnakeLoader(false)}
        starterCount={activeSpecies.length}
        fieldGuideCount={fieldGuideSpecies.length}
        checklistCount={checklistTaxa.length}
        isReplay={loaderIsReplay}
      />
      <CursorSnakeCanvas enabled={cursorSnakeEnabled && !showSnakeLoader} />
      <NavigationShell
        activeRoute={activeRoute}
        onNavigate={(route) => handleNavigate(route)}
        isAdminAuthenticated={Boolean(adminToken)}
        demoMode={demoMode}
        onToggleDemoMode={handleToggleDemoMode}
        forestBackdropEnabled={forestBackdropEnabled}
        onToggleForestBackdrop={() => setForestBackdropEnabled((prev) => !prev)}
        cursorSnakeEnabled={cursorSnakeEnabled}
        onToggleCursorSnake={() => setCursorSnakeEnabled((prev) => !prev)}
        onReplayLoader={() => {
          setLoaderIsReplay(true);
          setShowSnakeLoader(true);
        }}
      >
        <DemoModeBanner
          demoMode={demoMode}
          onDisableDemo={() => setDemoMode(false)}
        />

      {activeRoute === "home" && (
        <HomeView
          onNavigate={handleNavigate}
          starterSpeciesCount={activeSpecies.length}
          fieldGuideSpeciesCount={fieldGuideSpecies.length}
          checklistTaxaCount={checklistTaxa.length}
          regionalNameCount={activeRegionalNames.length}
          starterSpecies={activeSpecies}
          fieldGuideSpecies={fieldGuideSpecies}
          recentlyExplored={recentlyExplored}
          onOpenRecentSpecies={handleOpenRecentSpecies}
          demoMode={demoMode}
          onToggleDemoMode={handleToggleDemoMode}
        />
      )}

      <div className={activeRoute === "identify" ? "" : "hidden"}>
        <IdentifyView
          species={activeSpecies}
          fieldGuideSpecies={fieldGuideSpecies}
          demoMode={demoMode}
          onEnableDemoMode={() => {
            if (!demoMode) handleToggleDemoMode();
          }}
          onOpenSpeciesDetail={(speciesId) => {
            const found = activeSpecies.find((sp) => sp.id === speciesId);
            if (found) {
              recordRecentlyExplored({
                id: found.id,
                collection: "starter",
                commonName: found.commonEnglishName,
                scientificName: found.scientificName,
                status: found.verificationStatus,
              });
            }
            handleOpenSpeciesDetail(speciesId);
          }}
          onOpenFieldGuideDetail={(fieldGuideId) => {
            const found = fieldGuideSpecies.find(
              (fg) => fg.id === fieldGuideId || fg.recordId === fieldGuideId
            );
            if (found) {
              recordRecentlyExplored({
                id: found.id,
                collection: "field_guide",
                commonName: found.commonName,
                scientificName: found.scientificName,
                status: `${found.verificationStatus} · Book p. ${found.accountPrintedPage}`,
              });
              setDetailReturnRoute("identify");
              setDirectorySubTab("field_guide");
              setSelectedSpeciesId(null);
              setSelectedFieldGuideId(found.id);
              setActiveRoute("directory");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
          onOpenSos={() => handleNavigate("sos")}
        />
      </div>

      {activeRoute === "directory" && (
        <SpeciesDirectoryView
          species={activeSpecies}
          fieldGuideSpecies={fieldGuideSpecies}
          fieldGuideSubspecies={fieldGuideSubspecies}
          checklistTaxa={checklistTaxa}
          regionalNames={activeRegionalNames}
          selectedSpeciesId={selectedSpeciesId}
          selectedFieldGuideId={selectedFieldGuideId}
          initialSubTab={directorySubTab}
          demoMode={demoMode}
          backLabel={
            detailReturnRoute === "identify"
              ? "Back to Identification Results"
              : undefined
          }
          onBack={
            detailReturnRoute === "identify"
              ? () => {
                  setSelectedSpeciesId(null);
                  setDetailReturnRoute("directory");
                  setActiveRoute("identify");
                }
              : undefined
          }
          onOpenSos={() => handleNavigate("sos")}
          onSelectSpecies={(id) => {
            if (id !== null) {
              setDetailReturnRoute("directory");
              const found = activeSpecies.find((sp) => sp.id === id);
              if (found) {
                recordRecentlyExplored({
                  id: found.id,
                  collection: "starter",
                  commonName: found.commonEnglishName,
                  scientificName: found.scientificName,
                  status: found.verificationStatus,
                });
              }
            }
            setSelectedFieldGuideId(null);
            setSelectedSpeciesId(id);
          }}
          onSelectFieldGuideSpecies={(id) => {
            if (id !== null) {
              const found = fieldGuideSpecies.find((sp) => sp.id === id);
              if (found) {
                recordRecentlyExplored({
                  id: found.id,
                  collection: "field_guide",
                  commonName: found.commonName,
                  scientificName: found.scientificName,
                  status: `${found.verificationStatus} · Book p. ${found.accountPrintedPage}`,
                });
              }
            }
            setSelectedSpeciesId(null);
            setSelectedFieldGuideId(id);
          }}
          onEnableDemoMode={() => {
            if (!demoMode) handleToggleDemoMode();
          }}
        />
      )}

      {activeRoute === "hospitals" && (
        <HospitalsView
          hospitals={activeHospitals}
          antivenomRecords={activeAntivenom}
          onAddHospital={handleAddHospital}
          onOpenSos={() => handleNavigate("sos")}
          onOpenSafety={() => handleNavigate("safety")}
        />
      )}

      {activeRoute === "health" && (
        <HealthConservationView
          initialSection={healthSection}
          onOpenSos={() => handleNavigate("sos")}
          onOpenSources={() => handleNavigate("sources")}
        />
      )}

      {activeRoute === "safety" && (
        <SafetyFaqsView onOpenSos={() => handleNavigate("sos")} />
      )}

      {activeRoute === "sos" && (
        <SosView
          emergencyContacts={emergencyContacts}
          contactsConsentGranted={contactsConsentGranted}
          onAddEmergencyContact={handleAddEmergencyContact}
          onRemoveEmergencyContact={handleRemoveEmergencyContact}
          rescueContacts={rescueContacts}
          onAddRescueContact={handleAddRescueContact}
          onOpenSafety={() => handleNavigate("safety")}
          onOpenHospitals={() => handleNavigate("hospitals")}
        />
      )}

      {activeRoute === "workspace" && (
        <AdminWorkspaceGate
          adminToken={adminToken}
          onAuthenticated={(token, authMode) => {
            setAdminToken(token);
            setAdminAuthMode(authMode);
          }}
          onSessionInvalid={() => {
            setAdminToken(null);
            setAdminAuthMode(undefined);
          }}
          onExitToPublic={() => handleNavigate("home")}
        >
          <DataWorkspaceView
            species={baseSpecies}
            fieldGuideSpecies={fieldGuideSpecies}
            fieldGuideSubspecies={fieldGuideSubspecies}
            fieldGuideMeta={fieldGuideMeta}
            checklistTaxa={checklistTaxa}
            regionalNames={baseRegionalNames}
            hospitals={baseHospitals}
            antivenomRecords={baseAntivenom}
            rescueContacts={rescueContacts}
            auditLog={auditLog}
            onImportSpecies={handleImportSpecies}
            onImportRegionalNames={handleImportRegionalNames}
            onImportHospitals={handleImportHospitals}
            onImportFieldGuideDataset={handleImportFieldGuideDataset}
            onImportFieldGuidePart2Dataset={handleImportFieldGuidePart2Dataset}
            onClearFieldGuideDataset={handleClearFieldGuideDataset}
            onOpenDirectoryTab={(tab) => handleNavigate("directory", tab)}
            onLogPhotoAudit={(action, summary) =>
              appendAudit(action, "Photo Metadata Registry", summary)
            }
            adminToken={adminToken}
            adminAuthMode={adminAuthMode}
            onAdminLogout={handleAdminLogout}
          />
        </AdminWorkspaceGate>
      )}

      {activeRoute === "sources" && <SourcesView />}

      {activeRoute === "readme" && (
        <ReadmeView
          onToggleDemoMode={handleToggleDemoMode}
          demoMode={demoMode}
        />
      )}
    </NavigationShell>
    </>
  );
}
