import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";

interface AdminStatusPayload {
  authMode: "env_passcode" | "bootstrap";
  adminConfigured: boolean;
  requiresSetup: boolean;
  bootstrapAllowed?: boolean;
}

interface AdminWorkspaceGateProps {
  adminToken: string | null;
  onAuthenticated: (token: string, authMode: string) => void;
  onSessionInvalid: () => void;
  onExitToPublic: () => void;
  children: React.ReactNode;
}

export function AdminWorkspaceGate({
  adminToken,
  onAuthenticated,
  onSessionInvalid,
  onExitToPublic,
  children,
}: AdminWorkspaceGateProps) {
  const [statusLoading, setStatusLoading] = useState<boolean>(true);
  const [sessionVerified, setSessionVerified] = useState<boolean>(false);
  const [adminStatus, setAdminStatus] = useState<AdminStatusPayload | null>(null);
  const [passcode, setPasscode] = useState<string>("");
  const [confirmPasscode, setConfirmPasscode] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const fetchStatus = useCallback(async () => {
    setStatusLoading(true);
    setErrorMessage("");
    try {
      const resp = await fetch("/api/admin/status", { cache: "no-store" });
      if (!resp.ok) {
        throw new Error(`Unable to check admin status (HTTP ${resp.status}).`);
      }
      const data = (await resp.json()) as AdminStatusPayload;
      setAdminStatus(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not verify administrator authentication status."
      );
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const verifyCurrentSession = useCallback(
    async (token: string) => {
      setStatusLoading(true);
      try {
        const resp = await fetch("/api/admin/session", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (!resp.ok) {
          setSessionVerified(false);
          onSessionInvalid();
          await fetchStatus();
          return;
        }
        setSessionVerified(true);
      } catch {
        setSessionVerified(false);
        onSessionInvalid();
        await fetchStatus();
      } finally {
        setStatusLoading(false);
      }
    },
    [fetchStatus, onSessionInvalid]
  );

  useEffect(() => {
    if (adminToken) {
      verifyCurrentSession(adminToken);
    } else {
      setSessionVerified(false);
      fetchStatus();
    }
  }, [adminToken, verifyCurrentSession, fetchStatus]);

  useEffect(() => {
    if (!adminToken) return;
    const handleFocus = () => {
      verifyCurrentSession(adminToken);
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [adminToken, verifyCurrentSession]);

  const handleBootstrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (passcode.trim().length < 8) {
      setErrorMessage(
        "Choose an administrator passcode of at least 8 characters."
      );
      return;
    }
    if (passcode !== confirmPasscode) {
      setErrorMessage("The two passcode entries do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch("/api/admin/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const payload = (await resp.json()) as {
        token?: string;
        authMode?: string;
        error?: string;
      };
      if (!resp.ok || !payload.token) {
        if (resp.status === 409) {
          await fetchStatus();
        }
        throw new Error(
          payload.error || `Setup failed (HTTP ${resp.status}).`
        );
      }
      setPasscode("");
      setConfirmPasscode("");
      onAuthenticated(payload.token, payload.authMode || "bootstrap");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not initialize admin access."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    if (!passcode) {
      setErrorMessage("Enter your administrator passcode.");
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const payload = (await resp.json()) as {
        token?: string;
        authMode?: string;
        error?: string;
      };
      if (!resp.ok || !payload.token) {
        if (resp.status === 409) {
          await fetchStatus();
        }
        throw new Error(
          payload.error || `Sign-in failed (HTTP ${resp.status}).`
        );
      }
      setPasscode("");
      onAuthenticated(payload.token, payload.authMode || "env_passcode");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Sign-in failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (adminToken && sessionVerified) {
    return <>{children}</>;
  }

  return (
    <div className="max-w-xl mx-auto py-8 sm:py-12 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExitToPublic}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#34d399]/22 bg-[#07120c] hover:bg-[#10261b] text-xs font-semibold text-[#ecfdf5] inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
          <span>Return to Public App</span>
        </button>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#34d399]/80">
          Restricted Governance Route
        </span>
      </div>

      <div className="glass-panel-elevated rounded-2xl border border-[#34d399]/28 p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#10b981]/14 border border-[#34d399]/35 flex items-center justify-center text-[#34d399] shrink-0">
            {adminStatus?.requiresSetup ? (
              <KeyRound className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Lock className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#34d399]">
              Server-Verified Administrator Access
            </p>
            <h1 className="font-display text-2xl font-bold text-[#ecfdf5]">
              {statusLoading
                ? "Checking Administrator Session..."
                : adminStatus?.requiresSetup
                  ? "Initialize Research Workspace Passcode"
                  : "Administrator Sign-In"}
            </h1>
            <p className="text-xs text-[#ecfdf5]/72 leading-relaxed">
              Research dataset imports, audit exports, and public species photograph approvals are restricted to authenticated administrators. Session tokens stay in memory only and are never saved to browser storage.
            </p>
          </div>
        </div>

        {statusLoading ? (
          <div className="rounded-xl bg-[#07120c]/90 border border-[#34d399]/18 p-5 flex items-center gap-3 text-xs text-[#ecfdf5]/80">
            <Loader2
              className="w-4 h-4 animate-spin text-[#34d399] shrink-0"
              aria-hidden="true"
            />
            <span>Verifying administrator status with the server...</span>
          </div>
        ) : adminStatus?.requiresSetup && adminStatus.bootstrapAllowed === false ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#f59e0b]/10 border border-[#f59e0b]/30 p-4 text-sm text-[#fde68a] leading-relaxed">
              <strong className="font-semibold">Administrator setup is not configured.</strong>
              <p className="mt-2">
                For security, the first administrator passcode cannot be created from a public production page. Ask the project owner to set <span className="font-mono">ADMIN_PASSCODE</span> in the server's private environment secrets, then reload this page.
              </p>
            </div>
            {errorMessage && (
              <div role="alert" className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-3.5 text-xs text-[#fecaca]">
                {errorMessage}
              </div>
            )}
          </div>
        ) : adminStatus?.requiresSetup ? (
          <form onSubmit={handleBootstrapSubmit} className="space-y-4">
            <div className="rounded-xl bg-[#f59e0b]/10 border border-[#f59e0b]/30 p-3.5 text-xs text-[#fde68a] leading-relaxed">
              <strong className="font-semibold">First-run setup:</strong> No{" "}
              <span className="font-mono">ADMIN_PASSCODE</span> environment secret is configured yet. Create a one-time server session passcode (minimum 8 characters) to lock this workspace, or configure{" "}
              <span className="font-mono">ADMIN_PASSCODE</span> in Settings &gt; Secrets before sharing or publishing.
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-bootstrap-passcode"
                className="block text-xs font-semibold text-[#ecfdf5]/85"
              >
                New Administrator Passcode
              </label>
              <input
                id="admin-bootstrap-passcode"
                type="password"
                autoComplete="new-password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#07120c] border border-[#34d399]/25 focus:border-[#34d399] focus:outline-none text-sm text-[#ecfdf5]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-bootstrap-confirm"
                className="block text-xs font-semibold text-[#ecfdf5]/85"
              >
                Confirm Passcode
              </label>
              <input
                id="admin-bootstrap-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="Re-enter administrator passcode"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#07120c] border border-[#34d399]/25 focus:border-[#34d399] focus:outline-none text-sm text-[#ecfdf5]"
                required
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-3.5 text-xs text-[#fecaca] flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] disabled:opacity-60 text-sm font-bold text-[#040a07] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {submitting ? "Activating Admin Access..." : "Set Passcode & Enter Workspace"}
              </span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-login-passcode"
                className="block text-xs font-semibold text-[#ecfdf5]/85"
              >
                Administrator Passcode
              </label>
              <input
                id="admin-login-passcode"
                type="password"
                autoComplete="current-password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter administrator passcode"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#07120c] border border-[#34d399]/25 focus:border-[#34d399] focus:outline-none text-sm text-[#ecfdf5]"
                required
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl bg-[#ef4444]/14 border border-[#ef4444]/35 p-3.5 text-xs text-[#fecaca] flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#34d399] disabled:opacity-60 text-sm font-bold text-[#040a07] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{submitting ? "Verifying..." : "Sign In to Research Workspace"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
