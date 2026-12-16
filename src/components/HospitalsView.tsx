import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Stethoscope,
  XCircle,
} from "lucide-react";
import { AntivenomRecord, HospitalRecord } from "../types";
import { INDIAN_STATES_AND_UTS } from "../data/starterData";

interface HospitalsViewProps {
  hospitals: HospitalRecord[];
  antivenomRecords: AntivenomRecord[];
  onAddHospital: (record: Omit<HospitalRecord, "id">) => void;
  onOpenSos: () => void;
  onOpenSafety: () => void;
}

export function HospitalsView({
  hospitals,
  antivenomRecords,
  onAddHospital,
  onOpenSos,
  onOpenSafety,
}: HospitalsViewProps) {
  const [selectedState, setSelectedState] = useState("");
  const [districtInput, setDistrictInput] = useState("");

  // Explicit opt-in location state — explains reason before prompting
  const [showLocationExplain, setShowLocationExplain] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [gpsMessage, setGpsMessage] = useState("");

  // Manual verified hospital entry
  const [showAddForm, setShowAddForm] = useState(false);
  const [hName, setHName] = useState("");
  const [hAddress, setHAddress] = useState("");
  const [hPhone, setHPhone] = useState("");
  const [hState, setHState] = useState("");
  const [hDistrict, setHDistrict] = useState("");
  const [hSource, setHSource] = useState("");
  const [hDate, setHDate] = useState("");
  const [hCapability, setHCapability] = useState<"Verified" | "Not verified">(
    "Not verified"
  );
  const [hError, setHError] = useState("");

  const handleRequestLocation = () => {
    if (!("geolocation" in navigator)) {
      setGpsStatus("error");
      setGpsMessage(
        "Geolocation is not supported in this browser. Use manual state and district search below."
      );
      return;
    }
    setGpsStatus("loading");
    setGpsMessage("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setGpsStatus("ready");
      },
      (err) => {
        setGpsStatus("error");
        setGpsMessage(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was declined. You can search manually by State and District below."
            : "Could not obtain device location. Use manual State and District entry below."
        );
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const externalSearchUrl = useMemo(() => {
    if (coords) {
      return `https://www.google.com/maps/search/emergency+hospital/@${coords.lat},${coords.lng},13z`;
    }
    const parts = [districtInput.trim(), selectedState].filter(Boolean);
    if (parts.length > 0) {
      return `https://www.google.com/maps/search/${encodeURIComponent(`emergency hospital ${parts.join(", ")}, India`)}`;
    }
    return "https://www.google.com/maps/search/emergency+hospital+India";
  }, [coords, districtInput, selectedState]);

  const filteredHospitals = useMemo(() => {
    return hospitals.filter((h) => {
      if (selectedState && h.state !== selectedState) return false;
      if (
        districtInput.trim() &&
        !`${h.district} ${h.address} ${h.name}`
          .toLowerCase()
          .includes(districtInput.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [hospitals, selectedState, districtInput]);

  const handleSaveHospital = (e: React.FormEvent) => {
    e.preventDefault();
    setHError("");
    if (
      !hName.trim() ||
      !hAddress.trim() ||
      !hPhone.trim() ||
      !hState ||
      !hSource.trim() ||
      !hDate.trim()
    ) {
      setHError(
        "Enter hospital name, address, phone, state, source, and last-checked date."
      );
      return;
    }
    onAddHospital({
      name: hName.trim(),
      address: hAddress.trim(),
      phone: hPhone.trim(),
      state: hState,
      district: hDistrict.trim() || "Unspecified district",
      source: hSource.trim(),
      lastCheckedDate: hDate.trim(),
      snakebiteCapabilityVerified: hCapability,
    });
    setHName("");
    setHAddress("");
    setHPhone("");
    setHState("");
    setHDistrict("");
    setHSource("");
    setHDate("");
    setHCapability("Not verified");
    setShowAddForm(false);
  };

  return (
    <div className="space-y-8">
      {/* Emergency Header Banner */}
      <section className="glass-panel-sos rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#fca5a5]">
            Emergency Medical Access · Hospital Records &amp; Map Search
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#ecfdf5]">
            Hospitals, Antivenom &amp; Emergency Care
          </h1>
          <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
            If someone has been bitten or a bite is suspected, seek emergency care immediately. Call 112 for India&apos;s nationwide emergency response; the National Portal also lists 102 as the National Ambulance Service (local availability may vary). Live hospital stock, pricing, and ambulance dispatch are not connected in this prototype.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <a
            href="tel:112"
            className="min-h-[50px] px-6 py-3 rounded-xl bg-[#ef4444] hover:bg-[#dc2626] text-white text-base font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap sos-glow"
          >
            <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Call 112 Now</span>
          </a>
          <a
            href="tel:102"
            className="min-h-[50px] px-5 py-3 rounded-xl border border-[#34d399]/35 bg-[#07120c]/80 hover:bg-[#10261b] text-[#a7f3d0] text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            aria-label="Call 102 National Ambulance Service"
          >
            <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Ambulance 102</span>
          </a>
          <button
            type="button"
            onClick={onOpenSos}
            className="min-h-[50px] px-6 py-3 rounded-xl border border-[#fca5a5]/45 bg-[#07120c]/75 hover:bg-[#ef4444]/20 text-[#fecaca] text-base font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
          >
            <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Open SOS Panel</span>
          </button>
        </div>
      </section>

      {/* Immediate Do / Don't Panels + Clinician Reference Boundary */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="glass-panel rounded-2xl p-6 space-y-3.5 border-[#34d399]/25">
          <div className="flex items-center gap-2.5 text-[#34d399] font-display font-bold text-xl">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Do Immediately</span>
          </div>
          <ul className="space-y-2.5 text-base text-[#ecfdf5]/88 list-disc pl-5 leading-relaxed">
            <li>Keep the person calm and still; arrange an ambulance or assisted transport. Do not let them run or drive themselves.</li>
            <li>Remove tight rings, bangles, watches, or constricting clothing near the bite.</li>
            <li>Keep the bitten limb still and comfortably supported; use a loose splint if available without restricting circulation.</li>
          </ul>
          <button
            type="button"
            onClick={onOpenSafety}
            className="text-sm sm:text-base font-semibold text-[#34d399] underline decoration-[#34d399]/40 hover:text-[#ecfdf5] cursor-pointer pt-1"
          >
            Read Full Public First-Aid FAQs
          </button>
        </div>

        <div className="glass-panel-sos rounded-2xl p-6 space-y-3.5">
          <div className="flex items-center gap-2.5 text-[#fca5a5] font-display font-bold text-xl">
            <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Do NOT Do</span>
          </div>
          <ul className="space-y-2.5 text-base text-[#ecfdf5]/88 list-disc pl-5 leading-relaxed">
            <li>Do NOT cut, rub, massage, squeeze, or suck the bite site; NAP India also advises not to wash or otherwise interfere with the wound.</li>
            <li>Do NOT tie a tight tourniquet or apply ice, herbs, oils, chemicals, or electric shocks.</li>
            <li>Do NOT chase, catch, or kill the snake, or delay hospital travel to identify it.</li>
          </ul>
        </div>

        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-[#34d399] font-display font-bold text-xl">
              <Stethoscope className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>For Trained Clinicians</span>
            </div>
            <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
              Diagnosis, observation protocols, and antivenom dosing belong strictly to qualified healthcare professionals following national NCDC and WHO guidelines.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 text-sm pt-3 border-t border-[#34d399]/16">
            <a
              href="https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#34d399] underline decoration-[#34d399]/40 inline-flex items-center gap-1.5 hover:text-[#ecfdf5]"
            >
              <span>NCDC India Clinical Reference PDF</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
            <a
              href="https://www.who.int/news-room/fact-sheets/detail/snakebite-envenoming"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#34d399] underline decoration-[#34d399]/40 inline-flex items-center gap-1.5 hover:text-[#ecfdf5]"
            >
              <span>WHO Snakebite Envenoming Guidelines</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Hospital Search (Manual State/District + Optional Device GPS Gate) */}
      <section className="glass-panel-elevated rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="space-y-1.5">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#fbbf24]">
            External Map Search — Not Confirmed Snakebite Hospitals
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5]">
            Search Emergency Hospitals Near You
          </h2>
          <p className="text-base text-[#ecfdf5]/82 leading-relaxed">
            Filter user-entered records below or launch an external map search by state, district, or explicit device location. Listing details and capability claims are not independently verified by this app.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="hosp-state"
              className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
            >
              State / Union Territory
            </label>
            <select
              id="hosp-state"
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5]"
            >
              <option value="">All States / Enter manually</option>
              {INDIAN_STATES_AND_UTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="hosp-district"
              className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
            >
              District / Town / Locality
            </label>
            <input
              id="hosp-district"
              type="text"
              value={districtInput}
              onChange={(e) => setDistrictInput(e.target.value)}
              placeholder="e.g., Thrissur, Nagpur, Mysuru"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5] placeholder:text-[#ecfdf5]/42"
            />
          </div>
        </div>

        {/* Location Permission Explanation Gate */}
        <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/18 p-4 sm:p-5 space-y-3">
          {!showLocationExplain && !coords ? (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
                Want to centre the external hospital map search around your current browser location? We explain how coordinates are used before requesting permission.
              </p>
              <button
                type="button"
                onClick={() => setShowLocationExplain(true)}
                className="shrink-0 min-h-[44px] px-4 py-2 rounded-xl border border-[#34d399]/30 bg-[#0b1a12] text-sm font-semibold text-[#34d399] hover:bg-[#10261b] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>Optional: Use Current Location</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
                <span className="font-semibold text-[#34d399]">
                  Why location is requested:{" "}
                </span>
                Your browser coordinates are used strictly on this device to construct an external map search URL for nearby emergency hospitals. Coordinates are never stored or uploaded.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleRequestLocation}
                  disabled={gpsStatus === "loading"}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold cursor-pointer whitespace-nowrap"
                >
                  {gpsStatus === "loading"
                    ? "Requesting permission..."
                    : "Allow Browser Location for Map Search"}
                </button>
                {coords && (
                  <span className="font-mono text-sm tabular-nums text-[#34d399]">
                    Ready: {coords.lat}, {coords.lng}
                  </span>
                )}
              </div>
              {gpsMessage && (
                <p className="text-sm text-[#fca5a5]" role="alert">
                  {gpsMessage}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <a
            href={externalSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[50px] px-6 py-3 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-base font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <span>Search Hospitals Near Me (External Map)</span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
          <p className="text-sm text-[#ecfdf5]/75">
            External map search only — always call the facility to confirm snakebite care and antivenom availability.
          </p>
        </div>
      </section>

      {/* Hospital Records (User-Entered) */}
      <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
              Hospital Records (User-Entered)
            </h2>
            <p className="text-base text-[#ecfdf5]/80 mt-1">
              Records contain details entered by users; this app does not independently verify the facility, phone number, source, last-checked date, or snakebite capability. Always call the hospital to confirm before relying on a listing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{showAddForm ? "Cancel" : "Add Hospital Record"}</span>
            </button>
          </div>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleSaveHospital}
            className="rounded-2xl bg-[#07120c]/90 border border-[#34d399]/22 p-5 sm:p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#a7f3d0] mb-1.5">
                  Hospital Name *
                </label>
                <input
                  type="text"
                  value={hName}
                  onChange={(e) => setHName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#a7f3d0] mb-1.5">
                  Contact Phone *
                </label>
                <input
                  type="tel"
                  value={hPhone}
                  onChange={(e) => setHPhone(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-[#a7f3d0] mb-1.5">
                  Address *
                </label>
                <input
                  type="text"
                  value={hAddress}
                  onChange={(e) => setHAddress(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#a7f3d0] mb-1.5">
                  State *
                </label>
                <select
                  value={hState}
                  onChange={(e) => setHState(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                >
                  <option value="">Select state...</option>
                  {INDIAN_STATES_AND_UTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#a7f3d0] mb-1.5">
                  District
                </label>
                <input
                  type="text"
                  value={hDistrict}
                  onChange={(e) => setHDistrict(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#a7f3d0] mb-1.5">
                  Source (e.g. District Health Portal / Direct Call) *
                </label>
                <input
                  type="text"
                  value={hSource}
                  onChange={(e) => setHSource(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#a7f3d0] mb-1.5">
                  Last-Checked Date *
                </label>
                <input
                  type="date"
                  value={hDate}
                  onChange={(e) => setHDate(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#a7f3d0] mb-1.5">
                  Snakebite Capability (as reported by submitter)
                </label>
                <select
                  value={hCapability}
                  onChange={(e) =>
                    setHCapability(e.target.value as "Verified" | "Not verified")
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                >
                  <option value="Not verified">Not verified</option>
                  <option value="Verified">
                    Verified directly with hospital / health dept
                  </option>
                </select>
              </div>
            </div>
            {hError && (
              <p className="text-sm text-[#fca5a5]" role="alert">
                {hError}
              </p>
            )}
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold cursor-pointer"
            >
              Save Hospital Record
            </button>
          </form>
        )}

        {filteredHospitals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#34d399]/24 bg-[#07120c]/60 p-6 text-base text-[#ecfdf5]/80 space-y-2">
            <p className="font-display font-bold text-lg text-[#ecfdf5]">
              No verified hospital listings loaded for this filter
            </p>
            <p className="leading-relaxed">
              To avoid misleading emergency callers with fabricated hospital addresses, fake GPS coordinates, or invented phone numbers, starter mode contains zero fabricated hospitals. Use the External Map Search above, call 112 in emergencies, or add a verified hospital entry above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredHospitals.map((h) => {
              const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${h.name}, ${h.address}, ${h.district}, ${h.state}, India`
              )}`;
              return (
                <article
                  key={h.id}
                  className="rounded-2xl border border-[#34d399]/18 bg-[#07120c]/85 p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <p
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        h.snakebiteCapabilityVerified === "Verified"
                          ? "text-[#34d399]"
                          : "text-[#fbbf24]"
                      }`}
                    >
                      Submitter-reported snakebite capability: {h.snakebiteCapabilityVerified}
                    </p>
                    <h3 className="font-display text-xl font-bold text-[#ecfdf5]">
                      {h.name}
                    </h3>
                    <p className="text-base text-[#ecfdf5]/85 leading-relaxed">
                      {h.address} · {h.district}, {h.state}
                    </p>
                    <p className="text-sm text-[#a7f3d0]/78">
                      User-provided source: {h.source} · Date entered:{" "}
                      <span className="tabular-nums">{h.lastCheckedDate}</span>
                    </p>
                    <p className="text-xs text-[#fbbf24]">
                      User-entered record — this app has not independently verified the listing. Confirm the phone number, emergency service, and snakebite capability directly with the hospital.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#34d399]/14">
                    {!h.isDemoRecord ? (
                      <>
                        <a
                          href={`tel:${h.phone}`}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Phone className="w-4 h-4" aria-hidden="true" />
                          <span>Call {h.phone}</span>
                        </a>
                        <a
                          href={directionsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[42px] px-4 py-2 rounded-xl border border-[#34d399]/28 bg-[#0b1a12] hover:bg-[#10261b] text-[#ecfdf5] text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Navigation className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
                          <span>Directions</span>
                        </a>
                      </>
                    ) : (
                      <span className="font-mono text-sm font-medium text-[#fbbf24]">
                        {h.phone}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Antivenom Availability Status Section */}
      <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4">
        <div className="space-y-1.5">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#fbbf24]">
            Call Hospital to Confirm · Live Stock &amp; Pricing Not Connected
          </p>
          <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
            Antivenom Availability Status &amp; Reference Records
          </h2>
          <p className="text-base text-[#ecfdf5]/80 leading-relaxed">
            Snake Intelligence does not provide a live antivenom stock feed. Any reference entry contains user-supplied product, region, source, date, and provider-confirmation details; this app does not independently verify stock or pricing. Always call the hospital.
          </p>
        </div>

        {antivenomRecords.length === 0 ? (
          <div className="rounded-xl bg-[#07120c]/80 border border-[#f59e0b]/25 p-5 sm:p-6 text-base text-[#ecfdf5]/82">
            <p className="font-semibold text-[#fbbf24] text-lg">
              Call the hospital to confirm — live stock/pricing not connected
            </p>
            <p className="mt-2 leading-relaxed text-[#ecfdf5]/80">
              No verified regional antivenom records are currently loaded. Clinicians and health administrators can consult the official NCDC India and WHO links above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#34d399]/14 border border-[#34d399]/18 rounded-2xl overflow-hidden bg-[#07120c]/80">
            {antivenomRecords.map((av) => (
              <div key={av.id} className="p-5 space-y-1.5">
                <p className="font-display font-bold text-lg text-[#ecfdf5]">
                  {av.productName}
                </p>
                <p className="text-base text-[#ecfdf5]/88">
                  Region: {av.region} · Confirmation: {av.providerConfirmation}
                </p>
                <p className="text-sm text-[#a7f3d0]/78">
                  Source: {av.source} · Last checked:{" "}
                  <span className="tabular-nums">{av.lastCheckedDate}</span>
                </p>
                <p className="text-sm font-semibold text-[#fbbf24]">
                  {av.availabilityNote ||
                    "Call the hospital to confirm — live stock/pricing not connected"}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
