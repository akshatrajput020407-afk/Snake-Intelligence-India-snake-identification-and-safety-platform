import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Lightbulb,
  Stethoscope,
  XCircle,
} from "lucide-react";
import {
  MYTH_BUSTING_FAQS,
  SAFETY_DONT_ITEMS,
  SAFETY_DO_ITEMS,
} from "../data/starterData";

interface SafetyFaqsViewProps {
  onOpenSos: () => void;
}

const EDUCATIONAL_SAFETY_CARDS = [
  {
    id: "card-golden-hour",
    category: "Emergency Response Priority",
    title: "Hospital transport always comes before identifying the snake",
    body: "Chasing, trapping, or killing a snake wastes precious time and is a major cause of second snakebites. Indian emergency teams diagnose and treat bites based on clinical signs and polyvalent protocols, not dead specimens.",
    whyItMatters:
      "Even a recently killed snake can retain reflex biting capability. Keep everyone clear, keep the bitten person calm and immobile, and go directly to the nearest emergency hospital or dial 112.",
    sourceLabel: "WHO — Snakebite Envenoming Guidelines",
    sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/snakebite-envenoming",
  },
  {
    id: "card-tourniquet-harm",
    category: "First-Aid Myth vs. Medical Fact",
    title: "Tight ropes, tourniquets, and cutting the skin cause severe tissue loss",
    body: "Cutting the bite wound, attempting mouth suction, or tying tight bands cuts off healthy blood supply and concentrates tissue-damaging venom locally while inviting severe bleeding and bacterial infection.",
    whyItMatters:
      "Instead of tight tourniquets, gently remove rings, bangles, or tight clothing before swelling starts. Keep the person calm and still, support the bitten limb without restricting circulation, and prioritise rapid assisted transport to hospital care.",
    sourceLabel: "MedlinePlus & NCDC India Guidance",
    sourceUrl: "https://medlineplus.gov/ency/article/000031.htm",
  },
  {
    id: "card-safe-transport",
    category: "Emergency Transport",
    title: "Do not let the bitten person run or drive themselves",
    body: "Keep the person calm and as still as possible. Arrange an ambulance where available; if it cannot be reached promptly, use the safest available assisted transport without unnecessary delay.",
    whyItMatters:
      "The National Action Plan for Snakebite Envenoming in India recommends rapid, safe and as-passive-as-possible transport, and advises against running or self-driving.",
    sourceLabel: "NCDC / MoHFW India — National Action Plan for Snakebite Envenoming",
    sourceUrl: "https://ncdc.mohfw.gov.in/wp-content/uploads/2024/07/NATIONAL-ACTION-PLAN-FOR-SNAKEBITE-ENVENOMING-NAPSE.pdf",
  },
];

