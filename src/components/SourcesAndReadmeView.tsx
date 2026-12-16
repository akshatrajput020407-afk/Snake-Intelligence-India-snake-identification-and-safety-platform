import React, { useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { SOURCE_LIBRARY } from "../data/starterData";

export function SourcesView() {
  const [query, setQuery] = useState("");

  const filtered = SOURCE_LIBRARY.filter((src) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      src.title.toLowerCase().includes(q) ||
      src.organisation.toLowerCase().includes(q) ||
      src.category.toLowerCase().includes(q) ||
      src.reviewNote.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-7">
      <section className="space-y-3">
        <p className="si-kicker text-[#fbbf24]">
          References to Review — Not Automatically Verified Facts
        </p>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#ecfdf5]">
          Source Library
        </h1>
        <p className="text-base sm:text-lg text-[#ecfdf5]/84 max-w-3xl leading-relaxed">
          These institutional checklists, public health publications, academic studies, and conservation organisations are provided as primary references for researchers and reviewers to verify data directly. Listing a source here does not mean its contents have been automatically imported or verified in starter records.
        </p>
      </section>

      <div className="relative max-w-lg">
        <Search
          className="w-4 h-4 text-[#34d399]/75 absolute left-3.5 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter sources by organisation, title, or topic..."
          aria-label="Filter source library"
          className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5] placeholder:text-[#ecfdf5]/42"
        />
      </div>

      <div className="divide-y divide-[#34d399]/16 border border-[#34d399]/20 rounded-2xl bg-[#07120c]/88 backdrop-blur-md overflow-hidden">
        {filtered.map((src, idx) => (
          <article
            key={src.id}
            className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 hover:bg-[#10261b]/50 transition-colors"
          >
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-[#34d399]">
                {String(idx + 1).padStart(2, "0")}. {src.category} ·{" "}
                {src.organisation}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5]">
                {src.title}
              </h2>
              <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
                {src.reviewNote}
              </p>
              <p className="text-xs sm:text-sm font-mono text-[#a7f3d0]/70 break-all pt-1">
                {src.url}
              </p>
            </div>

            <a
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 min-h-[44px] px-4 py-2 rounded-xl border border-[#34d399]/30 bg-[#0b1a12] hover:bg-[#10261b] text-sm font-semibold text-[#34d399] inline-flex items-center gap-1.5 self-start whitespace-nowrap"
            >
              <span>Open Reference</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}

export function ReadmeView({
  onToggleDemoMode,
  demoMode,
}: {
  onToggleDemoMode: () => void;
  demoMode: boolean;
}) {
  return (
    <div className="space-y-8 max-w-4xl">
      <section className="space-y-3">
        <p className="si-kicker text-[#34d399]">
          Prototype Documentation · Transparency &amp; Limitations
        </p>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#ecfdf5]">
          About Snake Intelligence &amp; Help Guide
        </h1>
        <p className="text-base sm:text-lg text-[#ecfdf5]/85 leading-relaxed">
          Snake Intelligence is an India-focused educational and snake-sighting support prototype. It is not a validated medical device, professional snake-identification service, or emergency dispatch platform.
        </p>
      </section>

      <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
          01. What Is Functional Today
        </h2>
        <ul className="space-y-3 text-base text-[#ecfdf5]/85 list-disc pl-5 leading-relaxed">
          <li>
            <span className="font-semibold text-[#ecfdf5]">
              Immediate SOS Screen:{" "}
            </span>
            Zero-questionnaire access to a{" "}
            <code className="font-mono text-sm text-[#34d399]">tel:112</code>{" "}
            helpline button, explicit-consent local emergency contacts, separate Call vs. SMS location-sharing controls, manual location entry, and clear separation between Snakebite Emergency and Snake Sighting / Rescue.
          </li>
          <li>
            <span className="font-semibold text-[#ecfdf5]">
              Safe-Distance Sighting Scanner &amp; Experimental Photo Features:{" "}
            </span>
            Supports Guided Form, “I only have a photo”, and “No photo” paths without ever asking users to approach or closely inspect a snake. When{" "}
            <code className="font-mono text-sm text-[#34d399]">
              GEMINI_API_KEY
            </code>{" "}
            is configured on the server, the optional Experimental Photo Feature Extractor describes only broad visible colours, patterns, and setting without claiming species ID or venom safety.
          </li>
          <li>
            <span className="font-semibold text-[#ecfdf5]">
              Species Directory &amp; Regional Names:{" "}
            </span>
            Two-panel desktop dossier view covering curated starter Indian species records marked{" "}
            <code className="font-mono text-sm text-[#fbbf24]">
              STARTER RECORD — NEEDS TAXONOMIC / EXPERT REVIEW
            </code>
            , Field Guide Part 1 research accounts, 275 separate checklist taxa, and language + state + district scoped Regional Names.
          </li>
          <li>
            <span className="font-semibold text-[#ecfdf5]">
              Research &amp; Data Import Workspace:{" "}
            </span>
            Local JSON and CSV parser with preview table, required-field validation, missing source/licence/reviewer flags, duplicate ID/scientificName detection, empty CSV/JSON templates, export, and session audit log.
          </li>
          <li>
            <span className="font-semibold text-[#ecfdf5]">
              Safety Protocols, Myth-Busting FAQs &amp; Source Library:{" "}
            </span>
            Do/Don&apos;t guidance, interactive myth-busting FAQs, a separate Healthcare Professional Reference block, and institutional/research links.
          </li>
        </ul>
      </section>

      <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
          02. What Is Simulated / Demo Mode vs. Starter Data
        </h2>
        <p className="text-base text-[#ecfdf5]/85 leading-relaxed">
          By default, starter records contain zero fabricated biological descriptions, regional names, hospital addresses, phone numbers, rescue contacts, or antivenom stock figures. Because starter species are unverified, the Identification tool truthfully returns “Insufficient information — ask a qualified local expert” until verified records are imported.
        </p>
        <p className="text-base text-[#ecfdf5]/85 leading-relaxed">
          Turning on{" "}
          <span className="font-semibold text-[#ecfdf5]">Demo Mode</span>{" "}
          overlays clearly labelled{" "}
          <code className="font-mono text-sm text-[#fbbf24]">[DEMO SAMPLE]</code>{" "}
          fictional walkthrough entries so evaluators can test the complete journey from Home → Identify → Possible Matches → Species Dossier without mistaking sample records for real wildlife or medical data.
        </p>
        <button
          type="button"
          onClick={onToggleDemoMode}
          className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#f59e0b]/45 bg-[#f59e0b]/14 hover:bg-[#f59e0b]/22 text-sm font-semibold text-[#fbbf24] cursor-pointer"
        >
          {demoMode ? "Turn Off Demo Mode" : "Turn On Demo Mode"}
        </button>
      </section>

      <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
          03. How Verified Data &amp; Photographs Are Curated
        </h2>
        <ol className="space-y-3 text-base text-[#ecfdf5]/85 list-decimal pl-5 leading-relaxed">
          <li>
            Authorised administrators sign in to the restricted Research &amp; Data Workspace to manage Species, Regional Names, Hospitals, Field Guide records, and Photo Approval queues.
          </li>
          <li>
            Structured CSV and JSON templates enforce required source titles, URLs, licences, reviewers, and access dates before any records are imported.
          </li>
          <li>
            Species photographs gathered from Wikimedia Commons, GBIF, and iNaturalist remain in{" "}
            <code className="font-mono text-sm text-[#fbbf24]">CANDIDATE_UNREVIEWED</code>{" "}
            until explicitly approved by an administrator.
          </li>
        </ol>
      </section>

      <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
          04. Privacy &amp; Remaining Production Integrations
        </h2>
        <ul className="space-y-3 text-base text-[#ecfdf5]/85 list-disc pl-5 leading-relaxed">
          <li>
            <span className="font-semibold text-[#ecfdf5]">
              Privacy by default:{" "}
            </span>
            Uploaded sighting photos stay in browser memory only and are never saved on the server. Device location is never requested or shared without an explicit user tap. Emergency contacts are stored locally only after explicit consent.
          </li>
          <li>
            <span className="font-semibold text-[#ecfdf5]">
              Remaining integrations for a production release:{" "}
            </span>
            Formal herpetologist &amp; veterinary editorial review workflows, verified District Health / Hospital snakebite-capability registries, live antivenom inventory APIs (if ever provided by state health systems), authorised State Forest Department rescue registries, and a persistent audited database.
          </li>
        </ul>
      </section>
    </div>
  );
}
