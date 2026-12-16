import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  Phone,
  Plus,
  ShieldAlert,
  Trash2,
  UserPlus,
  XCircle,
} from "lucide-react";
import { EmergencyContact, RescueContactRecord } from "../types";
import { INDIAN_STATES_AND_UTS } from "../data/starterData";

interface SosViewProps {
  emergencyContacts: EmergencyContact[];
  contactsConsentGranted: boolean;
  onAddEmergencyContact: (
    contact: Omit<EmergencyContact, "id" | "savedAt">,
    consentChecked: boolean
  ) => void;
  onRemoveEmergencyContact: (id: string) => void;
  rescueContacts: RescueContactRecord[];
  onAddRescueContact: (contact: Omit<RescueContactRecord, "id">) => void;
  onOpenSafety: () => void;
  onOpenHospitals: () => void;
}

export function SosView({
  emergencyContacts,
  contactsConsentGranted,
  onAddEmergencyContact,
  onRemoveEmergencyContact,
  rescueContacts,
  onAddRescueContact,
  onOpenSafety,
  onOpenHospitals,
}: SosViewProps) {
  const [sosTab, setSosTab] = useState<"bite" | "sighting">("bite");

  // Explicit location state — never requested silently
  const [gpsStatus, setGpsStatus] = useState<
    "idle" | "requesting" | "ready" | "error"
  >("idle");
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [gpsError, setGpsError] = useState<string>("");
  const [manualLocation, setManualLocation] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add emergency contact form
  const [showAddContact, setShowAddContact] = useState(false);
  const [contactName, setContactName] = useState("");
  const [contactRel, setContactRel] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [consentLocalSave, setConsentLocalSave] = useState(
    contactsConsentGranted
  );
  const [contactFormError, setContactFormError] = useState("");

  // Add verified rescue organisation form
  const [showAddRescue, setShowAddRescue] = useState(false);
  const [rescueOrg, setRescueOrg] = useState("");
  const [rescuePhone, setRescuePhone] = useState("");
  const [rescueState, setRescueState] = useState("");
  const [rescueDistrict, setRescueDistrict] = useState("");
  const [rescueSource, setRescueSource] = useState("");
  const [rescueDate, setRescueDate] = useState("");
  const [rescueVerifier, setRescueVerifier] = useState("");
  const [rescueError, setRescueError] = useState("");

  const requestExplicitGps = () => {
    if (!("geolocation" in navigator)) {
      setGpsStatus("error");
      setGpsError(
        "Geolocation is not supported in this browser. Enter your location manually below."
      );
      return;
    }
    setGpsStatus("requesting");
    setGpsError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoordsIfValid(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setGpsStatus("error");
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was declined. Enter your location manually below."
            : "Unable to read GPS signal right now. Enter your location manually below."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const setCoordsIfValid = (latitude: number, longitude: number) => {
    setGpsCoords({
      lat: Number(latitude.toFixed(5)),
      lng: Number(longitude.toFixed(5)),
    });
    setGpsStatus("ready");
  };

  const buildLocationMessage = (): string => {
    if (gpsCoords) {
      return `EMERGENCY — Possible snakebite. Please help. Current coordinates: ${gpsCoords.lat}, ${gpsCoords.lng} (https://maps.google.com/?q=${gpsCoords.lat},${gpsCoords.lng}).`;
    }
    if (manualLocation.trim()) {
      return `EMERGENCY — Possible snakebite. Please help. Reported location: ${manualLocation.trim()}.`;
    }
    return "EMERGENCY — Possible snakebite. Please call me immediately and help arrange hospital transport.";
  };

  const handleCopyLocationText = async (key: string) => {
    try {
      await navigator.clipboard.writeText(buildLocationMessage());
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      setCopiedId(null);
    }
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    setContactFormError("");
    if (!contactName.trim() || !contactPhone.trim()) {
      setContactFormError("Enter both a contact name and phone number.");
      return;
    }
    if (!consentLocalSave) {
      setContactFormError(
        "Please tick the consent box to store this contact in your browser on this device."
      );
      return;
    }
    onAddEmergencyContact(
      {
        name: contactName.trim(),
        relationship: contactRel.trim() || "Emergency contact",
        phone: contactPhone.trim(),
      },
      true
    );
    setContactName("");
    setContactRel("");
    setContactPhone("");
    setShowAddContact(false);
  };

  const handleSaveRescue = (e: React.FormEvent) => {
    e.preventDefault();
    setRescueError("");
    if (
      !rescueOrg.trim() ||
      !rescuePhone.trim() ||
      !rescueState ||
      !rescueSource.trim() ||
      !rescueDate.trim()
    ) {
      setRescueError(
        "All required fields — organisation name, phone number, state, official source, and last-checked date — must be provided."
      );
      return;
    }
    onAddRescueContact({
      organisationName: rescueOrg.trim(),
      phone: rescuePhone.trim(),
      state: rescueState,
      district: rescueDistrict.trim() || "Statewide / unspecified district",
      source: rescueSource.trim(),
      lastCheckedDate: rescueDate.trim(),
      verifiedBy: rescueVerifier.trim() || "Locally entered — review source",
    });
    setRescueOrg("");
    setRescuePhone("");
    setRescueState("");
    setRescueDistrict("");
    setRescueSource("");
    setRescueDate("");
    setRescueVerifier("");
    setShowAddRescue(false);
  };

  const externalHospitalUrl = gpsCoords
    ? `https://www.google.com/maps/search/emergency+hospital/@${gpsCoords.lat},${gpsCoords.lng},13z`
    : manualLocation.trim()
      ? `https://www.google.com/maps/search/${encodeURIComponent(`emergency hospital near ${manualLocation.trim()}, India`)}`
      : "https://www.google.com/maps/search/emergency+hospital+near+me";

  return (
    <div className="space-y-7">
      {/* Immediate Emergency Banner — Zero Questionnaire */}
      <section className="rounded-3xl bg-gradient-to-br from-[#991b1b] via-[#7f1d1d] to-[#3f0d12] border border-[#ef4444]/50 text-white p-6 sm:p-8 space-y-5 shadow-[0_20px_50px_rgba(127,29,29,0.45)]">
        <div className="space-y-2.5">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#fecaca]">
            Immediate Emergency Protocol · No Identification Questions Required
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white">
            SOS Emergency
          </h1>
          <p className="text-base text-white/92 max-w-2xl leading-relaxed">
            Direct access to emergency dialling and bite safety guidance. Snake Intelligence is an educational prototype and does not automatically dispatch ambulances or rescue teams.
          </p>
        </div>

        {/* Segmented Switch: Snakebite Medical Emergency vs Snake Sighting / Rescue */}
        <div
          className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-black/35 border border-white/15"
          role="tablist"
          aria-label="Emergency situation type"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sosTab === "bite"}
            onClick={() => setSosTab("bite")}
            className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm sm:text-base font-bold transition-colors cursor-pointer whitespace-nowrap ${
              sosTab === "bite"
                ? "bg-white text-[#991b1b]"
                : "text-white/92 hover:bg-white/10"
            }`}
          >
            Snakebite Emergency (Medical First)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sosTab === "sighting"}
            onClick={() => setSosTab("sighting")}
            className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm sm:text-base font-bold transition-colors cursor-pointer whitespace-nowrap ${
              sosTab === "sighting"
                ? "bg-[#10b981] text-[#040a07]"
                : "text-white/92 hover:bg-white/10"
            }`}
          >
            Snake Sighting / Rescue (No Bite)
          </button>
        </div>
      </section>

      {sosTab === "bite" ? (
        <div className="space-y-6">
          {/* Primary Immediate Call 112 & Hospital Search */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <a
              href="tel:112"
              className="min-h-[108px] rounded-2xl bg-[#ef4444] hover:bg-[#dc2626] text-white p-6 flex items-center justify-between gap-4 transition-colors sos-glow"
            >
              <div className="space-y-1.5">
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-white/90">
                  India National Emergency Helpline
                </p>
                <p className="font-display text-3xl sm:text-4xl font-extrabold">
                  Call 112 Now
                </p>
                <p className="text-base text-white/92">
                  Opens your device phone dialler directly
                </p>
              </div>
              <span className="w-14 h-14 rounded-2xl bg-white/18 flex items-center justify-center shrink-0">
                <Phone className="w-7 h-7" aria-hidden="true" />
              </span>
            </a>

            <div className="glass-panel-elevated rounded-2xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#fbbf24]">
                  External Map Search · Not Confirmed Snakebite Hospitals
                </p>
                <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
                  Search Emergency Hospitals Nearby
                </h2>
                <p className="text-base text-[#ecfdf5]/82 leading-relaxed">
                  Opens an external map search in a new tab. Always call ahead to confirm emergency care and antivenom availability.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={externalHospitalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <span>Open Map Search</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={onOpenHospitals}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#34d399]/28 bg-[#07120c] text-[#ecfdf5] text-sm font-semibold hover:bg-[#10261b] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Hospitals &amp; Antivenom Page
                </button>
              </div>
            </div>
          </section>

          <p className="text-sm text-[#ecfdf5]/78 leading-relaxed">
            India&apos;s nationwide emergency response number is{" "}
            <a href="tel:112" className="font-bold text-[#fca5a5] underline">112</a>.
            The National Portal also lists{" "}
            <a href="tel:102" className="font-bold text-[#34d399] underline">102</a>{" "}
            as the National Ambulance Service; local availability and dispatch can vary.
            <a href="https://www.mha.gov.in/emergency-response-support-system-erss" target="_blank" rel="noopener noreferrer" className="ml-1 text-[#a7f3d0] underline">112 source</a>
            {" · "}
            <a href="https://www.india.gov.in/directory/helpline" target="_blank" rel="noopener noreferrer" className="text-[#a7f3d0] underline">102 source</a>
          </p>

          {/* Immediate Bite First-Aid Reminders */}
          <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
                While Reaching the Hospital
              </h2>
              <button
                type="button"
                onClick={onOpenSafety}
                className="text-sm sm:text-base font-semibold text-[#34d399] underline decoration-[#34d399]/40 hover:text-[#ecfdf5] cursor-pointer"
              >
                Full Safety Protocols &amp; FAQs
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#10b981]/12 border border-[#34d399]/25 p-5 space-y-2.5">
                <p className="font-display text-lg font-bold text-[#34d399] flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Do right now</span>
                </p>
                <ul className="space-y-2 text-base text-[#ecfdf5]/90 list-disc pl-5 leading-relaxed">
                  <li>Keep the person calm and still; arrange an ambulance or assisted transport. Do not let them run or drive themselves.</li>
                  <li>Remove tight rings, bangles, watches, or clothing near the bite before swelling increases.</li>
                  <li>Keep the bitten limb still and comfortably supported; use a loose splint if available without restricting circulation.</li>
                </ul>
              </div>
              <div className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-5 space-y-2.5">
                <p className="font-display text-lg font-bold text-[#fca5a5] flex items-center gap-2">
                  <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Do NOT do</span>
                </p>
                <ul className="space-y-2 text-base text-[#ecfdf5]/90 list-disc pl-5 leading-relaxed">
                  <li>Do NOT cut, rub, massage, squeeze, or suck the bite site; NAP India also advises not to wash or otherwise interfere with the wound.</li>
                  <li>Do NOT tie a tight tourniquet, apply ice, herbs, oils, chemicals, or electric shocks.</li>
                  <li>Do NOT wait for symptoms or chase, catch, or kill the snake to identify it.</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Explicit Location Preparation (Never Silent) */}
          <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4">
            <div className="space-y-1.5">
              <p className="text-sm font-semibold uppercase tracking-wider text-[#fbbf24]">
                Explicit Consent Required · Never Shared Silently
              </p>
              <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
                Prepare Location to Share with Contacts
              </h2>
              <p className="text-base text-[#ecfdf5]/82 leading-relaxed">
                Location is accessed only if you tap the button below and grant browser permission. You can also type a landmark, village, or district manually.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={requestExplicitGps}
                  disabled={gpsStatus === "requesting"}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl border border-[#34d399]/30 bg-[#07120c] hover:bg-[#10261b] text-base font-semibold text-[#34d399] inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {gpsStatus === "requesting"
                      ? "Reading device GPS..."
                      : "Use My Current GPS Location"}
                  </span>
                </button>

                {gpsCoords && (
                  <p className="font-mono text-sm tabular-nums text-[#34d399] bg-[#10b981]/14 border border-[#34d399]/25 rounded-xl px-3.5 py-2.5">
                    GPS ready: {gpsCoords.lat}, {gpsCoords.lng} (stays on this device until you send it)
                  </p>
                )}
                {gpsError && (
                  <p className="text-sm text-[#fca5a5]" role="alert">
                    {gpsError}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="sos-manual-location"
                  className="block text-sm font-semibold text-[#a7f3d0]"
                >
                  Or enter location manually (landmark, town, district)
                </label>
                <input
                  id="sos-manual-location"
                  type="text"
                  value={manualLocation}
                  onChange={(e) => {
                    const nextLocation = e.target.value;
                    setManualLocation(nextLocation);
                    if (nextLocation.trim()) {
                      setGpsCoords(null);
                      setGpsStatus("idle");
                    }
                  }}
                  placeholder="e.g., Near bus stand, Mandya, Karnataka"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#34d399]/24 bg-[#07120c] text-base text-[#ecfdf5] placeholder:text-[#ecfdf5]/42"
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#07120c]/85 border border-[#34d399]/18 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-base text-[#ecfdf5]/88 leading-relaxed">
                <span className="font-semibold text-[#34d399]">
                  Message preview:{" "}
                </span>
                {buildLocationMessage()}
              </p>
              <button
                type="button"
                onClick={() => handleCopyLocationText("global")}
                className="shrink-0 min-h-[42px] px-4 py-2 rounded-xl border border-[#34d399]/28 bg-[#0b1a12] text-sm font-semibold text-[#ecfdf5] hover:bg-[#10261b] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {copiedId === "global" ? (
                  <>
                    <Check className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
                    <span>Copy Message</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Pre-Saved Emergency Contacts */}
          <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
                  Saved Emergency Contacts
                </h2>
                <p className="text-base text-[#ecfdf5]/80 mt-1">
                  Stored only in this browser with your explicit consent. Calling and SMS location-sharing are separate user-triggered actions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddContact((v) => !v)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>{showAddContact ? "Cancel" : "Add Contact"}</span>
              </button>
            </div>

            {showAddContact && (
              <form
                onSubmit={handleSaveContact}
                className="rounded-2xl bg-[#07120c]/90 border border-[#34d399]/22 p-5 sm:p-6 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="ec-name"
                      className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                    >
                      Contact Name *
                    </label>
                    <input
                      id="ec-name"
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g., Family Member"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ec-rel"
                      className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                    >
                      Relationship
                    </label>
                    <input
                      id="ec-rel"
                      type="text"
                      value={contactRel}
                      onChange={(e) => setContactRel(e.target.value)}
                      placeholder="e.g., Spouse / Neighbour"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ec-phone"
                      className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                    >
                      Phone Number *
                    </label>
                    <input
                      id="ec-phone"
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+91 ..."
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-sm text-[#ecfdf5]/88 cursor-pointer leading-relaxed">
                  <input
                    type="checkbox"
                    checked={consentLocalSave}
                    onChange={(e) => setConsentLocalSave(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-[#10b981]"
                  />
                  <span>
                    I consent to saving this emergency contact locally in my browser storage on this device. No contact details are sent to any server, and messages are never sent without my tap.
                  </span>
                </label>

                {contactFormError && (
                  <p className="text-sm text-[#fca5a5]" role="alert">
                    {contactFormError}
                  </p>
                )}

                <button
                  type="submit"
                  className="min-h-[44px] px-6 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold cursor-pointer"
                >
                  Save Contact Locally
                </button>
              </form>
            )}

            {emergencyContacts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#34d399]/24 bg-[#07120c]/60 p-6 text-center text-base text-[#ecfdf5]/78">
                No emergency contacts saved yet. Add a trusted person above for one-tap dialling and explicit SMS location sharing.
              </div>
            ) : (
              <div className="divide-y divide-[#34d399]/14 border border-[#34d399]/18 rounded-2xl overflow-hidden bg-[#07120c]/80">
                {emergencyContacts.map((contact) => {
                  const smsHref = `sms:${encodeURIComponent(contact.phone)}?body=${encodeURIComponent(buildLocationMessage())}`;
                  return (
                    <div
                      key={contact.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-base text-[#ecfdf5]">
                          {contact.name}
                        </p>
                        <p className="text-sm text-[#ecfdf5]/78">
                          {contact.relationship} ·{" "}
                          <span className="font-mono tabular-nums text-[#34d399]">
                            {contact.phone}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <a
                          href={`tel:${contact.phone}`}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#ef4444] hover:bg-[#dc2626] text-white text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Phone className="w-4 h-4" aria-hidden="true" />
                          <span>Call</span>
                        </a>
                        <a
                          href={smsHref}
                          className="min-h-[42px] px-4 py-2 rounded-xl border border-[#34d399]/28 bg-[#0b1a12] hover:bg-[#10261b] text-[#ecfdf5] text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <MapPin className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
                          <span>Share Location via SMS</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => onRemoveEmergencyContact(contact.id)}
                          aria-label={`Remove ${contact.name}`}
                          className="min-h-[42px] min-w-[42px] rounded-xl border border-[#34d399]/18 text-[#ecfdf5]/65 hover:text-[#f87171] hover:border-[#ef4444]/40 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Snake Sighting / Rescue Tab (Separated from Snakebite Emergency) */
        <div className="space-y-6">
          <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldAlert
                className="w-6 h-6 text-[#34d399] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
                  Safe Snake Sighting &amp; Rescue Guidance (No Bite)
                </h2>
                <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
                  If nobody has been bitten, keep people and pets well away from the snake. Do not try to trap, poke, handle, or kill it. Watch from a safe distance so you can tell a trained rescuer where it moved if needed.
                </p>
              </div>
            </div>
            <div className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-4 sm:p-5 text-base text-[#fecaca] space-y-1.5">
              <p className="font-semibold text-[#fca5a5]">
                If anyone might have been bitten or scratched:
              </p>
              <p>
                Switch immediately to the{" "}
                <button
                  type="button"
                  onClick={() => setSosTab("bite")}
                  className="font-bold text-white underline cursor-pointer"
                >
                  Snakebite Emergency
                </button>{" "}
                tab and call 112.
              </p>
            </div>
          </section>

          <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#ecfdf5]">
                  Rescue Contacts (User-Entered)
                </h2>
                <p className="text-base text-[#ecfdf5]/80 mt-1">
                  Snake Intelligence does not independently verify user-entered rescue contacts. Confirm the organisation, phone number, and authorisation directly with the relevant State Forest Department before relying on an entry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddRescue((v) => !v)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>
                  {showAddRescue ? "Cancel" : "Add Verified Rescue Contact"}
                </span>
              </button>
            </div>

            {showAddRescue && (
              <form
                onSubmit={handleSaveRescue}
                className="rounded-2xl bg-[#07120c]/90 border border-[#34d399]/22 p-5 sm:p-6 space-y-4"
              >
                <p className="text-base text-[#ecfdf5]/84 leading-relaxed">
                  Enter only verified State Forest Department helplines or authorised wildlife rescue organisations with an official source and date verified.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="rc-org"
                      className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                    >
                      Organisation / Forest Dept Helpline *
                    </label>
                    <input
                      id="rc-org"
                      type="text"
                      value={rescueOrg}
                      onChange={(e) => setRescueOrg(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="rc-phone"
                      className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                    >
                      Verified Phone Number *
                    </label>
                    <input
                      id="rc-phone"
                      type="tel"
                      value={rescuePhone}
                      onChange={(e) => setRescuePhone(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="rc-state"
                      className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                    >
                      State / UT *
                    </label>
                    <select
                      id="rc-state"
                      value={rescueState}
                      onChange={(e) => setRescueState(e.target.value)}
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
                    <label
                      htmlFor="rc-district"
                      className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                    >
                      District / City
                    </label>
                    <input
                      id="rc-district"
                      type="text"
                      value={rescueDistrict}
                      onChange={(e) => setRescueDistrict(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="rc-source"
                      className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                    >
                      Official Source / URL *
                    </label>
                    <input
                      id="rc-source"
                      type="text"
                      value={rescueSource}
                      onChange={(e) => setRescueSource(e.target.value)}
                      placeholder="e.g., Official State Forest Department website"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5] placeholder:text-[#ecfdf5]/42"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="rc-date"
                      className="block text-sm font-semibold text-[#a7f3d0] mb-1.5"
                    >
                      Last-Checked Date *
                    </label>
                    <input
                      id="rc-date"
                      type="date"
                      value={rescueDate}
                      onChange={(e) => setRescueDate(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#0b1a12] text-base text-[#ecfdf5]"
                    />
                  </div>
                </div>
                {rescueError && (
                  <p className="text-sm text-[#fca5a5]" role="alert">
                    {rescueError}
                  </p>
                )}
                <button
                  type="submit"
                  className="min-h-[44px] px-6 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold cursor-pointer"
                >
                  Save Verified Rescue Contact
                </button>
              </form>
            )}

            {rescueContacts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#34d399]/24 bg-[#07120c]/60 p-6 space-y-3 text-base text-[#ecfdf5]/82">
                <p className="font-display text-lg font-bold text-[#ecfdf5]">
                  No rescue contacts entered yet
                </p>
                <p className="leading-relaxed">
                  Because unverified phone numbers can delay help or connect callers with untrained handlers, this prototype ships with zero invented rescue numbers. Contact your official State Forest Department helpline, or dial{" "}
                  <a
                    href="tel:112"
                    className="font-bold text-[#fca5a5] underline"
                  >
                    112
                  </a>{" "}
                  if there is any immediate public safety risk.
                </p>
                <p className="text-base">
                  See also the Karnataka Forest Department rescue manual reference in the{" "}
                  <a
                    href="https://www.humaneworld.org/en/news/karnataka-forest-department-publishes"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-[#34d399]"
                  >
                    Source Library
                  </a>
                  .
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#34d399]/14 border border-[#34d399]/18 rounded-2xl overflow-hidden bg-[#07120c]/80">
                {rescueContacts.map((rc) => (
                  <div
                    key={rc.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-base text-[#ecfdf5]">
                        {rc.organisationName}
                      </p>
                      <p className="text-sm text-[#a7f3d0]/80">
                        {rc.district}, {rc.state} · User-provided source: {rc.source} · Date entered:{" "}
                        <span className="tabular-nums">{rc.lastCheckedDate}</span>
                      </p>
                      <p className="text-xs text-[#fbbf24]">Not independently verified by this app — confirm directly before use.</p>
                    </div>
                    <a
                      href={`tel:${rc.phone}`}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#040a07] text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
                    >
                      <Phone className="w-4 h-4" aria-hidden="true" />
                      <span>Call {rc.phone}</span>
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
