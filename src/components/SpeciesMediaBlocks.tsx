import React, { useEffect, useState } from "react";
import {
  Camera,
  ExternalLink,
  Maximize2,
} from "lucide-react";
import {
  RecordPhotoMeta,
  SpeciesPhotoItem,
} from "../utils/speciesPhotoService";
import {
  hasCompletePhotoAttribution,
  isExactSpeciesPhotoMatch,
  isValidHttpsImageUrl,
  resolvePublicDisplayPhotos,
  useManagedSpeciesPhotoEntry,
} from "../utils/speciesPhotoRegistry";

/**
 * Bespoke dark-canopy botanical & serpentine field-plate SVG placeholder.
 * Visually unmistakable as an editorial vector illustration rather than a real photograph.
 */
function SpeciesPlaceholderIllustration({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={compact ? "w-full h-full" : "w-44 sm:w-52 h-auto"}
      aria-hidden="true"
    >
      <rect
        x="10"
        y="10"
        width="220"
        height="140"
        rx="12"
        stroke="#34d399"
        strokeOpacity="0.22"
        strokeDasharray="4 5"
      />
      <circle
        cx="120"
        cy="78"
        r="52"
        stroke="#34d399"
        strokeOpacity="0.16"
        strokeWidth="1"
      />
      <circle
        cx="120"
        cy="78"
        r="36"
        stroke="#10b981"
        strokeOpacity="0.22"
        strokeDasharray="2 4"
      />
      <path
        d="M36 124 C46 98, 66 86, 86 92 C72 108, 56 120, 36 124 Z"
        fill="#10b981"
        fillOpacity="0.14"
        stroke="#34d399"
        strokeOpacity="0.32"
        strokeWidth="1"
      />
      <path
        d="M204 38 C192 58, 174 68, 156 64 C168 48, 184 38, 204 38 Z"
        fill="#10b981"
        fillOpacity="0.14"
        stroke="#34d399"
        strokeOpacity="0.32"
        strokeWidth="1"
      />
      <path
        d="M52 106 C64 76, 86 52, 114 58 C134 62, 128 96, 150 98 C168 100, 180 82, 186 68"
        stroke="#34d399"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M52 106 C64 76, 86 52, 114 58 C134 62, 128 96, 150 98 C168 100, 180 82, 186 68"
        stroke="#ecfdf5"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeDasharray="3 7"
        strokeLinecap="round"
      />
      <polygon points="88,60 92,64 88,68 84,64" fill="#f59e0b" fillOpacity="0.72" />
      <polygon points="122,74 126,78 122,82 118,78" fill="#f59e0b" fillOpacity="0.72" />
      <polygon points="154,94 158,98 154,102 150,98" fill="#f59e0b" fillOpacity="0.72" />
      <ellipse
        cx="189"
        cy="64"
        rx="7.5"
        ry="4.8"
        transform="rotate(-32 189 64)"
        fill="#07120c"
        stroke="#34d399"
        strokeWidth="1.8"
      />
      <circle cx="190.5" cy="62.5" r="1.4" fill="#f59e0b" />
    </svg>
  );
}

interface SpeciesCardThumbnailProps {
  scientificName: string;
  commonName: string;
  recordPhotoMeta?: RecordPhotoMeta;
  variant?: "square" | "wide";
}

/**
 * Public species card thumbnail.
 * Renders clean framing without overlapping badges or floating captions on top of photography.
 * For `wide` cards, places status label cleanly in a non-overlapping caption bar below the image.
 */
