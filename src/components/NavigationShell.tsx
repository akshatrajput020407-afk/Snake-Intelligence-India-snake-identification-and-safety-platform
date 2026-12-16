import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  Compass,
  FileText,
  HeartPulse,
  HelpCircle,
  Home,
  Hospital,
  Library,
  Menu,
  MousePointerClick,
  Play,
  ShieldAlert,
  SlidersHorizontal,
  Trees,
  X,
} from "lucide-react";
import { AppRoute } from "../types";
import {
  ForestAmbientBackdrop,
  HeaderSnakeTrail,
  SnakeLogo,
} from "./BrandVisuals";

interface NavigationShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  forestBackdropEnabled: boolean;
  onToggleForestBackdrop: () => void;
  cursorSnakeEnabled: boolean;
  onToggleCursorSnake: () => void;
  onReplayLoader: () => void;
  isAdminAuthenticated?: boolean;
  children: React.ReactNode;
}

interface NavItem {
  id: AppRoute;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "primary" | "secondary";
}

const NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", shortLabel: "Home", icon: Home, group: "primary" },
  {
    id: "identify",
    label: "AI Scanner",
    shortLabel: "Scanner",
    icon: Compass,
    group: "primary",
  },
  {
    id: "directory",
    label: "Species",
    shortLabel: "Species",
    icon: BookOpen,
    group: "primary",
  },
  {
    id: "hospitals",
    label: "Hospitals",
    shortLabel: "Hospitals",
    icon: Hospital,
    group: "primary",
  },
  {
    id: "health",
    label: "Vet & Health",
    shortLabel: "Health",
    icon: HeartPulse,
    group: "secondary",
  },
  {
    id: "safety",
    label: "Safety & FAQs",
    shortLabel: "Safety",
    icon: ShieldAlert,
    group: "secondary",
  },
  {
    id: "sources",
    label: "Source Library",
    shortLabel: "Sources",
    icon: Library,
    group: "secondary",
  },
  {
    id: "readme",
    label: "About & Help",
    shortLabel: "Help",
    icon: HelpCircle,
    group: "secondary",
  },
];

