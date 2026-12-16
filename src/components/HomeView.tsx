import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Compass,
  HeartPulse,
  Hospital,
  Languages,
  Leaf,
  Library,
  ShieldAlert,
} from "lucide-react";
import { AppRoute, FieldGuideSpeciesRecord, SpeciesRecord } from "../types";
import { ResilientImage, SnakeLogo } from "./BrandVisuals";
import { SpeciesCardThumbnail } from "./SpeciesMediaBlocks";
import { EducationalFactItem, SnakeFactCard } from "./SnakeFactCard";
import heroForestImg from "../assets/images/hero_indian_forest_1797159629905.jpg";
import habitatImg from "../assets/images/conservation_habitat_1797159630227.jpg";
import type { RecentlyExploredItem } from "../App";

interface HomeViewProps {
  onNavigate: (route: AppRoute, subContext?: string) => void;
  starterSpeciesCount: number;
  fieldGuideSpeciesCount: number;
  checklistTaxaCount: number;
  regionalNameCount: number;
  starterSpecies: SpeciesRecord[];
  fieldGuideSpecies: FieldGuideSpeciesRecord[];
  recentlyExplored: RecentlyExploredItem[];
  onOpenRecentSpecies: (item: RecentlyExploredItem) => void;
  demoMode: boolean;
  onToggleDemoMode: () => void;
}

const FEATURED_SNAKE_FACTS: EducationalFactItem[] = [
  {
    id: "fact-krait-night",
    category: "Nocturnal Safety & Look-Alikes",
    title: "Common Krait bites often feel nearly painless at night",
    body: "The Common Krait (Bungarus caeruleus) is strictly nocturnal and frequently enters rural bedrooms and compounds in search of warmth or prey. Unlike viper bites, krait bites may cause minimal initial pain or swelling while potent neurotoxins gradually affect breathing.",
    whyItMatters:
      "Never judge a night-time bite by pain alone, and never confuse a glossy dark krait with a harmless Common Wolf Snake. Sleeping off the floor with a tucked mosquito net and seeking immediate hospital assessment for any suspected bite saves lives.",
    sourceLabel: "NCDC India & WHO — Snakebite Envenoming",
    sourceUrl:
      "https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf",
    imageMode: "species",
    scientificName: "Bungarus caeruleus",
    commonName: "Common Krait",
    speciesId: "sp-bungarus-caeruleus",
    actionLabel: "View Krait Dossier",
  },
  {
    id: "fact-hump-nosed",
    category: "Regional Antivenom Limits",
    title: "Not every venomous Indian snake is covered by standard Big Four antivenom",
    body: "The Hump-nosed Pit Viper (Hypnale hypnale) inhabits leaf litter and coffee, rubber, and cardamom plantations in the Western Ghats and coastal southwest India. Although medically important, its venom is not neutralised by India's standard Big Four polyvalent antivenom.",
    whyItMatters:
      "Hospital physicians manage Hump-nosed Pit Viper bites through urgent clinical observation for local blistering, blood-clotting disorders, and kidney injury. Wearing boots and gloves while clearing plantation leaf litter sharply cuts accidental bites.",
    sourceLabel: "NCDC India — Medically Important Snakes",
    sourceUrl:
      "https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf",
    imageMode: "species",
    scientificName: "Hypnale hypnale",
    commonName: "Hump-nosed Pit Viper",
    speciesId: "sp-hypnale-hypnale",
    actionLabel: "View Pit Viper Dossier",
  },
  {
    id: "fact-rat-snake-coexistence",
    category: "Ecological Role & Look-Alikes",
    title: "Indian Rat Snakes control farm rodents—and often look like cobras",
    body: "The non-venomous Indian Rat Snake (Ptyas mucosa) feeds heavily on agricultural rodents and can grow over 2 metres long. When cornered it inflates its throat vertically and growls, yet it lacks a cobra's wide horizontal hood and shows dark vertical bars on its lip scales.",
    whyItMatters:
      "Chasing or killing large farm snakes triggers defensive bites and removes valuable natural rodent predators. Keeping grain storage sealed and giving wild snakes an unobstructed exit protects harvests and reduces encounters.",
    sourceLabel: "ZSI Fauna of India & Save The Snakes",
    sourceUrl: "https://savethesnakes.org/conservation/",
    imageMode: "editorial",
    imageSrc: habitatImg,
    imageAlt: "Indian forest margin and agricultural edge habitat",
    speciesId: "sp-ptyas-mucosa",
    actionLabel: "View Rat Snake Dossier",
  },
];