export function SpeciesCardThumbnail({
  scientificName,
  commonName,
  recordPhotoMeta,
  variant = "square",
}: SpeciesCardThumbnailProps) {
  const entry = useManagedSpeciesPhotoEntry(scientificName, recordPhotoMeta);
  const displayOptions = resolvePublicDisplayPhotos(entry, scientificName);
  const sourcesKey = displayOptions
    .map((option) => option.photo.src || option.photo.imageUrl)
    .join("|");
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    setPhotoIndex(0);
  }, [sourcesKey, scientificName]);

  const resolved = displayOptions[photoIndex] ?? null;
  const displayPhoto = resolved?.photo ?? null;
  const isPendingVerification = resolved?.isPendingVerification ?? false;
  const handleImageError = () => setPhotoIndex((index) => index + 1);

  if (variant === "square") {
    if (!displayPhoto) {
      return (
        <div
          className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl shrink-0 bg-[#040a07]/95 border border-dashed border-[#34d399]/30 flex items-center justify-center p-2 overflow-hidden hex-scale-subtle"
          role="img"
          aria-label={`Illustration placeholder for ${commonName} (${scientificName}) — photograph pending`}
        >
          <SpeciesPlaceholderIllustration compact />
        </div>
      );
    }

    return (
      <div
        className={`w-20 h-20 sm:w-24 sm:h-24 rounded-xl shrink-0 overflow-hidden bg-[#040a07] border ${
          isPendingVerification ? "border-[#f59e0b]/45" : "border-[#34d399]/45"
        } shadow-inner`}
      >
        <img
          src={displayPhoto.src || displayPhoto.imageUrl}
          alt={`${commonName} (${scientificName}) — ${
            isPendingVerification ? "reference photo pending review" : "approved photograph"
          }`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImageError}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    );
  }

  // Wide card variant: image on top, crisp non-overlapping status bar cleanly underneath
  if (!displayPhoto) {
    return (
      <div className="w-full rounded-xl overflow-hidden border border-dashed border-[#34d399]/30 bg-[#040a07]/95 flex flex-col">
        <div
          className="w-full aspect-[16/10] flex items-center justify-center p-4 hex-scale-subtle"
          role="img"
          aria-label={`Illustration placeholder for ${commonName} (${scientificName}) — photograph pending`}
        >
          <SpeciesPlaceholderIllustration compact />
        </div>
        <div className="bg-[#07120c] border-t border-[#34d399]/18 px-3 py-2 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#a7f3d0]">
            Botanical illustration · photo pending
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full rounded-xl overflow-hidden bg-[#040a07] border ${
        isPendingVerification ? "border-[#f59e0b]/40" : "border-[#34d399]/45"
      } shadow-inner flex flex-col`}
    >
      <div className="w-full aspect-[16/10] overflow-hidden bg-black/50">
        <img
          src={displayPhoto.src || displayPhoto.imageUrl}
          alt={`${commonName} (${scientificName})`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImageError}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="bg-[#07120c] border-t border-[#34d399]/16 px-3 py-2 flex items-center justify-between gap-2">
        <span
          className={`text-xs font-medium truncate ${
            isPendingVerification ? "text-[#fbbf24]" : "text-[#34d399]"
          }`}
        >
          {isPendingVerification
            ? "Reference photo · verification pending"
            : "Approved species photograph"}
        </span>
      </div>
    </div>
  );
}

interface SpeciesDossierMediaProps {
  scientificName: string;
  commonName: string;
  recordPhotoMeta?: RecordPhotoMeta;
  onOpenLightbox: (photo: SpeciesPhotoItem) => void;
}

/**
 * Public dossier hero media block.
 * Places the photograph cleanly in its frame with action controls and full attribution cleanly below
 * so zero badges or text labels ever sit on top of the photograph.
 */
export function SpeciesDossierHeroPhoto({
  scientificName,
  commonName,
  recordPhotoMeta,
  onOpenLightbox,
}: SpeciesDossierMediaProps) {
  const entry = useManagedSpeciesPhotoEntry(scientificName, recordPhotoMeta);
  const displayOptions = resolvePublicDisplayPhotos(entry, scientificName);
  const sourcesKey = displayOptions
    .map((option) => option.photo.src || option.photo.imageUrl)
    .join("|");
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    setPhotoIndex(0);
  }, [scientificName, sourcesKey]);

  const resolved = displayOptions[photoIndex] ?? null;
  const activePhoto = resolved?.photo ?? null;
  const isPendingVerification = resolved?.isPendingVerification ?? false;

  if (!activePhoto) {
    return (
      <div className="space-y-3">
        <div
          className="w-full aspect-[4/3] rounded-2xl bg-[#040a07]/92 border border-dashed border-[#34d399]/32 hex-scale-bg flex flex-col items-center justify-center text-center p-6 space-y-3 overflow-hidden"
          role="img"
          aria-label={`Illustration placeholder for ${commonName} (${scientificName}) — photograph pending`}
        >
          <SpeciesPlaceholderIllustration />
          <p className="font-mono italic text-sm sm:text-base text-[#34d399]">
            {scientificName}
          </p>
        </div>
        <div className="rounded-xl bg-[#040a07]/85 border border-[#34d399]/20 p-4 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#a7f3d0]">
            Botanical Vector Illustration · Photograph Pending
          </p>
          <p className="text-sm text-[#ecfdf5]/78 leading-relaxed">
            Not a field photograph. Unrelated snake photographs are never substituted when no exact-species verified photo is available.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Uncluttered Species Photograph */}
      <div
        className={`group rounded-2xl overflow-hidden aspect-[4/3] bg-[#040a07] border ${
          isPendingVerification ? "border-[#f59e0b]/45" : "border-[#34d399]/45"
        } shadow-[0_14px_34px_rgba(0,0,0,0.45)]`}
      >
        <button
          type="button"
          onClick={() => onOpenLightbox(activePhoto)}
          className="block w-full h-full text-left cursor-pointer"
          aria-label={`Enlarge ${commonName} (${scientificName}) photograph`}
        >
          <img
            src={activePhoto.src || activePhoto.imageUrl}
            alt={`${commonName} (${scientificName}) — ${activePhoto.title}`}
            referrerPolicy="no-referrer"
            onError={() => setPhotoIndex((index) => index + 1)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>
      </div>

      {/* Caption & Lightbox Action Bar Below Image */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <span
          className={`text-xs sm:text-sm font-semibold ${
            isPendingVerification ? "text-[#fbbf24]" : "text-[#34d399]"
          }`}
        >
          {isPendingVerification
            ? `Reference photograph (verification pending) · ${activePhoto.originalSource}`
            : `Approved species photograph · ${activePhoto.originalSource}`}
        </span>
        <button
          type="button"
          onClick={() => onOpenLightbox(activePhoto)}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#040a07] hover:bg-[#10261b] border border-[#34d399]/35 text-sm font-semibold text-[#ecfdf5] inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <Maximize2 className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
          <span>Enlarge photo</span>
        </button>
      </div>

      {/* Readable Attribution & Licence Block */}
      <div
        className={`rounded-xl bg-[#040a07]/82 border p-4 space-y-2 text-sm leading-relaxed ${
          isPendingVerification ? "border-[#f59e0b]/28" : "border-[#34d399]/20"
        }`}
      >
        <p className="text-[#ecfdf5]/90">
          <span className="font-semibold text-[#ecfdf5]">
            Photographer / Observer:{" "}
          </span>
          {activePhoto.photographerObserver}
        </p>
        <p className="text-[#ecfdf5]/82">
          <span className="font-semibold text-[#ecfdf5]">Attribution: </span>
          {activePhoto.attribution}
        </p>
        <p className="text-xs sm:text-sm text-[#a7f3d0]/82">
          Licence: {activePhoto.imageLicence} · Species:{" "}
          <em className="font-mono text-[#34d399]">
            {activePhoto.scientificSpeciesName}
          </em>{" "}
          · Retrieved {activePhoto.dateRetrieved.slice(0, 10)}
        </p>
        {activePhoto.sourceUrl && (
          <a
            href={activePhoto.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#34d399] underline decoration-[#34d399]/45 hover:text-[#ecfdf5] break-all pt-0.5"
          >
            <span>Open Original {activePhoto.originalSource} Record</span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}

/**
 * Public verified & attribution-complete reference photograph gallery section.
 * Clean thumbnail cards with status, source, and licence placed below each image (never overlaid).
 */
export function SpeciesPhotoGallerySection({
  scientificName,
  commonName,
  recordPhotoMeta,
  onOpenLightbox,
}: SpeciesDossierMediaProps) {
  const entry = useManagedSpeciesPhotoEntry(scientificName, recordPhotoMeta);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setFailedIds({});
  }, [scientificName]);

  const approvedList: SpeciesPhotoItem[] =
    entry.approvedPhoto &&
    isValidHttpsImageUrl(entry.approvedPhoto.src || entry.approvedPhoto.imageUrl) &&
    !failedIds[entry.approvedPhoto.id]
      ? [entry.approvedPhoto]
      : [];

  const displayableCandidates: SpeciesPhotoItem[] = entry.candidates
    .filter(
      (c) =>
        !failedIds[c.id] &&
        isValidHttpsImageUrl(c.src || c.imageUrl) &&
        hasCompletePhotoAttribution(c) &&
        isExactSpeciesPhotoMatch(c, scientificName)
    )
    .slice(0, 6);

  const visiblePhotos =
    approvedList.length > 0 ? approvedList : displayableCandidates;
  const showingPendingOnly = approvedList.length === 0 && visiblePhotos.length > 0;

  return (
    <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-5">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 si-kicker">
          <Camera className="w-4 h-4" aria-hidden="true" />
          <span>
            Species Photography ·{" "}
            {approvedList.length > 0
              ? "Verified Approved Media"
              : showingPendingOnly
                ? "Referenced Media (Verification Pending)"
                : "Botanical Illustration"}
          </span>
        </div>
        <h3 className="font-display text-xl sm:text-2xl font-bold text-[#ecfdf5]">
          {approvedList.length > 0
            ? "Approved Photographs of "
            : showingPendingOnly
              ? "Referenced Photographs of "
              : "Media Status for "}
          <span className="font-mono italic font-normal text-[#34d399]">
            {scientificName}
          </span>
        </h3>
      </div>

      {visiblePhotos.length === 0 ? (
        <div className="rounded-xl bg-[#07120c]/82 border border-dashed border-[#34d399]/25 p-5 text-base text-[#ecfdf5]/82 leading-relaxed">
          No vetted exact-species photograph with complete attribution is available for{" "}
          <em className="font-mono text-[#a7f3d0]">{scientificName}</em> yet.
          A clearly labelled botanical vector illustration is displayed above — unrelated snake photographs are never substituted.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visiblePhotos.map((item) => {
            const isApproved = item.reviewStatus === "PHOTO_APPROVED";
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenLightbox(item)}
                className={`group forest-glass-card rounded-xl bg-[#07120c] border text-left overflow-hidden flex flex-col cursor-pointer ${
                  isApproved ? "border-[#34d399]/45" : "border-[#f59e0b]/35"
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-black/60">
                  <img
                    src={item.src || item.imageUrl}
                    alt={`${commonName} (${scientificName}) — ${item.title}`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedIds((prev) => ({ ...prev, [item.id]: true }))
                    }
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-3.5 space-y-1.5 border-t border-[#34d399]/14 w-full">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className={isApproved ? "text-[#34d399]" : "text-[#fbbf24]"}>
                      {isApproved ? "Approved photo" : "Pending review"}
                    </span>
                    <span className="text-[#a7f3d0]/85 truncate">
                      {item.originalSource}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#ecfdf5] truncate">
                    {item.photographerObserver}
                  </p>
                  <p className="text-xs text-[#a7f3d0]/80 truncate">
                    {item.imageLicence}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
