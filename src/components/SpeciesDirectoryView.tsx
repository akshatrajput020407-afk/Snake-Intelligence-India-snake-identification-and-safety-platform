import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Languages,
  MapPin,
  Search,
} from "lucide-react";
import {
  ChecklistTaxonRecord,
  FieldGuideEmbeddedSubspecies,
  FieldGuideSpeciesRecord,
  RegionalNameRecord,
  SpeciesRecord,
} from "../types";
import {
  INDIAN_STATES_AND_UTS,
  UNVERIFIED_TEXT,
} from "../data/starterData";
import { SpeciesPhotoLightbox } from "./BrandVisuals";
import {
  SpeciesCardThumbnail,
  SpeciesDossierHeroPhoto,
  SpeciesPhotoGallerySection,
} from "./SpeciesMediaBlocks";
import type { SpeciesPhotoItem } from "../utils/speciesPhotoService";

type DirectorySubTab = "species" | "field_guide" | "checklist" | "regional";

interface MedicalBadgeInfo {
  label: string;
  badgeClass: string;
  showBiteProtocol: boolean;
}

function getStarterMedicalBadge(sp: SpeciesRecord): MedicalBadgeInfo {
  switch (sp.medicalSignificance) {
    case "VENOMOUS_BIG_FOUR":
      return {
        label: "Venomous · Big Four",
        badgeClass:
          "border-[#ef4444]/45 bg-[#ef4444]/14 text-[#fda4af]",
        showBiteProtocol: true,
      };
    case "VENOMOUS_MEDICALLY_IMPORTANT":
      return {
        label: "Venomous · Medically Important",
        badgeClass:
          "border-[#f97316]/45 bg-[#f97316]/14 text-[#fdba74]",
        showBiteProtocol: true,
      };
    case "MILDLY_VENOMOUS":
      return {
        label: "Mildly Venomous",
        badgeClass:
          "border-[#f59e0b]/45 bg-[#f59e0b]/14 text-[#fcd34d]",
        showBiteProtocol: true,
      };
    case "NON_VENOMOUS":
      return {
        label: "Non-Venomous",
        badgeClass:
          "border-[#34d399]/40 bg-[#10b981]/14 text-[#6ee7b7]",
        showBiteProtocol: false,
      };
    default:
      return {
        label: "Caution · Verify with Expert",
        badgeClass:
          "border-[#f59e0b]/40 bg-[#f59e0b]/12 text-[#fde68a]",
        showBiteProtocol: true,
      };
  }
}

function getFieldGuideMedicalBadge(fg: FieldGuideSpeciesRecord): MedicalBadgeInfo {
  const low = (fg.bookVenomAndRarityTag || "")
    .toLowerCase()
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // The source book uses the all-caps spelling "NON VENOMOUS".
  // Test negated wording BEFORE the broader "venomous" match.
  if (/\bnon[\s-]*venomous\b/.test(low) || /\bharmless\b/.test(low)) {
    return {
      label: "Book tag · Non-venomous",
      badgeClass: "border-[#34d399]/35 bg-[#10b981]/12 text-[#6ee7b7]",
      showBiteProtocol: false,
    };
  }
  if (/\bmildly[\s-]+venomous\b/.test(low) || /\brear-fanged\b/.test(low)) {
    return {
      label: "Book tag · Mildly venomous",
      badgeClass: "border-[#f59e0b]/40 bg-[#f59e0b]/14 text-[#fcd34d]",
      showBiteProtocol: true,
    };
  }
  if (/\bvenomous\b/.test(low) || /\bdangerously\b/.test(low)) {
    return {
      label: "Book tag · Venomous / medically important",
      badgeClass: "border-[#ef4444]/45 bg-[#ef4444]/14 text-[#fda4af]",
      showBiteProtocol: true,
    };
  }
  return {
    label: "Treat with Caution · Book tag unclear",
    badgeClass: "border-[#f59e0b]/35 bg-[#f59e0b]/10 text-[#fde68a]",
    showBiteProtocol: true,
  };
}

const PRIORITY_INDIAN_LANGUAGES = [
  "Kannada",
  "Hindi",
  "English",
  "Tamil",
  "Telugu",
  "Marathi",
  "Malayalam",
  "Bengali",
  "Gujarati",
  "Odia",
  "Assamese",
];

interface SpeciesDirectoryViewProps {
  species: SpeciesRecord[];
  fieldGuideSpecies: FieldGuideSpeciesRecord[];
  fieldGuideSubspecies: FieldGuideEmbeddedSubspecies[];
  checklistTaxa: ChecklistTaxonRecord[];
  regionalNames: RegionalNameRecord[];
  selectedSpeciesId: string | null;
  selectedFieldGuideId: string | null;
  initialSubTab?: DirectorySubTab;
  demoMode: boolean;
  backLabel?: string;
  onBack?: () => void;
  onOpenSos?: () => void;
  onSelectSpecies: (id: string | null) => void;
  onSelectFieldGuideSpecies: (id: string | null) => void;
  onEnableDemoMode: () => void;
}