export function SafetyFaqsView({ onOpenSos }: SafetyFaqsViewProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    MYTH_BUSTING_FAQS[0].id
  );
  const [showClinicalRef, setShowClinicalRef] = useState(false);

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-2.5">
          <p className="si-kicker">
            Public Safety Guidance · Aligned with WHO &amp; NCDC India
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#ecfdf5]">
            Safety Protocols &amp; Myth-Busting FAQs
          </h1>
          <p className="text-base text-[#ecfdf5]/84 max-w-2xl leading-relaxed">
            Clear, evidence-based public guidance for snake sightings and suspected snakebites. Never use home remedies, traditional cures, or unproven first-aid practices.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSos}
          className="self-start sm:self-auto min-h-[48px] px-5 py-2.5 rounded-xl bg-[#ef4444] hover:bg-[#dc2626] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap sos-glow"
        >
          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          <span>Suspected Bite? Open SOS</span>
        </button>
      </section>

      {/* Do / Don't Cards */}
      <section
        className="grid grid-cols-1 md:grid-cols-2 gap-5"
        aria-label="Do and Don't guidance"
      >
        <div className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4 border-[#34d399]/28">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#34d399]/18">
            <CheckCircle2
              className="w-5 h-5 text-[#34d399] shrink-0"
              aria-hidden="true"
            />
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5]">
              DO — Safe &amp; Recommended Actions
            </h2>
          </div>
          <ul className="space-y-3.5 text-base text-[#ecfdf5]/90">
            {SAFETY_DO_ITEMS.map((item) => (
              <li key={item} className="flex items-start gap-3 leading-relaxed">
                <span
                  className="text-[#34d399] font-bold mt-0.5"
                  aria-hidden="true"
                >
                  •
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-panel-sos rounded-2xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#ef4444]/28">
            <XCircle
              className="w-5 h-5 text-[#f87171] shrink-0"
              aria-hidden="true"
            />
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#fecaca]">
              DON&apos;T — Dangerous Actions to Avoid
            </h2>
          </div>
          <ul className="space-y-3.5 text-base text-[#ecfdf5]/92">
            {SAFETY_DONT_ITEMS.map((item) => (
              <li key={item} className="flex items-start gap-3 leading-relaxed">
                <span
                  className="text-[#f87171] font-bold mt-0.5"
                  aria-hidden="true"
                >
                  •
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Polished Educational Fact Cards on Snakebite Myths */}
      <section className="space-y-4" aria-labelledby="safety-facts-heading">
        <div>
          <p className="si-kicker">Key Takeaways</p>
          <h2
            id="safety-facts-heading"
            className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5] mt-1"
          >
            Critical First-Aid Realities
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {EDUCATIONAL_SAFETY_CARDS.map((card) => (
            <article
              key={card.id}
              className="glass-panel rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-[#fbbf24]">
                    {card.category}
                  </p>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5] leading-snug">
                    {card.title}
                  </h3>
                </div>
                <p className="text-base text-[#ecfdf5]/90 leading-relaxed">
                  {card.body}
                </p>
                <div className="rounded-xl bg-[#040a07]/75 border border-[#34d399]/20 p-4 space-y-1.5">
                  <p className="font-display text-sm font-bold text-[#34d399] flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Why this matters</span>
                  </p>
                  <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
                    {card.whyItMatters}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#34d399]/14">
                <a
                  href={card.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-[#a7f3d0] underline decoration-[#34d399]/40 hover:text-[#ecfdf5] inline-flex items-center gap-1.5"
                >
                  <span>{card.sourceLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Myth-Busting FAQs Accordion */}
      <section className="space-y-4" aria-labelledby="faq-heading">
        <div>
          <p className="si-kicker">Evidence Over Folklore</p>
          <h2
            id="faq-heading"
            className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5] mt-1"
          >
            Myth-Busting Frequently Asked Questions
          </h2>
          <p className="text-base text-[#ecfdf5]/80 mt-1">
            Select any question below to inspect why common snakebite myths cause harm and what evidence-based action to take instead.
          </p>
        </div>

        <div className="divide-y divide-[#34d399]/16 border border-[#34d399]/20 rounded-2xl bg-[#07120c]/90 backdrop-blur-md overflow-hidden">
          {MYTH_BUSTING_FAQS.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div key={faq.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`panel-${faq.id}`}
                  onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                  className="w-full min-h-[64px] px-5 sm:px-7 py-5 text-left flex items-center justify-between gap-4 hover:bg-[#10261b]/55 transition-colors cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <span className="font-display text-lg sm:text-xl font-bold text-[#ecfdf5] block">
                      {faq.question}
                    </span>
                    <span className="text-sm font-semibold text-[#fca5a5] block">
                      {faq.shortVerdict}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-[#34d399] shrink-0 transition-transform duration-150 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <div
                    id={`panel-${faq.id}`}
                    className="px-5 sm:px-7 pb-6 pt-2 text-base text-[#ecfdf5]/90 leading-relaxed space-y-3 bg-[#0b1a12]/72"
                  >
                    <p>{faq.answer}</p>
                    <p className="text-sm text-[#ecfdf5]/75">
                      Source reference:{" "}
                      <a
                        href={faq.referenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#34d399] font-medium underline decoration-[#34d399]/40 inline-flex items-center gap-1.5 hover:text-[#ecfdf5]"
                      >
                        <span>{faq.referenceLabel}</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Separate Clinical Guidance Area for Trained Healthcare Professionals */}
      <section className="glass-panel-elevated rounded-2xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#fbbf24]">
              Reference Only — Professional Review Required · Not Public First Aid
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5] flex items-center gap-2.5">
              <Stethoscope
                className="w-5 h-5 text-[#34d399] shrink-0"
                aria-hidden="true"
              />
              <span>Clinical Guidance for Trained Healthcare Professionals</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowClinicalRef((v) => !v)}
            aria-expanded={showClinicalRef}
            className="self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-xl border border-[#34d399]/32 bg-[#07120c] text-sm font-semibold text-[#34d399] hover:bg-[#10261b] cursor-pointer whitespace-nowrap"
          >
            {showClinicalRef
              ? "Hide Reference Links"
              : "View Official Clinical Links"}
          </button>
        </div>

        <p className="text-base text-[#ecfdf5]/82 leading-relaxed">
          This application does not summarize, alter, or prescribe clinical dosing, antivenom titration, or bedside management instructions. Trained healthcare providers should consult official national and WHO publications directly.
        </p>

        {showClinicalRef && (
          <div className="rounded-xl bg-[#07120c]/92 border border-[#34d399]/20 p-5 sm:p-6 space-y-3.5 text-base">
            <p className="text-sm font-semibold text-[#fca5a5]">
              Notice: For qualified medical personnel only. Do not self-treat or delay hospital care.
            </p>
            <ul className="space-y-3">
              <li>
                <a
                  href="https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#34d399] underline decoration-[#34d399]/40 inline-flex items-center gap-1.5 hover:text-[#ecfdf5]"
                >
                  <span>
                    NCDC (MoHFW, Government of India) — Medically Important Snakes in India (PDF)
                  </span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.who.int/news-room/fact-sheets/detail/snakebite-envenoming"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#34d399] underline decoration-[#34d399]/40 inline-flex items-center gap-1.5 hover:text-[#ecfdf5]"
                >
                  <span>
                    World Health Organization (WHO) — Snakebite Envenoming
                  </span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://medlineplus.gov/ency/article/000031.htm"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#34d399] underline decoration-[#34d399]/40 inline-flex items-center gap-1.5 hover:text-[#ecfdf5]"
                >
                  <span>MedlinePlus — Snake Bites Medical Encyclopedia</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
