import React, { useState } from "react";
import {
  AlertTriangle,
  ExternalLink,
  HeartPulse,
  Leaf,
  Lightbulb,
  ShieldCheck,
} from "lucide-react";
import { ResilientImage } from "./BrandVisuals";
import habitatImg from "../assets/images/conservation_habitat_1797159630227.jpg";
import fieldGuideImg from "../assets/images/wildlife_field_guide_1797159630668.jpg";

interface HealthConservationViewProps {
  initialSection?: "health" | "conservation";
  onOpenSos: () => void;
  onOpenSources: () => void;
}

export function HealthConservationView({
  initialSection = "health",
  onOpenSos,
  onOpenSources,
}: HealthConservationViewProps) {
  const [activeTab, setActiveTab] = useState<
    "ecology" | "veterinary" | "conservation"
  >(initialSection === "conservation" ? "conservation" : "ecology");

  React.useEffect(() => {
    if (initialSection === "conservation") {
      setActiveTab("conservation");
    } else if (initialSection === "health") {
      setActiveTab("veterinary");
    }
  }, [initialSection]);

  return (
    <div className="space-y-8">
      {/* Critical Distinction Banner: Snake Wildlife Care vs Human Snakebite Care */}
      <section className="glass-panel-sos rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="w-5 h-5 text-[#f87171] shrink-0 mt-1"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-display text-base sm:text-lg font-bold text-[#fecaca]">
              Wildlife Biology &amp; Veterinary Information — Not Human Medical Care
            </p>
            <p className="text-base text-[#ecfdf5]/90 leading-relaxed">
              This section covers snake ecology, wildlife health, and conservation. If a human has been bitten or suspected of being bitten, open SOS immediately and go to a hospital. Never attempt to handle or medicate a wild snake.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSos}
          className="shrink-0 whitespace-nowrap min-h-[44px] px-4 py-2.5 rounded-xl bg-[#ef4444] hover:bg-[#dc2626] text-white text-sm font-bold cursor-pointer sos-glow"
        >
          Human Bite? Open SOS
        </button>
      </section>

      {/* Header & Tabs */}
      <section className="space-y-4">
        <div>
          <p className="si-kicker">
            Natural History · Wildlife Veterinary Care · Conservation
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#ecfdf5] mt-1">
            Snake Health, Ecology &amp; Conservation
          </h1>
          <p className="text-base text-[#ecfdf5]/84 mt-2 max-w-2xl leading-relaxed">
            Educational wildlife cards covering food, habitat, behaviour, veterinary disease review boundaries, and strictly sourced research slots for conservation and discoveries.
          </p>
        </div>

        <div
          className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#07120c]/90 border border-[#34d399]/18"
          role="tablist"
          aria-label="Snake knowledge sections"
        >
          {[
            { id: "ecology", label: "Food, Habitat & Behaviour" },
            { id: "veterinary", label: "Snake Veterinary Health" },
            { id: "conservation", label: "Conservation & Discoveries" },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  setActiveTab(
                    tab.id as "ecology" | "veterinary" | "conservation"
                  )
                }
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[#10b981] text-[#040a07] font-bold"
                    : "text-[#ecfdf5]/84 hover:bg-[#10261b] hover:text-[#ecfdf5]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {activeTab === "ecology" && (
        <div className="space-y-6 animate-panel-enter">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#34d399]/20 min-h-[260px] bg-[#040a07]">
              <ResilientImage
                src={habitatImg}
                alt="Indian forest edge and freshwater marsh habitat with bamboo and ferns"
                fallbackTitle="Indian Snake Habitats"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 glass-panel-elevated rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-3.5">
                <p className="si-kicker">Ecological Principles · Coexistence</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5]">
                  Why Snakes Enter Human-Dominated Landscapes
                </h2>
                <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
                  Snakes are wild predators seeking cool shelter, water, and natural prey such as rodents or frogs. Moving leaf litter with tools rather than bare hands, sealing gaps under exterior doors, storing grain off the ground, and carrying a bright torch outdoors at night reduce accidental encounters without harming wildlife.
                </p>
                <div className="rounded-xl bg-[#040a07]/70 border border-[#34d399]/20 p-4 space-y-1">
                  <p className="font-display text-sm font-bold text-[#fbbf24] flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Why this matters</span>
                  </p>
                  <p className="text-base text-[#ecfdf5]/86 leading-relaxed">
                    Removing clutter and rodent shelter around yards removes the attractant—meaning fewer sudden surprises near doorways and verandas.
                  </p>
                </div>
              </div>
              <p className="text-sm text-[#ecfdf5]/78 pt-3 border-t border-[#34d399]/14">
                Reference to review:{" "}
                <a
                  href="https://savethesnakes.org/conservation/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#34d399] font-medium underline decoration-[#34d399]/40 inline-flex items-center gap-1 hover:text-[#ecfdf5]"
                >
                  <span>Save The Snakes — Conservation</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                title: "Food & Trophic Role",
                status: "Ecosystem Balance",
                body: "Different snake families feed on varied wild prey—including agricultural rodents, amphibians, lizards, fish, and occasionally other snakes.",
                whyItMatters:
                  "Snakes act as silent natural pest-control allies around farms and wetlands, helping limit crop loss and rodent-borne disease.",
              },
              {
                title: "Habitat & Shelter",
                status: "Coexistence & Landscape Notes",
                body: "Indian snake habitats span wetlands, forests, dry scrub, rocky hills, and agricultural margins. Woodpiles, brick stacks, and tall grass provide cool daytime cover.",
                whyItMatters:
                  "Knowing snakes seek cool dark crevices explains why inspecting footwear, shaking out stacked materials with a stick, and trimming grass around walkways protects hands and feet.",
              },
              {
                title: "Defensive Behaviour",
                status: "Safety-First Interpretation",
                body: "Most wild snakes prefer to slip away unseen. Defensive displays—coiling, loudly hissing, hooding, or striking—occur when a snake feels startled or cornered.",
                whyItMatters:
                  "Stepping calmly back to give an animal an escape path protects both people and the snake far better than trying to drive or capture it.",
              },
            ].map((card) => (
              <article
                key={card.title}
                className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-[#fbbf24]">
                    {card.status}
                  </p>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5]">
                    {card.title}
                  </h3>
                  <p className="text-base text-[#ecfdf5]/86 leading-relaxed">
                    {card.body}
                  </p>
                </div>
                <div className="rounded-xl bg-[#040a07]/70 border border-[#34d399]/18 p-4 space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#34d399]">
                    Why this matters
                  </p>
                  <p className="text-sm text-[#ecfdf5]/82 leading-relaxed">
                    {card.whyItMatters}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {activeTab === "veterinary" && (
        <div className="space-y-6 animate-panel-enter">
          <div className="glass-panel-elevated rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <HeartPulse
                className="w-6 h-6 text-[#34d399] shrink-0 mt-1"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#fbbf24]">
                  For Veterinary Review · Do Not Handle or Medicate Wild Snakes
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5]">
                  Snake Veterinary Diseases &amp; Wildlife Care
                </h2>
                <p className="text-base text-[#ecfdf5]/86 leading-relaxed max-w-3xl">
                  Wildlife disease and clinical veterinary treatment information must only be published with verified veterinary literature sources and formal veterinary review. Members of the public must never attempt to catch, inspect, treat, or administer medication to a wild or injured snake.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <div className="rounded-2xl bg-[#07120c]/88 border border-[#34d399]/20 p-6 space-y-3">
                <p className="font-display text-lg font-bold text-[#34d399]">
                  If you encounter an injured or trapped wild snake
                </p>
                <ul className="space-y-2.5 text-base text-[#ecfdf5]/88 list-disc pl-5 leading-relaxed">
                  <li>Keep people, children, and pets at a safe distance.</li>
                  <li>
                    Do not pull a snake out of netting, glue traps, or drains yourself.
                  </li>
                  <li>
                    Contact your State Forest Department wildlife helpline or an authorised wildlife veterinarian / rehabilitation centre.
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl bg-[#07120c]/88 border border-[#f59e0b]/28 p-6 space-y-3">
                <p className="text-base font-bold text-[#fbbf24]">
                  Veterinary Pathology &amp; Care Entries — Pending Review
                </p>
                <p className="text-base text-[#ecfdf5]/82 leading-relaxed">
                  Disease monographs, diagnostic criteria, and wildlife-vet care summaries are intentionally withheld until reviewed by a licensed reptile veterinarian with peer-reviewed citations and access dates.
                </p>
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-base text-[#ecfdf5]/88">
            <div className="flex items-center gap-2.5">
              <ShieldCheck
                className="w-5 h-5 text-[#34d399] shrink-0"
                aria-hidden="true"
              />
              <span>
                Human snakebite emergency care is completely separate from wildlife veterinary care.
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenSos}
              className="font-bold text-[#fca5a5] underline hover:text-white cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              Go to Human SOS Emergency
            </button>
          </div>
        </div>
      )}

      {activeTab === "conservation" && (
        <div className="space-y-6 animate-panel-enter">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#34d399]/20 min-h-[240px] bg-[#040a07]">
              <ResilientImage
                src={fieldGuideImg}
                alt="Archival botanical and scale study notebook with brass magnifying glass"
                fallbackTitle="Sourced Research Archive"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 glass-panel-elevated rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#34d399]">
                  <Leaf className="w-4 h-4" aria-hidden="true" />
                  <span>Sourced Conservation &amp; Discovery Editorial Queue</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5]">
                  Evidence-Only Publication Standard
                </h2>
                <p className="text-base text-[#ecfdf5]/86 leading-relaxed">
                  Every newly described species announcement, endangered species listing, and extinct species assessment requires an explicit primary source, URL, and publication or access date before appearing here.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onOpenSources}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold cursor-pointer whitespace-nowrap"
                >
                  Open Source Library
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                label: "Newly Described Species & Discoveries",
                stateTitle: "Research pending primary citation",
                detail:
                  "Awaiting peer-reviewed taxonomic descriptions (e.g., Zootaxa / Zoological Survey of India publications) with DOI and access date.",
              },
              {
                label: "Endangered & Protected Species",
                stateTitle: "Research pending primary citation",
                detail:
                  "Awaiting verified IUCN Red List assessments and Wildlife (Protection) Act, India schedule citations with review date.",
              },
              {
                label: "Extinct & Unconfirmed Taxa Records",
                stateTitle: "Research pending primary citation",
                detail:
                  "Awaiting verified global or regional extinction assessments with primary literature citations and access date.",
              },
              {
                label: "Legal Protection Across India",
                stateTitle: "Wildlife (Protection) Act, 1972 Coverage",
                detail:
                  "Most wild Indian snakes—including cobras, pythons, kraits, rat snakes, and vipers—are legally protected wildlife; harming, capturing, or trading wild snakes without authorisation is prohibited.",
              },
            ].map((slot) => (
              <article
                key={slot.label}
                className="glass-panel rounded-2xl p-6 space-y-3"
              >
                <p className="text-sm font-semibold text-[#fbbf24]">
                  {slot.label}
                </p>
                <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
                  {slot.stateTitle}
                </h3>
                <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
                  {slot.detail}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