export function NavigationShell({
  activeRoute,
  onNavigate,
  demoMode,
  onToggleDemoMode,
  forestBackdropEnabled,
  onToggleForestBackdrop,
  cursorSnakeEnabled,
  onToggleCursorSnake,
  onReplayLoader,
  isAdminAuthenticated = false,
  children,
}: NavigationShellProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [desktopResourcesOpen, setDesktopResourcesOpen] = useState(false);
  const [displayMenuOpen, setDisplayMenuOpen] = useState(false);
  const desktopResourcesRef = useRef<HTMLDivElement | null>(null);
  const displayMenuRef = useRef<HTMLDivElement | null>(null);

  const primaryTabs = NAV_ITEMS.filter((item) => item.group === "primary");
  const secondaryTabs = NAV_ITEMS.filter((item) => item.group === "secondary");
  const desktopRailTabs = NAV_ITEMS.slice(0, 6); // Home, AI Scanner, Species, Hospitals, Vet & Health, Safety & FAQs
  const desktopOverflowTabs = NAV_ITEMS.slice(6); // Source Library, About & Help

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        desktopResourcesRef.current &&
        !desktopResourcesRef.current.contains(target)
      ) {
        setDesktopResourcesOpen(false);
      }
      if (displayMenuRef.current && !displayMenuRef.current.contains(target)) {
        setDisplayMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDesktopResourcesOpen(false);
        setDisplayMenuOpen(false);
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const handleSelect = (route: AppRoute) => {
    onNavigate(route);
    setMoreOpen(false);
    setDesktopResourcesOpen(false);
    setDisplayMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#040a07] text-[#ecfdf5] flex flex-col relative overflow-x-clip">
      {/* Ambient Slowly Crossfading Forest Canopy + Snake-Scale Mesh + Canvas Fireflies */}
      <ForestAmbientBackdrop enabled={forestBackdropEnabled} />

      {/* Desktop Top Header & Horizontal Navigation Rail */}
      <header className="hidden lg:block sticky top-0 z-30 bg-[#040a07]/84 backdrop-blur-xl border-b border-[#34d399]/14">
        <div className="max-w-[1320px] mx-auto px-6 lg:px-8 pt-3.5 pb-3 space-y-2.5">
          {/* Row 1: Brand Identity + Display Controls + Primary SOS CTA */}
          <div className="flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => handleSelect("home")}
              className="flex items-center gap-3 text-left group cursor-pointer shrink-0"
            >
              <SnakeLogo
                className="w-9 h-9 shrink-0 transition-transform duration-200 group-hover:scale-105"
                tone="emerald"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-xl font-extrabold tracking-tight snake-shimmer whitespace-nowrap">
                    Snake Intelligence
                  </span>
                  <span className="font-mono text-xs font-semibold tracking-wide text-[#6ee7b7] border border-[#34d399]/28 bg-[#07120c]/90 px-2.5 py-0.5 rounded-md whitespace-nowrap">
                    India
                  </span>
                </div>
                <span className="text-xs tracking-wide text-[#a7f3d0]/78 block whitespace-nowrap mt-0.5">
                  Herpetology · AI Vision · Safe-Distance Support
                </span>
              </div>
            </button>

            <div className="flex items-center gap-3 shrink-0">
              {/* Visual & Demo Preferences Popover */}
              <div className="relative" ref={displayMenuRef}>
                <button
                  type="button"
                  onClick={() => setDisplayMenuOpen((prev) => !prev)}
                  aria-expanded={displayMenuOpen}
                  aria-haspopup="menu"
                  className={`min-h-[42px] px-4 py-2 rounded-xl border text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    demoMode
                      ? "border-[#f59e0b]/45 bg-[#f59e0b]/12 text-[#fbbf24]"
                      : "border-[#34d399]/22 bg-[#07120c]/88 hover:bg-[#10261b] text-[#ecfdf5]/90 hover:text-[#ecfdf5]"
                  }`}
                >
                  <SlidersHorizontal
                    className="w-4 h-4 text-[#34d399]"
                    aria-hidden="true"
                  />
                  <span>{demoMode ? "Display · Demo ON" : "Display"}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      displayMenuOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {displayMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-76 rounded-2xl glass-panel-elevated p-3.5 space-y-2.5 z-50"
                  >
                    <p className="px-2 pt-0.5 pb-1 font-mono text-xs font-semibold uppercase tracking-wider text-[#6ee7b7]">
                      Environment &amp; Preview Controls
                    </p>

                    <button
                      type="button"
                      onClick={onToggleForestBackdrop}
                      className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer flex items-center justify-between ${
                        forestBackdropEnabled
                          ? "bg-[#10261b]/85 text-[#a7f3d0] border-[#34d399]/28 hover:bg-[#10261b]"
                          : "bg-transparent text-[#ecfdf5]/75 border-[#34d399]/16 hover:bg-[#10261b]/50"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Trees className="w-3.5 h-3.5 text-[#34d399]" aria-hidden="true" />
                        <span>Forest &amp; Fireflies</span>
                      </span>
                      <span className="font-mono text-[11px]">
                        {forestBackdropEnabled ? "ON" : "OFF"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onToggleCursorSnake}
                      className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer flex items-center justify-between ${
                        cursorSnakeEnabled
                          ? "bg-[#10261b]/85 text-[#a7f3d0] border-[#34d399]/28 hover:bg-[#10261b]"
                          : "bg-transparent text-[#ecfdf5]/75 border-[#34d399]/16 hover:bg-[#10261b]/50"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <MousePointerClick
                          className="w-3.5 h-3.5 text-[#34d399]"
                          aria-hidden="true"
                        />
                        <span>Cursor Snake</span>
                      </span>
                      <span className="font-mono text-[11px]">
                        {cursorSnakeEnabled ? "ON" : "OFF"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onToggleDemoMode}
                      className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer flex items-center justify-between ${
                        demoMode
                          ? "bg-[#f59e0b]/20 text-[#fbbf24] border-[#f59e0b]/50"
                          : "bg-transparent text-[#ecfdf5]/75 border-[#34d399]/16 hover:bg-[#10261b]/50"
                      }`}
                    >
                      <span>Demo Sample Mode</span>
                      <span className="font-mono text-[11px]">
                        {demoMode ? "ON" : "OFF"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDisplayMenuOpen(false);
                        onReplayLoader();
                      }}
                      className="w-full min-h-[36px] px-3 py-1.5 rounded-xl text-[11px] font-mono text-[#ecfdf5]/80 hover:text-[#34d399] border border-[#34d399]/16 hover:border-[#34d399]/36 bg-transparent hover:bg-[#10261b]/55 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-3 h-3 text-[#34d399]" aria-hidden="true" />
                      <span>Replay Snake Loader</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Dedicated High-Contrast SOS Action */}
              <button
                type="button"
                onClick={() => handleSelect("sos")}
                className={`min-h-[42px] px-4 py-2 rounded-xl font-semibold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 btn-sos-primary ${
                  activeRoute === "sos" ? "ring-2 ring-[#fda4af]" : ""
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>SOS Emergency</span>
              </button>
            </div>
          </div>

          {/* Row 2: Sleek Bordered Horizontal Navigation Rail */}
          <nav
            aria-label="Primary desktop navigation"
            className="nav-rail-shell rounded-2xl p-1.5 flex items-center justify-between gap-1.5"
          >
            <div className="flex items-center gap-1 flex-1 min-w-0">
              {desktopRailTabs.map((item) => {
                const Icon = item.icon;
                const isActive = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-xl text-sm flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? "bg-[#10b981]/18 text-[#ecfdf5] font-semibold border border-[#34d399]/48 emerald-glow"
                        : "text-[#ecfdf5]/82 hover:bg-[#10261b]/70 hover:text-[#ecfdf5] font-medium border border-transparent"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-[#34d399]" : "text-[#34d399]/75"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Overflow Menu for Source Library & About */}
            <div className="relative shrink-0" ref={desktopResourcesRef}>
              <button
                type="button"
                onClick={() => setDesktopResourcesOpen((prev) => !prev)}
                aria-expanded={desktopResourcesOpen}
                aria-haspopup="menu"
                className={`min-h-[42px] px-4 py-2 rounded-xl text-sm flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  desktopOverflowTabs.some((t) => t.id === activeRoute)
                    ? "bg-[#10b981]/18 text-[#ecfdf5] font-semibold border border-[#34d399]/48 emerald-glow"
                    : "text-[#ecfdf5]/82 hover:bg-[#10261b]/70 hover:text-[#ecfdf5] font-medium border border-transparent"
                }`}
              >
                <Library className="w-4 h-4 text-[#34d399]/80 shrink-0" aria-hidden="true" />
                <span>Docs</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    desktopResourcesOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {desktopResourcesOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-2xl glass-panel-elevated p-2 space-y-1 z-50"
                >
                  {desktopOverflowTabs.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeRoute === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                          isActive
                            ? "bg-[#10b981]/18 text-[#34d399] font-semibold"
                            : "text-[#ecfdf5]/90 hover:bg-[#10261b]"
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#34d399] shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>
        </div>

        <HeaderSnakeTrail />
      </header>

      {/* Mobile Compact Top Header (52px) with Animated Snake Trail underneath */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-[#07120c]/92 backdrop-blur-xl text-[#ecfdf5] border-b border-[#34d399]/16 px-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleSelect("home")}
          className="flex items-center gap-2.5 min-h-[44px] cursor-pointer"
        >
          <SnakeLogo className="w-7 h-7 shrink-0" tone="emerald" />
          <span className="font-display text-base font-bold tracking-tight snake-shimmer whitespace-nowrap">
            Snake Intelligence
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSelect("sos")}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl btn-sos-primary text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>SOS 112</span>
        </button>

        <HeaderSnakeTrail />
      </header>

      {/* Main Content Canvas */}
      <main className="relative z-10 flex-1 pb-24 lg:pb-12 min-w-0">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 animate-panel-enter">
          {children}
        </div>

        {/* Quiet Editorial Footer */}
        <footer className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6 mt-12 border-t border-[#34d399]/16 text-sm text-[#ecfdf5]/78">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-sm text-[#a7f3d0]/80">
              Educational guidance only · India emergency 108 / 112 · Never handle a snake to identify it
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => handleSelect("sources")}
                className="underline decoration-[#34d399]/40 hover:text-[#34d399] cursor-pointer min-h-[36px]"
              >
                Sources
              </button>
              <button
                type="button"
                onClick={() => handleSelect("readme")}
                className="underline decoration-[#34d399]/40 hover:text-[#34d399] cursor-pointer min-h-[36px]"
              >
                About &amp; Limitations
              </button>
              <button
                type="button"
                onClick={() => handleSelect("sos")}
                className="font-semibold text-[#fda4af] underline hover:text-[#f43f5e] cursor-pointer min-h-[36px]"
              >
                SOS Emergency
              </button>
              <button
                type="button"
                onClick={() => handleSelect("workspace")}
                className="font-mono text-xs text-[#ecfdf5]/65 hover:text-[#34d399] cursor-pointer min-h-[36px]"
              >
                {isAdminAuthenticated ? "Admin (Active)" : "Admin"}
              </button>
            </div>
          </div>
        </footer>
      </main>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#07120c]/95 backdrop-blur-xl border-t border-[#34d399]/18 pb-safe"
        aria-label="Mobile bottom navigation"
      >
        <div className="grid grid-cols-5 h-[64px] items-center">
          {primaryTabs.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`h-full flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                  isActive ? "text-[#34d399] font-semibold" : "text-[#ecfdf5]/75"
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${isActive ? "stroke-[2.3]" : "stroke-[1.8]"}`}
                  aria-hidden="true"
                />
                <span className="text-xs leading-none whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className={`h-full flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
              secondaryTabs.some((t) => t.id === activeRoute)
                ? "text-[#34d399] font-semibold"
                : "text-[#ecfdf5]/75"
            }`}
          >
            <Menu className="w-5 h-5 stroke-[1.9]" aria-hidden="true" />
            <span className="text-xs leading-none whitespace-nowrap">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Modules Bottom Sheet */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Additional modules"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-[#07120c] rounded-t-3xl border-t border-[#34d399]/22 px-5 pt-3 pb-8 space-y-4 max-h-[84vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-[#34d399]/30 rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#ecfdf5]">
                Education, Safety &amp; Research
              </h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#ecfdf5]/70 hover:bg-[#10261b] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="divide-y divide-[#34d399]/10 border border-[#34d399]/15 rounded-2xl bg-[#0b1a12] overflow-hidden">
              {secondaryTabs.map((item) => {
                const Icon = item.icon;
                const isActive = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-left cursor-pointer ${
                      isActive
                        ? "bg-[#10b981]/18 text-[#34d399] font-semibold"
                        : "text-[#ecfdf5] hover:bg-[#10261b]"
                    }`}
                  >
                    <span className="flex items-center gap-3 text-sm">
                      <Icon className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    <FileText className="w-4 h-4 text-[#ecfdf5]/30" aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="flex items-center justify-between p-4 rounded-2xl border border-[#34d399]/15 bg-[#0b1a12]">
                <div>
                  <p className="text-sm font-semibold text-[#ecfdf5]">Forest &amp; Fireflies</p>
                  <p className="text-xs text-[#ecfdf5]/65">
                    Toggle crossfading canopy background and floating fireflies
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleForestBackdrop}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-mono font-semibold cursor-pointer ${
                    forestBackdropEnabled
                      ? "bg-[#10b981] text-[#040a07]"
                      : "border border-[#34d399]/30 text-[#ecfdf5]"
                  }`}
                >
                  {forestBackdropEnabled ? "ON" : "OFF"}
                </button>
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl border border-[#34d399]/15 bg-[#0b1a12]">
                <div>
                  <p className="text-sm font-semibold text-[#ecfdf5]">Cursor Snake</p>
                  <p className="text-xs text-[#ecfdf5]/65">
                    Toggle interactive emerald cursor trail
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleCursorSnake}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-mono font-semibold cursor-pointer ${
                    cursorSnakeEnabled
                      ? "bg-[#10b981] text-[#040a07]"
                      : "border border-[#34d399]/30 text-[#ecfdf5]"
                  }`}
                >
                  {cursorSnakeEnabled ? "ON" : "OFF"}
                </button>
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl border border-[#34d399]/15 bg-[#0b1a12]">
                <div>
                  <p className="text-sm font-semibold text-[#ecfdf5]">Demo Sample Mode</p>
                  <p className="text-xs text-[#ecfdf5]/65">
                    Load clearly labelled fictional samples to preview matching
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleDemoMode}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-mono font-semibold cursor-pointer ${
                    demoMode
                      ? "bg-[#f59e0b] text-[#040a07]"
                      : "border border-[#34d399]/30 text-[#ecfdf5]"
                  }`}
                >
                  {demoMode ? "ON" : "OFF"}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onReplayLoader();
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl border border-[#34d399]/25 bg-[#0b1a12] hover:bg-[#10261b] text-xs font-mono text-[#34d399] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Replay Animated Snake Loader</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