export function HomeView({
  onNavigate,
  starterSpeciesCount,
  fieldGuideSpeciesCount,
  checklistTaxaCount,
  regionalNameCount,
  starterSpecies,
  fieldGuideSpecies,
  recentlyExplored,
  onOpenRecentSpecies,
  demoMode,
  onToggleDemoMode,
}: HomeViewProps) {
  const modules = [
    {
      title: "Species Directory",
      kicker: `${starterSpeciesCount} core · ${fieldGuideSpeciesCount} Field Guide · ${checklistTaxaCount} checklist`,
      description:
        "Browse searchable species dossiers with medical warnings, field appearance notes, photographs, and source citations.",
      icon: BookOpen,
      route: "directory" as AppRoute,
      context: "species",
    },
    {
      title: "Regional Names",
      kicker: `${regionalNameCount} scoped regional entries`,
      description:
        "Filter vernacular snake names strictly by language, state, district, scientific species, and verification source.",
      icon: Languages,
      route: "directory" as AppRoute,
      context: "regional",
    },
    {
      title: "Hospitals & Emergency",
      kicker: "Hospital directory & external map search",
      description:
        "Locate nearby emergency hospitals, view verified capability cards, directions, and antivenom reference records.",
      icon: Hospital,
      route: "hospitals" as AppRoute,
      context: undefined,
    },
    {
      title: "Safety & FAQs",
      kicker: "WHO & NCDC public guidance",
      description:
        "Clear Do and Don't guidance, myth-busting answers, and separate official reference links for clinicians.",
      icon: ShieldAlert,
      route: "safety" as AppRoute,
      context: undefined,
    },
    {
      title: "Snake Health",
      kicker: "Wildlife biology & veterinary review",
      description:
        "Educational wildlife sections for food, shelter, behaviour, and diseases — separate from human bite care.",
      icon: HeartPulse,
      route: "health" as AppRoute,
      context: "health",
    },
    {
      title: "Conservation & Discovery",
      kicker: "Coexistence & sourced research",
      description:
        "Habitat stewardship, coexistence habits, and evidence-gated research slots for new discoveries and protected taxa.",
      icon: Leaf,
      route: "health" as AppRoute,
      context: "conservation",
    },
  ];

  // Use real explored records first; if none visited in this session yet, display real records from loaded database
  const displayExplored: {
    items: RecentlyExploredItem[];
    isSessionHistory: boolean;
  } =
    recentlyExplored.length > 0
      ? { items: recentlyExplored, isSessionHistory: true }
      : {
          items: [
            ...starterSpecies.slice(0, 2).map((sp) => ({
              id: sp.id,
              collection: "starter" as const,
              commonName: sp.commonEnglishName,
              scientificName: sp.scientificName,
              status: sp.family ? `${sp.family} · Core` : sp.verificationStatus,
            })),
            ...fieldGuideSpecies.slice(0, 2).map((fg) => ({
              id: fg.id,
              collection: "field_guide" as const,
              commonName: fg.commonName,
              scientificName: fg.scientificName,
              status: `Book p. ${fg.accountPrintedPage} · Field Guide`,
            })),
          ],
          isSessionHistory: false,
        };

  return (
    <div className="space-y-12">
      {/* Cinematic Forest Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-[#34d399]/24 bg-[#07120c] shadow-[0_24px_70px_rgba(0,0,0,0.6)]">
        <div className="absolute inset-0">
          <ResilientImage
            src={heroForestImg}
            alt="Misty Western Ghats forest canopy in India"
            className="w-full h-full object-cover object-center opacity-55"
            fallbackTitle="Indian Forest Canopy"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(105deg, rgba(4, 10, 7, 0.96) 0%, rgba(7, 18, 12, 0.88) 46%, rgba(11, 26, 18, 0.56) 78%, rgba(4, 10, 7, 0.84) 100%)",
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 hex-scale-bg opacity-65"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 p-6 sm:p-10 lg:p-12 grid lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-5">
            <div className="flex items-center gap-3">
              <SnakeLogo className="w-10 h-10 shrink-0" tone="emerald" />
              <p className="si-kicker">
                India Wildlife Intelligence · Safety &amp; Sighting Platform
              </p>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.06] snake-shimmer">
              Snake Intelligence
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-[#ecfdf5]/90 max-w-2xl">
              A safety-first platform for safe-distance snake identification support, regional language records, verified emergency hospitals, and sourced Indian herpetology dossiers.
            </p>

            {/* Primary Hero CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate("identify")}
                className="min-h-[52px] px-6 py-3 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] font-bold text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer whitespace-nowrap emerald-glow"
              >
                <Compass className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Identify a Snake</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("sos")}
                className="min-h-[52px] px-6 py-3 rounded-xl bg-[#ef4444] hover:bg-[#dc2626] text-white font-bold text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer whitespace-nowrap sos-glow"
              >
                <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>SOS Emergency (112)</span>
              </button>
            </div>

            <p className="text-base text-[#ecfdf5]/85 leading-relaxed max-w-xl">
              If bitten or suspected of a snakebite, go to an emergency hospital or call 112 immediately. Never approach, handle, or delay care for app identification.
            </p>
          </div>

          {/* Research Collection Indicators (Right Glass Card) */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl bg-[#040a07]/80 backdrop-blur-xl border border-[#34d399]/22 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#34d399]/16 pb-3 gap-2">
                <span className="text-sm font-semibold text-[#34d399]">
                  Loaded Research Archive
                </span>
                <span className="text-xs font-semibold text-[#fbbf24]">
                  Review-Tracked
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 tabular-nums">
                <button
                  type="button"
                  onClick={() => onNavigate("directory", "species")}
                  className="text-left rounded-xl bg-[#0b1a12]/85 border border-[#34d399]/16 hover:border-[#34d399]/42 p-3.5 transition-colors cursor-pointer"
                >
                  <p className="font-mono text-2xl font-bold text-[#ecfdf5]">
                    {starterSpeciesCount}
                  </p>
                  <p className="text-sm text-[#ecfdf5]/82 mt-1 leading-snug">
                    Curated Core Species
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("directory", "field_guide")}
                  className="text-left rounded-xl bg-[#0b1a12]/85 border border-[#34d399]/16 hover:border-[#34d399]/42 p-3.5 transition-colors cursor-pointer"
                >
                  <p className="font-mono text-2xl font-bold text-[#34d399]">
                    {fieldGuideSpeciesCount}
                  </p>
                  <p className="text-sm text-[#ecfdf5]/82 mt-1 leading-snug">
                    Field Guide Accounts
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("directory", "checklist")}
                  className="text-left rounded-xl bg-[#0b1a12]/85 border border-[#34d399]/16 hover:border-[#34d399]/42 p-3.5 transition-colors cursor-pointer"
                >
                  <p className="font-mono text-2xl font-bold text-[#ecfdf5]">
                    {checklistTaxaCount}
                  </p>
                  <p className="text-sm text-[#ecfdf5]/82 mt-1 leading-snug">
                    Checklist Taxa
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("directory", "regional")}
                  className="text-left rounded-xl bg-[#0b1a12]/85 border border-[#34d399]/16 hover:border-[#34d399]/42 p-3.5 transition-colors cursor-pointer"
                >
                  <p className="font-mono text-2xl font-bold text-[#ecfdf5]">
                    {regionalNameCount}
                  </p>
                  <p className="text-sm text-[#ecfdf5]/82 mt-1 leading-snug">
                    Regional Names
                  </p>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recently Explored Species */}
      <section aria-labelledby="recent-species-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="si-kicker">
              {displayExplored.isSessionHistory
                ? "Session History · Quick Reopen"
                : "Archive Dossiers · Ready to Explore"}
            </p>
            <h2
              id="recent-species-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5] mt-1"
            >
              {displayExplored.isSessionHistory
                ? "Recently Explored Species"
                : "Explore Loaded Species Records"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("directory", "species")}
            className="self-start sm:self-auto text-sm font-semibold text-[#34d399] hover:text-[#ecfdf5] inline-flex items-center gap-1.5 cursor-pointer min-h-[40px]"
          >
            <span>Open Full Species Directory</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {displayExplored.items.map((item) => (
            <button
              key={`${item.collection}-${item.id}`}
              type="button"
              onClick={() => onOpenRecentSpecies(item)}
              className="group forest-glass-card text-left glass-panel rounded-2xl p-4 flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-3.5">
                <SpeciesCardThumbnail
                  scientificName={item.scientificName}
                  commonName={item.commonName}
                  variant="wide"
                />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#fbbf24]">
                    {item.collection === "field_guide"
                      ? "Field Guide Research"
                      : "Curated Core"}
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#ecfdf5] group-hover:text-[#34d399] transition-colors line-clamp-1">
                    {item.commonName}
                  </h3>
                  <p className="font-mono text-sm italic text-[#a7f3d0]/88 line-clamp-1">
                    {item.scientificName}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#34d399]/14 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#ecfdf5]/75 truncate">
                  {item.status}
                </span>
                <ArrowRight
                  className="w-4 h-4 text-[#34d399] shrink-0 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Educational Snake Facts Section */}
      <section aria-labelledby="facts-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="si-kicker">Sourced Wildlife Education</p>
            <h2
              id="facts-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5] mt-1"
            >
              Essential Snake Facts &amp; Field Awareness
            </h2>
            <p className="text-base text-[#ecfdf5]/82 mt-1 max-w-2xl">
              Verified biology and coexistence facts grounded in NCDC India, WHO Snakebite Envenoming, and herpetological field guides.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("safety")}
            className="self-start sm:self-auto text-sm font-semibold text-[#34d399] hover:text-[#ecfdf5] inline-flex items-center gap-1.5 cursor-pointer min-h-[40px]"
          >
            <span>Explore Safety &amp; Myth FAQs</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {FEATURED_SNAKE_FACTS.map((fact) => (
            <SnakeFactCard
              key={fact.id}
              fact={fact}
              onOpenSpecies={(speciesId) => {
                onOpenRecentSpecies({
                  id: speciesId,
                  collection: "starter",
                  commonName: fact.commonName || fact.title,
                  scientificName: fact.scientificName || "",
                  status: "VERIFIED",
                });
              }}
            />
          ))}
        </div>
      </section>

      {/* Core Modules Grid */}
      <section aria-labelledby="modules-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="si-kicker">Platform Capabilities</p>
            <h2
              id="modules-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5] mt-1"
            >
              Explore Modules
            </h2>
            <p className="text-base text-[#ecfdf5]/82 mt-1">
              Every module preserves source provenance, separate collections, and clear verification status.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleDemoMode}
            className={`self-start sm:self-auto min-h-[42px] px-4 py-2 rounded-xl border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              demoMode
                ? "border-[#f59e0b]/50 bg-[#f59e0b]/15 text-[#fbbf24]"
                : "border-[#34d399]/28 bg-[#0b1a12]/80 text-[#ecfdf5] hover:border-[#34d399]/50"
            }`}
          >
            {demoMode ? "Demo Mode: Active (Switch Off)" : "Try Demo Sample Mode"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                type="button"
                onClick={() => onNavigate(mod.route, mod.context)}
                className="group forest-glass-card text-left glass-panel rounded-2xl p-6 flex flex-col justify-between gap-5 cursor-pointer"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="w-11 h-11 rounded-xl bg-[#10b981]/14 border border-[#34d399]/25 text-[#34d399] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <ArrowRight
                      className="w-4 h-4 text-[#ecfdf5]/50 group-hover:translate-x-1 group-hover:text-[#34d399] transition-all"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#34d399]">
                      {mod.kicker}
                    </p>
                    <h3 className="font-display text-xl font-bold text-[#ecfdf5] mt-1">
                      {mod.title}
                    </h3>
                  </div>
                  <p className="text-base text-[#ecfdf5]/82 leading-relaxed">
                    {mod.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Sources & Methodology Banner */}
      <section className="glass-panel-elevated rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2.5 max-w-3xl">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#34d399]">
            <Library className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Evidence Standards &amp; Institutional Sources</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
            Transparent citations, medical boundaries &amp; scope documentation
          </h2>
          <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
            Review all 12 wildlife, herpetological, and public-health references, data limitations, and source verification rules used across Snake Intelligence.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("sources")}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Open Source Library
          </button>
          <button
            type="button"
            onClick={() => onNavigate("readme")}
            className="min-h-[46px] px-5 py-2.5 rounded-xl border border-[#34d399]/32 bg-[#07120c]/75 text-[#ecfdf5] text-sm font-semibold hover:bg-[#10261b] transition-colors cursor-pointer whitespace-nowrap"
          >
            Prototype Scope &amp; Help
          </button>
        </div>
      </section>
    </div>
  );
}