export function SpeciesDirectoryView({
  species,
  fieldGuideSpecies,
  fieldGuideSubspecies,
  checklistTaxa,
  regionalNames,
  selectedSpeciesId,
  selectedFieldGuideId,
  initialSubTab = "species",
  demoMode,
  backLabel,
  onBack,
  onOpenSos,
  onSelectSpecies,
  onSelectFieldGuideSpecies,
  onEnableDemoMode,
}: SpeciesDirectoryViewProps) {
  const [subTab, setSubTab] = useState<DirectorySubTab>(initialSubTab);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [languageFilter, setLanguageFilter] = useState<string>("all");
  const [districtFilter, setDistrictFilter] = useState<string>("");
  const [familyFilter, setFamilyFilter] = useState<string>("all");
  const [openProvenance, setOpenProvenance] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    photo: SpeciesPhotoItem;
    commonName: string;
    scientificName: string;
  } | null>(null);
  // Independent desktop dossier panes: keep long species accounts browsable
  // without moving the species list or the page itself.
  const starterDossierScrollRef = React.useRef<HTMLDivElement | null>(null);
  const fieldGuideDossierScrollRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  React.useEffect(() => {
    setOpenProvenance(false);
  }, [selectedSpeciesId, selectedFieldGuideId, subTab]);

  const selectedSpecies = useMemo(
    () => species.find((sp) => sp.id === selectedSpeciesId) ?? null,
    [species, selectedSpeciesId]
  );

  const selectedFieldGuide = useMemo(
    () =>
      fieldGuideSpecies.find((sp) => sp.id === selectedFieldGuideId) ?? null,
    [fieldGuideSpecies, selectedFieldGuideId]
  );

  const checklistFamilies = useMemo(() => {
    const fams = new Set(checklistTaxa.map((t) => t.family));
    return Array.from(fams).sort();
  }, [checklistTaxa]);

  const fieldGuideFamilies = useMemo(() => {
    const fams = new Set(fieldGuideSpecies.map((s) => s.family));
    return Array.from(fams).sort();
  }, [fieldGuideSpecies]);

  const availableLanguages = useMemo(() => {
    const extras = new Set<string>();
    for (const rn of regionalNames) {
      if (
        rn.language &&
        !PRIORITY_INDIAN_LANGUAGES.some(
          (lang) => lang.toLowerCase() === rn.language.toLowerCase()
        )
      ) {
        extras.add(rn.language);
      }
    }
    return [...PRIORITY_INDIAN_LANGUAGES, ...Array.from(extras).sort()];
  }, [regionalNames]);

  const filteredSpecies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return species.filter((sp) => {
      if (statusFilter === "verified" && sp.verificationStatus !== "VERIFIED") {
        return false;
      }
      if (
        statusFilter === "starter" &&
        !sp.verificationStatus.startsWith("STARTER")
      ) {
        return false;
      }
      if (!q) return true;
      return (
        sp.commonEnglishName.toLowerCase().includes(q) ||
        sp.scientificName.toLowerCase().includes(q) ||
        sp.distribution.toLowerCase().includes(q) ||
        sp.habitat.toLowerCase().includes(q)
      );
    });
  }, [species, query, statusFilter]);

  const filteredFieldGuide = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fieldGuideSpecies.filter((sp) => {
      if (familyFilter !== "all" && sp.family !== familyFilter) return false;
      if (!q) return true;
      return (
        sp.commonName.toLowerCase().includes(q) ||
        sp.scientificName.toLowerCase().includes(q) ||
        sp.family.toLowerCase().includes(q) ||
        sp.geographicalDistribution.toLowerCase().includes(q) ||
        (sp.habitat ?? "").toLowerCase().includes(q)
      );
    });
  }, [fieldGuideSpecies, query, familyFilter]);

  const filteredChecklist = useMemo(() => {
    const q = query.trim().toLowerCase();
    return checklistTaxa.filter((t) => {
      if (familyFilter !== "all" && t.family !== familyFilter) return false;
      if (!q) return true;
      return (
        String(t.checklistNumber).includes(q) ||
        t.commonName.toLowerCase().includes(q) ||
        t.scientificName.toLowerCase().includes(q) ||
        (t.smith1943Name ?? "").toLowerCase().includes(q) ||
        t.family.toLowerCase().includes(q)
      );
    });
  }, [checklistTaxa, query, familyFilter]);

  const filteredRegionalNames = useMemo(() => {
    const q = query.trim().toLowerCase();
    const d = districtFilter.trim().toLowerCase();
    return regionalNames.filter((rn) => {
      if (stateFilter !== "all" && rn.state !== stateFilter) return false;
      if (
        languageFilter !== "all" &&
        rn.language.toLowerCase() !== languageFilter.toLowerCase()
      ) {
        return false;
      }
      if (d && !(rn.district || "").toLowerCase().includes(d)) return false;
      if (!q) return true;
      return (
        rn.regionalName.toLowerCase().includes(q) ||
        rn.language.toLowerCase().includes(q) ||
        rn.state.toLowerCase().includes(q) ||
        rn.district.toLowerCase().includes(q) ||
        rn.scientificName.toLowerCase().includes(q)
      );
    });
  }, [regionalNames, query, stateFilter, languageFilter, districtFilter]);

  // Desktop default active record when none explicitly clicked so right dossier stays richly populated
  const activeStarterDossier = selectedSpecies ?? filteredSpecies[0] ?? null;
  const activeFieldGuideDossier =
    selectedFieldGuide ?? filteredFieldGuide[0] ?? null;

  React.useEffect(() => {
    starterDossierScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeStarterDossier?.id]);

  React.useEffect(() => {
    fieldGuideDossierScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeFieldGuideDossier?.id]);

  const formatDocField = (val: string | null | undefined) =>
    !val || val === "NOT_DOCUMENTED_IN_PART_1" || val === "NOT DOCUMENTED"
      ? "Not yet documented"
      : val;

  const renderStarterDossier = (sp: SpeciesRecord, isMobileStandalone: boolean) => {
    const medBadge = getStarterMedicalBadge(sp);
    const linkedRegionalNames = regionalNames.filter(
      (rn) =>
        rn.speciesId === sp.id ||
        rn.scientificName.toLowerCase() === sp.scientificName.toLowerCase()
    );

    const fields: { label: string; value: string; isUrl?: boolean }[] = [
      { label: "Scientific Name", value: sp.scientificName },
      { label: "Family", value: sp.family || UNVERIFIED_TEXT },
      {
        label: "Accepted Name / Taxonomic Authority",
        value: sp.taxonomicAuthority || UNVERIFIED_TEXT,
      },
      { label: "Common English Name", value: sp.commonEnglishName },
      { label: "Medical Significance", value: medBadge.label },
      { label: "Appearance", value: sp.appearance || UNVERIFIED_TEXT },
      { label: "Size Range", value: sp.sizeRange || UNVERIFIED_TEXT },
      { label: "Behaviour", value: sp.behaviourSummary || UNVERIFIED_TEXT },
      { label: "Similar Species / Look-alikes", value: sp.lookAlikes || UNVERIFIED_TEXT },
      { label: "Habitat", value: sp.habitat || UNVERIFIED_TEXT },
      { label: "Food / Diet", value: sp.food || UNVERIFIED_TEXT },
      { label: "Distribution", value: sp.distribution || UNVERIFIED_TEXT },
      {
        label: "Conservation Status",
        value: sp.conservationStatus || UNVERIFIED_TEXT,
      },
      { label: "Safety Guidance", value: sp.safetyGuidance || UNVERIFIED_TEXT },
      { label: "Image Licence", value: sp.imageLicence || UNVERIFIED_TEXT },
      {
        label: "Image Creator / Attribution",
        value: sp.creatorAttribution || UNVERIFIED_TEXT,
      },
      { label: "Source Title", value: sp.sourceTitle || UNVERIFIED_TEXT },
      {
        label: "Source URL",
        value: sp.sourceUrl || UNVERIFIED_TEXT,
        isUrl: Boolean(sp.sourceUrl),
      },
      { label: "Access Date", value: sp.accessDate || UNVERIFIED_TEXT },
      { label: "Reviewer", value: sp.reviewer || UNVERIFIED_TEXT },
      { label: "Record Status", value: sp.verificationStatus },
    ];

    return (
      <div className="space-y-6 animate-panel-enter">
        {(isMobileStandalone || (onBack && backLabel)) && (
          <div className="flex flex-wrap items-center gap-2.5">
            {onBack && backLabel && (
              <button
                type="button"
                onClick={onBack}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-sm font-bold text-[#040a07] inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>{backLabel}</span>
              </button>
            )}
            {isMobileStandalone && (
              <button
                type="button"
                onClick={() => onSelectSpecies(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#34d399]/28 bg-[#0b1a12] hover:bg-[#10261b] text-sm font-semibold text-[#ecfdf5] inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to Species List</span>
              </button>
            )}
          </div>
        )}

        {/* Section 1: Species Overview & Critical Medical Warning */}
        <section className="glass-panel-elevated rounded-2xl overflow-hidden">
          <div className="grid grid-cols-1 xl:grid-cols-12 items-stretch">
            <div className="xl:col-span-5 bg-[#07120c]/90 hex-scale-bg border-b xl:border-b-0 xl:border-r border-[#34d399]/16 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <SpeciesDossierHeroPhoto
                scientificName={sp.scientificName}
                commonName={sp.commonEnglishName}
                recordPhotoMeta={{
                  imageUrl: sp.imageUrl,
                  sourceUrl: sp.sourceUrl,
                  creatorAttribution: sp.creatorAttribution,
                  imageLicence: sp.imageLicence,
                  verificationStatus: sp.verificationStatus,
                }}
                onOpenLightbox={(photo) =>
                  setLightboxState({
                    photo,
                    commonName: sp.commonEnglishName,
                    scientificName: sp.scientificName,
                  })
                }
              />
            </div>

            <div className="xl:col-span-7 p-6 sm:p-7 space-y-5 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold">
                      <span
                        className={`px-3 py-1 rounded-lg border ${medBadge.badgeClass}`}
                      >
                        {medBadge.label}
                      </span>
                      {sp.family && (
                        <span className="px-3 py-1 rounded-lg border border-[#34d399]/24 bg-[#07120c] text-[#a7f3d0]">
                          Family {sp.family}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#ecfdf5]">
                      {sp.commonEnglishName}
                    </h2>
                    <p className="font-mono italic text-base sm:text-lg text-[#34d399]">
                      {sp.scientificName}
                    </p>
                  </div>

                  {medBadge.showBiteProtocol && onOpenSos && (
                    <button
                      type="button"
                      onClick={onOpenSos}
                      className="shrink-0 min-h-[44px] px-4 py-2 rounded-xl btn-sos-primary text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <span>Bite protocol</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {sp.venomWarning && (
                  <div
                    className={`rounded-xl p-4 sm:p-5 text-base leading-relaxed border ${
                      sp.medicalSignificance === "NON_VENOMOUS"
                        ? "bg-[#10b981]/12 border-[#34d399]/28 text-[#d1fae5]"
                        : "bg-[#ef4444]/14 border-[#ef4444]/38 text-[#fecaca]"
                    }`}
                  >
                    <p className="font-display text-lg font-bold mb-1">
                      {sp.medicalSignificance === "NON_VENOMOUS"
                        ? "Safety & Handling Note"
                        : "Venom & Clinical Warning"}
                    </p>
                    <p>{sp.venomWarning}</p>
                  </div>
                )}

                {sp.safetyGuidance && (
                  <div className="rounded-xl bg-[#f59e0b]/10 border border-[#f59e0b]/30 p-4 text-base text-[#fef3c7] leading-relaxed">
                    <span className="font-bold text-[#fbbf24]">
                      Field Safety Advice:{" "}
                    </span>
                    {sp.safetyGuidance}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Thematic Field Identification & Biology Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
              Appearance &amp; Key Field Marks
            </h3>
            <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
              {sp.appearance || UNVERIFIED_TEXT}
            </p>
            {sp.sizeRange && (
              <p className="text-sm sm:text-base text-[#a7f3d0] pt-2 border-t border-[#34d399]/14">
                <span className="font-semibold text-[#ecfdf5]">Typical size: </span>
                {sp.sizeRange}
              </p>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
              Habitat, Behaviour &amp; Diet
            </h3>
            <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
              {sp.habitat || UNVERIFIED_TEXT}
              {sp.behaviourSummary ? ` ${sp.behaviourSummary}` : ""}
            </p>
            {sp.food && (
              <p className="text-base text-[#a7f3d0] pt-2 border-t border-[#34d399]/14">
                <span className="font-semibold text-[#ecfdf5]">Primary diet: </span>
                {sp.food}
              </p>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
              Distribution &amp; Similar Look-alikes
            </h3>
            <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
              {sp.distribution || UNVERIFIED_TEXT}
            </p>
            {sp.lookAlikes && (
              <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/16 p-4 text-base text-[#fde68a]">
                <span className="font-semibold text-[#fbbf24]">
                  Possible look-alikes:{" "}
                </span>
                {sp.lookAlikes}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
              Conservation &amp; Taxonomic Summary
            </h3>
            <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
              <span className="font-semibold text-[#34d399]">Conservation status: </span>
              {sp.conservationStatus || UNVERIFIED_TEXT}
            </p>
            <p className="text-base text-[#ecfdf5]/80 leading-relaxed pt-2 border-t border-[#34d399]/14">
              <span className="font-semibold text-[#ecfdf5]">Taxonomic authority: </span>
              {sp.taxonomicAuthority || UNVERIFIED_TEXT}
            </p>
          </div>
        </section>

        {/* Section 3: Exact-Species Photograph Gallery */}
        <SpeciesPhotoGallerySection
          scientificName={sp.scientificName}
          commonName={sp.commonEnglishName}
          recordPhotoMeta={{
            imageUrl: sp.imageUrl,
            sourceUrl: sp.sourceUrl,
            creatorAttribution: sp.creatorAttribution,
            imageLicence: sp.imageLicence,
            verificationStatus: sp.verificationStatus,
          }}
          onOpenLightbox={(photo) =>
            setLightboxState({
              photo,
              commonName: sp.commonEnglishName,
              scientificName: sp.scientificName,
            })
          }
        />

        {/* Section 4: Linked Regional Names */}
        <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4">
          <div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5]">
              Regional Names Linked to{" "}
              <span className="font-mono italic font-normal text-[#34d399]">
                {sp.scientificName}
              </span>
            </h3>
            <p className="text-sm sm:text-base text-[#ecfdf5]/76 mt-1">
              Scoped strictly to language, state, and district — never generalized across India.
            </p>
          </div>

          {linkedRegionalNames.length === 0 ? (
            <p className="text-base text-[#ecfdf5]/65 italic">
              Not yet documented — no sourced regional names have been imported for this species yet.
            </p>
          ) : (
            <div className="divide-y divide-[#34d399]/12 border border-[#34d399]/18 rounded-xl overflow-hidden bg-[#07120c]/60">
              {linkedRegionalNames.map((rn) => (
                <div key={rn.id} className="p-4 sm:p-5 space-y-1.5">
                  <p className="font-semibold text-base sm:text-lg text-[#ecfdf5]">
                    {rn.regionalName}
                  </p>
                  <p className="text-sm text-[#a7f3d0]/88">
                    {rn.language} · {rn.state} · District:{" "}
                    {rn.district || UNVERIFIED_TEXT}
                  </p>
                  <p className="text-xs sm:text-sm text-[#fbbf24]">
                    {rn.verificationStatus} · Source: {rn.sourceTitle || UNVERIFIED_TEXT}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 5: Collapsible Taxonomic Record, Citations & Provenance Metadata */}
        <section className="glass-panel rounded-2xl overflow-hidden">
          <button
            type="button"
            aria-expanded={openProvenance}
            onClick={() => setOpenProvenance((v) => !v)}
            className="w-full min-h-[60px] px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#10261b]/55 transition-colors cursor-pointer"
          >
            <div>
              <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
                Taxonomic Record, Citations &amp; Provenance Metadata
              </h3>
              <p className="text-sm text-[#a7f3d0]/78 mt-0.5">
                Record {sp.id} · {sp.verificationStatus} · {fields.length} structured fields
              </p>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-[#34d399]">
              <span>{openProvenance ? "Hide" : "Expand"}</span>
              {openProvenance ? (
                <ChevronUp className="w-5 h-5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
          </button>

          {openProvenance && (
            <div className="px-6 pb-6 pt-2 border-t border-[#34d399]/16">
              <dl className="divide-y divide-[#34d399]/12">
                {fields.map((field) => (
                  <div
                    key={field.label}
                    className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4"
                  >
                    <dt className="sm:col-span-4 text-sm font-semibold text-[#a7f3d0]">
                      {field.label}
                    </dt>
                    <dd className="sm:col-span-8 text-base text-[#ecfdf5] break-words leading-relaxed">
                      {field.isUrl && field.value.startsWith("http") ? (
                        <a
                          href={field.value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#34d399] underline decoration-[#34d399]/40 inline-flex items-center gap-1.5 hover:text-[#ecfdf5]"
                        >
                          <span>{field.value}</span>
                          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        <span
                          className={
                            field.value === UNVERIFIED_TEXT
                              ? "text-[#ecfdf5]/55 italic"
                              : "text-[#ecfdf5]"
                          }
                        >
                          {field.value}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
      </div>
    );
  };

  const renderFieldGuideDossier = (
    fg: FieldGuideSpeciesRecord,
    isMobileStandalone: boolean
  ) => {
    const medBadge = getFieldGuideMedicalBadge(fg);
    const embeddedNotes = fieldGuideSubspecies.filter(
      (sub) => sub.parentSpeciesRecordId === fg.recordId
    );
    const linkedRegionalNames = regionalNames.filter(
      (rn) =>
        rn.scientificName.toLowerCase() === fg.scientificName.toLowerCase() ||
        rn.scientificName.toLowerCase() === fg.canonicalScientificName.toLowerCase()
    );

    const lengthSummary = [
      `Hatchling: ${formatDocField(fg.lengthHatchling)}`,
      `Adult: ${formatDocField(fg.lengthAdult)}`,
      `Maximum: ${formatDocField(fg.lengthMaximum)}`,
      fg.lengthNote ? fg.lengthNote : null,
    ]
      .filter(Boolean)
      .join(" · ");

    const fgFields: { label: string; value: string }[] = [
      { label: "Scientific Name", value: fg.scientificName },
      { label: "Family", value: fg.family },
      { label: "Name in Smith (1943)", value: formatDocField(fg.smith1943Name) },
      {
        label: "Appearance & Colour",
        value: formatDocField(fg.appearanceAndColour),
      },
      { label: "Body Patterns", value: formatDocField(fg.bodyPatterns) },
      { label: "Documented Length", value: lengthSummary || "Not yet documented" },
      { label: "Habitat", value: formatDocField(fg.habitat) },
      {
        label: "Geographical Distribution",
        value: formatDocField(fg.geographicalDistribution),
      },
      {
        label: "Activity & Behaviour",
        value: formatDocField(fg.activityAndBehaviour),
      },
      { label: "Food / Diet", value: formatDocField(fg.food) },
      {
        label: "Distinguishing Characteristics",
        value: formatDocField(fg.distinguishingCharacteristics),
      },
      {
        label: "Look-alikes (Book Section)",
        value: formatDocField(fg.lookAlikesMentionedInBook),
      },
      {
        label: "General Resemblance / Confusion (Separate)",
        value: formatDocField(fg.generalResemblanceOrConfusion),
      },
      {
        label: "Book Header Tag (Unverified for Live Sightings)",
        value: formatDocField(fg.bookVenomAndRarityTag),
      },
      {
        label: "Source Book & Page References",
        value: `${fg.bookTitle} · Account: Printed p. ${fg.accountPrintedPage} (PDF p. ${fg.accountPdfPage})${fg.platePrintedPages.length > 0 ? ` · Plates: Printed pp. ${fg.platePrintedPages.join(", ")} (PDF pp. ${fg.platePdfPages.join(", ")})` : " · Photo plate continues in subsequent segment (NOT DOCUMENTED yet)"} · Checklist #${fg.checklistNumber} (Printed p. ${fg.checklistPrintedPage}, PDF p. ${fg.checklistPdfPage})`,
      },
      {
        label: "Verification & Review Status",
        value: `${fg.verificationStatus} · Taxonomy Review: ${fg.taxonomyReviewStatus} · Expert Review: ${fg.expertReviewStatus}`,
      },
    ];

    const indepNotes = fg.independentSourceNotes ?? [];
    const additionalRefs = fg.additionalReferences ?? [];

    return (
      <div className="space-y-6 animate-panel-enter">
        {isMobileStandalone && (
          <button
            type="button"
            onClick={() => onSelectFieldGuideSpecies(null)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#34d399]/28 bg-[#0b1a12] hover:bg-[#10261b] text-sm font-semibold text-[#ecfdf5] inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Field Guide List</span>
          </button>
        )}

        {/* Section 1: Hero Photograph & Clinical / Safety Notice */}
        <section className="glass-panel-elevated rounded-2xl overflow-hidden">
          <div className="grid grid-cols-1 xl:grid-cols-12 items-stretch">
            <div className="xl:col-span-5 bg-[#07120c]/90 hex-scale-bg border-b xl:border-b-0 xl:border-r border-[#34d399]/16 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <SpeciesDossierHeroPhoto
                scientificName={fg.canonicalScientificName || fg.scientificName}
                commonName={fg.commonName}
                onOpenLightbox={(photo) =>
                  setLightboxState({
                    photo,
                    commonName: fg.commonName,
                    scientificName: fg.scientificName,
                  })
                }
              />
            </div>

            <div className="xl:col-span-7 p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold">
                    <span
                      className={`px-3 py-1 rounded-lg border ${medBadge.badgeClass}`}
                    >
                      {medBadge.label}
                    </span>
                    <span className="px-3 py-1 rounded-lg border border-[#34d399]/24 bg-[#07120c] text-[#a7f3d0]">
                      Family {fg.family}
                    </span>
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#ecfdf5]">
                    {fg.commonName}
                  </h2>
                  <p className="font-mono italic text-base sm:text-lg text-[#34d399]">
                    {fg.scientificName}
                  </p>
                  <p className="text-sm text-[#ecfdf5]/72">
                    Account Book p. {fg.accountPrintedPage} (PDF p. {fg.accountPdfPage}) · Checklist #{fg.checklistNumber}
                  </p>
                </div>

                {medBadge.showBiteProtocol && onOpenSos && (
                  <button
                    type="button"
                    onClick={onOpenSos}
                    className="shrink-0 min-h-[44px] px-4 py-2 rounded-xl btn-sos-primary text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>Bite protocol</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/38 p-4 sm:p-5 text-base text-[#fecaca] leading-relaxed">
                <span className="font-bold text-[#fca5a5] block mb-1">
                  Safety &amp; Verification Notice
                </span>
                {fg.safetyDisclaimer}
              </div>

              {fg.starterOverlap.hasStarterOverlap && (
                <div className="rounded-xl bg-[#f59e0b]/12 border border-[#f59e0b]/35 p-4 text-sm sm:text-base text-[#ecfdf5]/92 leading-relaxed">
                  <span className="font-semibold text-[#fbbf24]">
                    Curated Core Overlap Note:{" "}
                  </span>
                  {fg.starterOverlap.note}
                </div>
              )}

              {fg.uncertaintyFlags.length > 0 && (
                <div className="rounded-xl bg-[#07120c]/82 border border-[#f59e0b]/30 p-4 text-sm sm:text-base space-y-1.5">
                  <p className="font-semibold text-[#fbbf24]">
                    Source Uncertainty Flags (Needs Review)
                  </p>
                  {fg.uncertaintyFlags.map((flag) => (
                    <p key={`${flag.field}-${flag.note}`} className="text-[#ecfdf5]/84">
                      <span className="font-semibold text-[#ecfdf5]">
                        {flag.field}:{" "}
                      </span>
                      {flag.note}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 2: Thematic Field Identification & Natural History Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
              Appearance, Patterns &amp; Size
            </h3>
            <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
              {formatDocField(fg.appearanceAndColour)}
            </p>
            {fg.bodyPatterns && fg.bodyPatterns !== "NOT DOCUMENTED" && (
              <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
                <span className="font-semibold text-[#34d399]">Body patterns: </span>
                {formatDocField(fg.bodyPatterns)}
              </p>
            )}
            <p className="text-base text-[#a7f3d0] pt-2 border-t border-[#34d399]/14">
              <span className="font-semibold text-[#ecfdf5]">Documented lengths: </span>
              {lengthSummary || "Not yet documented"}
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
              Habitat, Behaviour &amp; Diet
            </h3>
            <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
              {formatDocField(fg.habitat)}
            </p>
            <p className="text-base text-[#ecfdf5]/86 leading-relaxed">
              <span className="font-semibold text-[#34d399]">Activity &amp; behaviour: </span>
              {formatDocField(fg.activityAndBehaviour)}
            </p>
            <p className="text-base text-[#a7f3d0] pt-2 border-t border-[#34d399]/14">
              <span className="font-semibold text-[#ecfdf5]">Diet: </span>
              {formatDocField(fg.food)}
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
              Distinguishing Marks &amp; Look-alikes
            </h3>
            <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
              {formatDocField(fg.distinguishingCharacteristics)}
            </p>
            {(fg.lookAlikesMentionedInBook || fg.generalResemblanceOrConfusion) && (
              <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/16 p-4 text-base text-[#fde68a] space-y-1">
                <p>
                  <span className="font-semibold text-[#fbbf24]">
                    Look-alikes (Book):{" "}
                  </span>
                  {formatDocField(fg.lookAlikesMentionedInBook)}
                </p>
                {fg.generalResemblanceOrConfusion &&
                  fg.generalResemblanceOrConfusion !== "NOT DOCUMENTED" && (
                    <p className="text-[#ecfdf5]/82">
                      <span className="font-semibold text-[#a7f3d0]">
                        Resemblance notes:{" "}
                      </span>
                      {formatDocField(fg.generalResemblanceOrConfusion)}
                    </p>
                  )}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
              Geographical Distribution &amp; Book Classification
            </h3>
            <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
              {formatDocField(fg.geographicalDistribution)}
            </p>
            <p className="text-base text-[#ecfdf5]/82 leading-relaxed pt-2 border-t border-[#34d399]/14">
              <span className="font-semibold text-[#34d399]">Book header tag: </span>
              {formatDocField(fg.bookVenomAndRarityTag)}
            </p>
          </div>
        </section>

        {/* Section 3: Exact-Species Photograph Gallery */}
        <SpeciesPhotoGallerySection
          scientificName={fg.canonicalScientificName || fg.scientificName}
          commonName={fg.commonName}
          onOpenLightbox={(photo) =>
            setLightboxState({
              photo,
              commonName: fg.commonName,
              scientificName: fg.scientificName,
            })
          }
        />

        {/* Section 4: Linked Regional Names */}
        {linkedRegionalNames.length > 0 && (
          <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5]">
              Linked Regional Names
            </h3>
            <div className="divide-y divide-[#34d399]/12 border border-[#34d399]/18 rounded-xl overflow-hidden bg-[#07120c]/60">
              {linkedRegionalNames.map((rn) => (
                <div key={rn.id} className="p-4 sm:p-5 space-y-1.5">
                  <p className="font-semibold text-base sm:text-lg text-[#ecfdf5]">
                    {rn.regionalName}
                  </p>
                  <p className="text-sm text-[#a7f3d0]/88">
                    {rn.language} · {rn.state} · District:{" "}
                    {rn.district || UNVERIFIED_TEXT}
                  </p>
                  <p className="text-xs sm:text-sm text-[#fbbf24]">
                    {rn.verificationStatus} · Source: {rn.sourceTitle || UNVERIFIED_TEXT}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 5: Collapsible Provenance, Independent Notes & Full Extracted Fields */}
        <section className="glass-panel rounded-2xl overflow-hidden">
          <button
            type="button"
            aria-expanded={openProvenance}
            onClick={() => setOpenProvenance((v) => !v)}
            className="w-full min-h-[60px] px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#10261b]/55 transition-colors cursor-pointer"
          >
            <div>
              <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
                Extracted Source Fields, Page Citations &amp; Provenance Metadata
              </h3>
              <p className="text-sm text-[#a7f3d0]/78 mt-0.5">
                {fg.recordId} · {fg.verificationStatus} · Book p. {fg.accountPrintedPage} / PDF p. {fg.accountPdfPage} · {fgFields.length} provenance rows
              </p>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-[#34d399]">
              <span>{openProvenance ? "Hide" : "Expand"}</span>
              {openProvenance ? (
                <ChevronUp className="w-5 h-5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
          </button>

          {openProvenance && (
            <div className="px-6 pb-6 pt-2 border-t border-[#34d399]/16 space-y-6">
              <dl className="divide-y divide-[#34d399]/12">
                {fgFields.map((field) => (
                  <div
                    key={field.label}
                    className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4"
                  >
                    <dt className="sm:col-span-4 text-sm font-semibold text-[#a7f3d0]">
                      {field.label}
                    </dt>
                    <dd className="sm:col-span-8 text-base break-words leading-relaxed">
                      <span
                        className={
                          field.value === "NOT DOCUMENTED" ||
                          field.value === "Not yet documented" ||
                          field.value === "Not documented in Part 1"
                            ? "text-[#ecfdf5]/55 italic text-sm sm:text-base"
                            : "text-[#ecfdf5]"
                        }
                      >
                        {field.value}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>

              {(indepNotes.length > 0 || additionalRefs.length > 0) && (
                <div className="space-y-4 pt-4 border-t border-[#34d399]/16">
                  <h4 className="font-display text-lg font-bold text-[#ecfdf5]">
                    Independent Cited Sources &amp; Separate Book References
                  </h4>
                  <p className="text-sm text-[#ecfdf5]/75 leading-relaxed">
                    Secondary authors, statutory notes, and front-matter references cited in the book are kept separate from the primary species account fields above.
                  </p>
                  {indepNotes.length > 0 && (
                    <div className="space-y-3">
                      {indepNotes.map((src, idx) => (
                        <div
                          key={`${src.citedSource}-${idx}`}
                          className="rounded-xl bg-[#07120c]/75 border border-[#34d399]/16 p-4 text-sm sm:text-base space-y-1"
                        >
                          <p className="font-semibold text-[#34d399]">
                            {src.citedSource} · Printed p. {src.printedPage} (PDF p.{" "}
                            {src.pdfPage})
                          </p>
                          <p className="text-[#ecfdf5]/85 leading-relaxed">{src.note}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {additionalRefs.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="text-sm font-semibold text-[#fbbf24]">
                        Additional Non-Account Book Pages:
                      </p>
                      {additionalRefs.map((ref, idx) => (
                        <div
                          key={`${ref.printedPage}-${idx}`}
                          className="rounded-xl bg-[#07120c]/60 border border-[#34d399]/14 p-3.5 text-sm sm:text-base text-[#ecfdf5]/84"
                        >
                          <span className="font-semibold text-[#34d399]">
                            Printed p. {ref.printedPage} (PDF p. {ref.pdfPage}):
                          </span>{" "}
                          {ref.note}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {embeddedNotes.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-[#34d399]/16">
                  <h4 className="font-display text-lg font-bold text-[#ecfdf5]">
                    Embedded Subspecies Note in Source Account
                  </h4>
                  {embeddedNotes.map((sub) => (
                    <div
                      key={sub.noteId}
                      className="rounded-xl bg-[#07120c]/80 border border-[#34d399]/20 p-4 space-y-2 text-sm sm:text-base"
                    >
                      <p className="font-semibold text-[#ecfdf5]">
                        {sub.commonName} (
                        <span className="font-mono italic text-[#34d399]">
                          {sub.scientificName}
                        </span>
                        ) · Printed p. {sub.printedPage} (PDF p. {sub.pdfPage})
                      </p>
                      <p className="text-[#ecfdf5]/85 leading-relaxed">
                        {sub.distinguishingCharacteristics}
                      </p>
                      <p className="text-[#ecfdf5]/80">
                        <span className="font-semibold text-[#ecfdf5]">
                          Distribution:{" "}
                        </span>
                        {sub.geographicalDistribution}
                      </p>
                      {(sub.independentSourceNotes ?? []).length > 0 && (
                        <div className="pt-1 space-y-1.5">
                          {(sub.independentSourceNotes ?? []).map((src, idx) => (
                            <p
                              key={`${src.citedSource}-${idx}`}
                              className="text-[#ecfdf5]/80"
                            >
                              <span className="font-semibold text-[#34d399]">
                                Independent source ({src.citedSource}, p.{" "}
                                {src.printedPage} / PDF p. {src.pdfPage}):
                              </span>{" "}
                              {src.note}
                            </p>
                          ))}
                        </div>
                      )}
                      <p className="text-xs sm:text-sm text-[#fbbf24]">
                        {sub.verificationStatus} · Taxonomy Review:{" "}
                        {sub.taxonomyReviewStatus} · Expert Review:{" "}
                        {sub.expertReviewStatus}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    );
  };

  return (
    <div className="space-y-7">
      {/* Header & Separate Collection Tabs */}
      <section className="space-y-4">
        <div className="space-y-2">
          <p className="si-kicker text-[#34d399]">
            Taxonomic Archive &amp; Regional Language Mapping
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#ecfdf5]">
            Species Directory &amp; Regional Names
          </h1>
          <p className="text-base sm:text-lg text-[#ecfdf5]/82 max-w-3xl leading-relaxed">
            Browse curated core Indian snake profiles ({species.length}), extracted Field Guide research accounts ({fieldGuideSpecies.length}), {checklistTaxa.length} Checklist taxa, and language-scoped regional names in strictly separate collections. Select any snake to open its dossier, venom warnings, and reference photographs.
          </p>
        </div>

        {/* Sub-tab Switcher (Strictly Separate Collections) */}
        <div
          className="flex flex-wrap sm:inline-flex gap-1.5 p-1.5 rounded-2xl bg-[#07120c]/90 border border-[#34d399]/18"
          role="tablist"
          aria-label="Directory collections"
        >
          {[
            {
              id: "species" as DirectorySubTab,
              label: `Curated Core (${species.length})`,
            },
            {
              id: "field_guide" as DirectorySubTab,
              label: `Field Guide Accounts (${fieldGuideSpecies.length})`,
            },
            {
              id: "checklist" as DirectorySubTab,
              label: `Checklist Taxa (${checklistTaxa.length})`,
            },
            {
              id: "regional" as DirectorySubTab,
              label: `Regional Names (${regionalNames.length})`,
            },
          ].map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSubTab(tab.id);
                  setFamilyFilter("all");
                }}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm sm:text-base font-semibold transition-all cursor-pointer whitespace-nowrap flex-1 sm:flex-initial ${
                  active
                    ? "bg-[#10b981] text-[#040a07] font-bold"
                    : "text-[#ecfdf5]/85 hover:bg-[#10261b] hover:text-[#ecfdf5]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Search & Filter Controls */}
      <section className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#34d399]/75 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                subTab === "species"
                  ? "Search common name, scientific name, habitat, or distribution..."
                  : subTab === "field_guide"
                    ? "Search Field Guide species, scientific name, family, or distribution..."
                    : subTab === "checklist"
                      ? "Search checklist #, scientific name, Smith (1943) name, common name, or family..."
                      : "Search regional name, language, state, district, or scientific species..."
              }
              aria-label="Search directory"
              className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5] placeholder:text-[#ecfdf5]/42"
            />
          </div>

          {subTab === "species" ? (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by curation status"
              className="min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5]"
            >
              <option value="all">All core records</option>
              <option value="verified">Curated &amp; verified</option>
              <option value="starter">Needs review</option>
            </select>
          ) : subTab === "field_guide" || subTab === "checklist" ? (
            <select
              value={familyFilter}
              onChange={(e) => setFamilyFilter(e.target.value)}
              aria-label="Filter by snake family"
              className="min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5]"
            >
              <option value="all">All Families</option>
              {(subTab === "field_guide"
                ? fieldGuideFamilies
                : checklistFamilies
              ).map((fam) => (
                <option key={fam} value={fam}>
                  {fam}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                aria-label="Filter regional names by state"
                className="min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5]"
              >
                <option value="all">All States / UTs</option>
                {INDIAN_STATES_AND_UTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                placeholder="Filter by district..."
                aria-label="Filter regional names by district"
                className="min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5] placeholder:text-[#ecfdf5]/42 sm:w-48"
              />
            </div>
          )}
        </div>

        {/* Language Quick Selector Bar (Regional Names Tab) */}
        {subTab === "regional" && (
          <div className="pt-3 border-t border-[#34d399]/14 space-y-2.5">
            <div className="flex items-center gap-2 text-sm text-[#a7f3d0]">
              <Languages className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
              <span>Filter by Indian Language (no unverified translations invented):</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLanguageFilter("all")}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  languageFilter === "all"
                    ? "bg-[#10b981] text-[#040a07]"
                    : "bg-[#07120c] border border-[#34d399]/20 text-[#ecfdf5]/85 hover:border-[#34d399]/40"
                }`}
              >
                All Languages
              </button>
              {availableLanguages.map((lang) => {
                const count = regionalNames.filter(
                  (r) => r.language.toLowerCase() === lang.toLowerCase()
                ).length;
                const active =
                  languageFilter.toLowerCase() === lang.toLowerCase();
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguageFilter(lang)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? "bg-[#10b981] text-[#040a07] font-bold"
                        : "bg-[#07120c] border border-[#34d399]/20 text-[#ecfdf5]/80 hover:border-[#34d399]/40"
                    }`}
                  >
                    {lang}
                    {count > 0 ? ` (${count})` : ""}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* TAB 1: STARTER SPECIES — Two-Panel Desktop Master-Detail, Stacked Mobile */}
      {subTab === "species" ? (
        filteredSpecies.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center space-y-2">
            <p className="font-display text-xl font-bold text-[#ecfdf5]">
              No matching species records found
            </p>
            <p className="text-base text-[#ecfdf5]/75">
              Try clearing your search filter or switching to the Field Guide tab.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Panel: Searchable Species Image Cards */}
            <div
              id="species-cards-list"
              tabIndex={0}
              aria-label="Scrollable curated species list"
              className={`species-pane-scroll species-list-scroll lg:col-span-5 space-y-3 forest-scroll lg:pr-1.5 ${
                selectedSpecies ? "hidden lg:block" : "block"
              }`}
            >
              <div className="sticky top-0 z-10 rounded-xl bg-[#07120c]/95 backdrop-blur-md border border-[#34d399]/20 px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm font-semibold text-[#a7f3d0]">
                <span>Curated Core ({filteredSpecies.length})</span>
                <span className="text-[#34d399]">Select for full dossier</span>
              </div>

              {filteredSpecies.map((sp) => {
                const isSelected = activeStarterDossier?.id === sp.id;
                const medBadge = getStarterMedicalBadge(sp);
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => onSelectSpecies(sp.id)}
                    className={`group forest-glass-card w-full text-left rounded-2xl p-4 flex items-center gap-4 cursor-pointer ${
                      isSelected
                        ? "glass-panel-elevated border-[#34d399]/60 emerald-glow"
                        : "glass-panel"
                    }`}
                  >
                    <SpeciesCardThumbnail
                      scientificName={sp.scientificName}
                      commonName={sp.commonEnglishName}
                      recordPhotoMeta={{
                        imageUrl: sp.imageUrl,
                        sourceUrl: sp.sourceUrl,
                        creatorAttribution: sp.creatorAttribution,
                        imageLicence: sp.imageLicence,
                        verificationStatus: sp.verificationStatus,
                      }}
                    />

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <span
                          className={`px-2 py-0.5 rounded-md border ${medBadge.badgeClass}`}
                        >
                          {medBadge.label}
                        </span>
                        {sp.family && (
                          <span className="text-[#a7f3d0]/80 truncate">
                            {sp.family}
                          </span>
                        )}
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="font-display text-lg font-bold text-[#ecfdf5] group-hover:text-[#34d399] transition-colors truncate">
                            {sp.commonEnglishName}
                          </h2>
                          <p className="font-mono text-sm italic text-[#34d399]/92 truncate">
                            {sp.scientificName}
                          </p>
                        </div>
                        <ArrowRight
                          className={`w-4 h-4 shrink-0 mt-1.5 transition-transform ${
                            isSelected
                              ? "text-[#34d399] translate-x-0.5"
                              : "text-[#ecfdf5]/45 group-hover:text-[#34d399] group-hover:translate-x-0.5"
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <p className="text-base text-[#ecfdf5]/80 line-clamp-2 pt-1.5 border-t border-[#34d399]/12 leading-relaxed">
                        {sp.appearance || sp.habitat || UNVERIFIED_TEXT}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Panel: Full Selected Species Photograph & Dossier */}
            <div
              id="species-dossier-panel"
              ref={starterDossierScrollRef}
              tabIndex={0}
              aria-label="Scrollable selected species dossier"
              className={`species-pane-scroll species-dossier-scroll lg:col-span-7 ${
                selectedSpecies ? "block" : "hidden lg:block"
              }`}
            >
              {activeStarterDossier ? (
                renderStarterDossier(activeStarterDossier, Boolean(selectedSpecies))
              ) : null}
            </div>
          </div>
        )
      ) : subTab === "field_guide" ? (
        /* TAB 2: FIELD GUIDE EXTRACTED RESEARCH RECORDS — Two-Panel Desktop Master-Detail */
        fieldGuideSpecies.length === 0 ? (
          <div className="glass-panel rounded-2xl border-dashed border-[#34d399]/28 p-8 text-center space-y-3">
            <BookOpen
              className="w-8 h-8 text-[#34d399] mx-auto"
              aria-hidden="true"
            />
            <p className="font-display text-xl font-bold text-[#ecfdf5]">
              No Field Guide research records imported yet
            </p>
            <p className="text-base text-[#ecfdf5]/75 max-w-lg mx-auto leading-relaxed">
              Extracted Field Guide records from <em>Snakes of India: The Field Guide</em> appear here once curated and loaded by an administrator.
            </p>
          </div>
        ) : filteredFieldGuide.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center space-y-2">
            <p className="font-display text-xl font-bold text-[#ecfdf5]">
              No matching Field Guide research records
            </p>
            <p className="text-base text-[#ecfdf5]/75">
              Try clearing your search or family filter.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-2xl bg-[#07120c]/85 border border-[#34d399]/18 p-4 sm:p-5 text-base text-[#ecfdf5]/88 leading-relaxed">
              <span className="font-semibold text-[#34d399]">
                Field Guide Research Collection (Separate from Curated Core &amp; Checklist):{" "}
              </span>
              All records below are marked{" "}
              <span className="font-mono font-semibold text-[#fbbf24]">
                SOURCE_EXTRACTED
              </span>{" "}
              with{" "}
              <span className="font-mono font-semibold text-[#fbbf24]">
                Taxonomy &amp; Expert Review: PENDING
              </span>
              . They do not alter the identification algorithm.
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Scrollable Image Cards */}
              <div
                id="species-cards-list"
                tabIndex={0}
                aria-label="Scrollable Field Guide species list"
                className={`species-pane-scroll species-list-scroll lg:col-span-5 space-y-3 forest-scroll lg:pr-1.5 ${
                  selectedFieldGuide ? "hidden lg:block" : "block"
                }`}
              >
                <div className="sticky top-0 z-10 rounded-xl bg-[#07120c]/95 backdrop-blur-md border border-[#34d399]/20 px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm font-semibold text-[#a7f3d0]">
                  <span>Field Guide Accounts ({filteredFieldGuide.length})</span>
                  <span className="text-[#34d399]">Book &amp; PDF verified</span>
                </div>

                {filteredFieldGuide.map((sp) => {
                  const isSelected = activeFieldGuideDossier?.id === sp.id;
                  const medBadge = getFieldGuideMedicalBadge(sp);
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => onSelectFieldGuideSpecies(sp.id)}
                      className={`group forest-glass-card w-full text-left rounded-2xl p-4 flex items-center gap-4 cursor-pointer ${
                        isSelected
                          ? "glass-panel-elevated border-[#34d399]/60 emerald-glow"
                          : "glass-panel"
                      }`}
                    >
                      <SpeciesCardThumbnail
                        scientificName={sp.canonicalScientificName || sp.scientificName}
                        commonName={sp.commonName}
                      />

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                          <span
                            className={`px-2 py-0.5 rounded-md border ${medBadge.badgeClass}`}
                          >
                            {medBadge.label}
                          </span>
                          <span className="text-[#a7f3d0]/82">
                            p. {sp.accountPrintedPage} / PDF {sp.accountPdfPage}
                          </span>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="font-display text-lg font-bold text-[#ecfdf5] group-hover:text-[#34d399] transition-colors truncate">
                              {sp.commonName}
                            </h2>
                            <p className="font-mono text-sm italic text-[#34d399]/92 truncate">
                              {sp.scientificName}
                            </p>
                          </div>
                          <ArrowRight
                            className={`w-4 h-4 shrink-0 mt-1.5 transition-transform ${
                              isSelected
                                ? "text-[#34d399] translate-x-0.5"
                                : "text-[#ecfdf5]/45 group-hover:text-[#34d399] group-hover:translate-x-0.5"
                            }`}
                            aria-hidden="true"
                          />
                        </div>

                        <p className="text-base text-[#ecfdf5]/80 line-clamp-2 pt-1.5 border-t border-[#34d399]/12 leading-relaxed">
                          {sp.family} · {formatDocField(sp.appearanceAndColour || sp.habitat)}
                        </p>

                        {sp.starterOverlap.hasStarterOverlap && (
                          <p className="text-xs font-semibold text-[#fca5a5] truncate">
                            Overlaps Curated Core: {sp.starterOverlap.matchedStarterScientificName}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Selected Field Guide Photograph & Dossier */}
              <div
                id="species-dossier-panel"
                ref={fieldGuideDossierScrollRef}
                tabIndex={0}
                aria-label="Scrollable Field Guide species dossier"
                className={`species-pane-scroll species-dossier-scroll lg:col-span-7 ${
                  selectedFieldGuide ? "block" : "hidden lg:block"
                }`}
              >
                {activeFieldGuideDossier
                  ? renderFieldGuideDossier(
                      activeFieldGuideDossier,
                      Boolean(selectedFieldGuide)
                    )
                  : null}
              </div>
            </div>
          </div>
        )
      ) : subTab === "checklist" ? (
        /* TAB 3: CHECKLIST TAXA (275 SEPARATE ENTRIES) */
        checklistTaxa.length === 0 ? (
          <div className="glass-panel rounded-2xl border-dashed border-[#34d399]/28 p-8 text-center space-y-3">
            <p className="font-display text-xl font-bold text-[#ecfdf5]">
              No Checklist taxa imported yet
            </p>
            <p className="text-base text-[#ecfdf5]/75 max-w-lg mx-auto leading-relaxed">
              All 275 Indian snake checklist taxa appear in this reference table once published by an administrator.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#07120c]/85 border border-[#34d399]/18 p-4 sm:p-5 text-sm sm:text-base text-[#ecfdf5]/88 leading-relaxed flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-[#34d399]">
                  Separate Checklist Collection ({filteredChecklist.length} of{" "}
                  {checklistTaxa.length} taxa shown):{" "}
                </span>
                Extracted from <em>Snakes of India: The Field Guide</em> (printed pp. 17–32 / PDF pp. 35–50). Kept strictly separate from detailed species accounts.
              </div>
              <span className="text-xs sm:text-sm text-[#fbbf24] font-semibold">
                SOURCE_EXTRACTED · Taxonomy &amp; Expert Review: PENDING
              </span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#34d399]/18 bg-[#07120c]/90 backdrop-blur-md">
              <table className="w-full text-left border-collapse text-sm sm:text-base">
                <thead>
                  <tr className="border-b border-[#34d399]/18 bg-[#0b1a12] text-xs sm:text-sm uppercase tracking-wider text-[#34d399]">
                    <th className="py-3.5 px-4 font-semibold">#</th>
                    <th className="py-3.5 px-4 font-semibold">Scientific Name</th>
                    <th className="py-3.5 px-4 font-semibold">Common Name</th>
                    <th className="py-3.5 px-4 font-semibold">Family</th>
                    <th className="py-3.5 px-4 font-semibold">Smith (1943)</th>
                    <th className="py-3.5 px-4 font-semibold">Pages (Book / PDF)</th>
                    <th className="py-3.5 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#34d399]/12">
                  {filteredChecklist.map((t) => (
                    <tr
                      key={t.checklistNumber}
                      className="hover:bg-[#10261b]/55 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-sm text-[#34d399]/85 tabular-nums">
                        {t.checklistNumber}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono italic font-medium text-[#ecfdf5] block">
                          {t.scientificName}
                        </span>
                        {t.subspecies.length > 0 && (
                          <span className="block text-xs sm:text-sm text-[#a7f3d0]/80 mt-0.5">
                            Subsp.: {t.subspecies.map((s) => s.scientificName).join("; ")}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#ecfdf5]/92">
                        {t.commonName}
                      </td>
                      <td className="py-3 px-4 text-sm text-[#ecfdf5]/80">
                        {t.family}
                      </td>
                      <td className="py-3 px-4 font-mono text-sm italic text-[#ecfdf5]/70">
                        {t.smith1943Name || "—"}
                      </td>
                      <td className="py-3 px-4 font-mono text-sm text-[#a7f3d0] whitespace-nowrap">
                        p. {t.printedPage} / PDF {t.pdfPage}
                      </td>
                      <td className="py-3 px-4 text-xs sm:text-sm whitespace-nowrap">
                        <span className="font-semibold text-[#34d399] block">
                          {t.verificationStatus}
                        </span>
                        <span className="text-[#fbbf24]">
                          Review: {t.taxonomyReviewStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        /* TAB 4: REGIONAL NAMES (Language + State + District Scoped, Zero Invented Translations) */
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#07120c]/85 border border-[#34d399]/18 p-4 sm:p-5 text-sm sm:text-base text-[#ecfdf5]/88 leading-relaxed flex items-start gap-3">
            <MapPin
              className="w-5 h-5 text-[#34d399] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <span className="font-semibold text-[#34d399]">
                Strict Regional Naming Rule:{" "}
              </span>
              One vernacular name can refer to completely different species across districts and languages in India. Every record must specify Language + State + District + Scientific Species + Source + Verification Status. Unsourced regional translations are never invented.
            </div>
          </div>

          {filteredRegionalNames.length === 0 ? (
            <div className="glass-panel rounded-2xl border-dashed border-[#34d399]/28 p-8 text-center space-y-3">
              <Languages
                className="w-8 h-8 text-[#34d399] mx-auto"
                aria-hidden="true"
              />
              <p className="font-display text-xl font-bold text-[#ecfdf5]">
                {regionalNames.length === 0
                  ? "No verified regional names loaded yet"
                  : `No regional name records match ${languageFilter !== "all" ? languageFilter : "your current filters"}`}
              </p>
              <p className="text-base text-[#ecfdf5]/75 max-w-lg mx-auto leading-relaxed">
                Snake Intelligence never invents Kannada, Hindi, Tamil, Telugu, Marathi, or other regional translations. Sourced regional names appear once reviewed by an administrator, or you can preview the schema using clearly labelled Demo Mode.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                {languageFilter !== "all" ||
                stateFilter !== "all" ||
                districtFilter.trim() !== "" ||
                query.trim() !== "" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLanguageFilter("all");
                      setStateFilter("all");
                      setDistrictFilter("");
                      setQuery("");
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#34d399]/30 bg-[#0b1a12] text-[#ecfdf5] text-sm font-semibold hover:bg-[#10261b] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                ) : null}
                {!demoMode && (
                  <button
                    type="button"
                    onClick={onEnableDemoMode}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#f59e0b]/40 bg-[#f59e0b]/12 text-[#fbbf24] text-sm font-semibold hover:bg-[#f59e0b]/20 cursor-pointer"
                  >
                    Preview Schema in Demo Mode
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#34d399]/18 bg-[#07120c]/90 backdrop-blur-md">
              <table className="w-full text-left border-collapse text-sm sm:text-base">
                <thead>
                  <tr className="border-b border-[#34d399]/18 bg-[#0b1a12] text-xs sm:text-sm uppercase tracking-wider text-[#34d399]">
                    <th className="py-3.5 px-4 font-semibold">Regional Name</th>
                    <th className="py-3.5 px-4 font-semibold">Language</th>
                    <th className="py-3.5 px-4 font-semibold">State / District</th>
                    <th className="py-3.5 px-4 font-semibold">Scientific Species</th>
                    <th className="py-3.5 px-4 font-semibold">Verification &amp; Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#34d399]/12">
                  {filteredRegionalNames.map((rn) => (
                    <tr
                      key={rn.id}
                      className="hover:bg-[#10261b]/55 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-semibold text-[#ecfdf5]">
                        {rn.regionalName}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-sm text-[#34d399]">
                        {rn.language}
                      </td>
                      <td className="py-3.5 px-4 text-sm text-[#ecfdf5]/88">
                        {rn.state}
                        {rn.district ? ` · ${rn.district}` : ""}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            const targetId =
                              rn.speciesId ||
                              species.find(
                                (s) =>
                                  s.scientificName.toLowerCase() ===
                                  rn.scientificName.toLowerCase()
                              )?.id ||
                              null;
                            if (targetId) {
                              setSubTab("species");
                              onSelectSpecies(targetId);
                            }
                          }}
                          className="font-mono text-sm italic text-[#34d399] underline decoration-[#34d399]/40 hover:text-[#ecfdf5] cursor-pointer text-left"
                        >
                          {rn.scientificName}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-sm text-[#ecfdf5]/78">
                        <span className="block text-xs sm:text-sm font-medium text-[#fbbf24]">
                          {rn.verificationStatus}
                        </span>
                        <span>{rn.sourceTitle || UNVERIFIED_TEXT}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Full-Resolution Species Photograph Lightbox */}
      <SpeciesPhotoLightbox
        photo={lightboxState?.photo ?? null}
        commonName={lightboxState?.commonName ?? ""}
        scientificName={lightboxState?.scientificName ?? ""}
        onClose={() => setLightboxState(null)}
      />
    </div>
  );
}
