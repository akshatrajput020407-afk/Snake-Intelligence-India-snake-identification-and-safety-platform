import React from "react";
import { ArrowRight, ExternalLink, Lightbulb } from "lucide-react";
import { ResilientImage } from "./BrandVisuals";
import { SpeciesCardThumbnail } from "./SpeciesMediaBlocks";

export interface EducationalFactItem {
  id: string;
  category: string;
  title: string;
  body: string;
  whyItMatters: string;
  sourceLabel: string;
  sourceUrl: string;
  imageMode: "species" | "editorial";
  scientificName?: string;
  commonName?: string;
  imageSrc?: string;
  imageAlt?: string;
  actionLabel?: string;
  speciesId?: string;
}

interface SnakeFactCardProps {
  fact: EducationalFactItem;
  onOpenSpecies?: (speciesId: string) => void;
}

export function SnakeFactCard({ fact, onOpenSpecies }: SnakeFactCardProps) {
  return (
    <article className="glass-panel rounded-2xl overflow-hidden flex flex-col justify-between h-full">
      <div className="flex flex-col">
        {/* Clean Non-Overlapping Media Header */}
        <div className="p-5 pb-0">
          {fact.imageMode === "species" &&
          fact.scientificName &&
          fact.commonName ? (
            <SpeciesCardThumbnail
              scientificName={fact.scientificName}
              commonName={fact.commonName}
              variant="wide"
            />
          ) : fact.imageSrc ? (
            <div className="w-full aspect-[16/10] rounded-xl overflow-hidden border border-[#34d399]/22 bg-[#040a07]">
              <ResilientImage
                src={fact.imageSrc}
                alt={fact.imageAlt || fact.title}
                fallbackTitle={fact.title}
                className="w-full h-full object-cover"
              />
            </div>
          ) : null}
        </div>

        {/* Educational Content Body */}
        <div className="p-6 space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#34d399] tracking-wide">
              {fact.category}
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5] leading-snug">
              {fact.title}
            </h3>
          </div>

          <p className="text-base text-[#ecfdf5]/90 leading-relaxed">
            {fact.body}
          </p>

          {/* Highlighted Practical "Why this matters" Box */}
          <div className="rounded-xl bg-[#040a07]/75 border border-[#34d399]/20 p-4 space-y-1.5">
            <p className="font-display text-sm font-bold text-[#fbbf24] flex items-center gap-2">
              <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Why this matters</span>
            </p>
            <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
              {fact.whyItMatters}
            </p>
          </div>
        </div>
      </div>

      {/* Clean Source & Action Footer */}
      <footer className="px-6 py-4 border-t border-[#34d399]/14 bg-[#040a07]/45 flex flex-wrap items-center justify-between gap-3">
        <a
          href={fact.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-[#a7f3d0] underline decoration-[#34d399]/40 hover:text-[#ecfdf5] inline-flex items-center gap-1.5"
        >
          <span>{fact.sourceLabel}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>

        {fact.speciesId && fact.actionLabel && onOpenSpecies && (
          <button
            type="button"
            onClick={() => onOpenSpecies(fact.speciesId!)}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#10b981]/16 border border-[#34d399]/35 hover:bg-[#10b981]/28 text-sm font-semibold text-[#6ee7b7] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>{fact.actionLabel}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </footer>
    </article>
  );
}
