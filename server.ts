import "dotenv/config";
import crypto from "crypto";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import fs from "fs";
import path from "path";
import { performance } from "perf_hooks";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_VISION_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_VISION_MODEL = "gemini-4-hydrogen";
const PRIMARY_TIMEOUT_MS = 11000;
const RETRY_TIMEOUT_MS = 10000;
const FALLBACK_TIMEOUT_MS = 8000;

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6 MB binary
const MAX_DECODED_BYTES = 5.5 * 1024 * 1024;
const MAX_CATALOG_ITEMS = 120;
const MAX_CATALOG_CACHE = 8;

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString("hex");
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

let bootstrappedAdminHash: string | null = null;
const revokedTokenIds = new Set<string>();
const failedLoginAttempts = new Map<string, { count: number; resetAt: number }>();
const visionRequestAttempts = new Map<string, { count: number; resetAt: number }>();
const VISION_RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_VISION_REQUESTS_PER_WINDOW = 8;

let cachedAiKey: string | null = null;
let cachedAiClient: GoogleGenAI | null = null;

interface CatalogEntryInput {
  recordId: string;
  collection: "starter" | "field_guide";
  commonName: string;
  scientificName: string;
  verificationStatus: string;
  family?: string;
  medicalSignificance?: string;
  venomWarning?: string;
  appearanceSummary?: string;
  habitatSummary?: string;
  distributionSummary?: string;
  lookAlikesSummary?: string;
}

interface PreparedCatalog {
  catalog: CatalogEntryInput[];
  catalogById: Map<string, CatalogEntryInput>;
  catalogBySci: Map<string, CatalogEntryInput>;
  catalogText: string;
}

const preparedCatalogCache = new Map<string, PreparedCatalog>();

interface ServerPhotoItem {
  id: string;
  scientificSpeciesName: string;
  reviewStatus: "PHOTO_APPROVED" | "CANDIDATE_UNREVIEWED";
  verificationStatus: string;
  imageUrl: string;
  originalSource: string;
  sourceUrl: string;
  photographerObserver: string;
  imageLicence: string;
  attribution: string;
  dateRetrieved: string;
  matchedTaxon: string;
}

interface ServerPhotoOverride {
  scientificName: string;
  approvedPhoto: ServerPhotoItem | null;
  rejectedCandidateIds: string[];
  updatedAt: string;
}

interface ServerAuditEntry {
  id: string;
  timestamp: string;
  action: string;
  dataset: string;
  summary: string;
}

interface PersistedAdminState {
  photoOverrides: Record<string, ServerPhotoOverride>;
  auditLog: ServerAuditEntry[];
}

const ADMIN_STATE_DIR = path.resolve(__dirname, "data");
const ADMIN_STATE_PATH = path.join(ADMIN_STATE_DIR, "admin-state.json");

function loadAdminState(): PersistedAdminState {
  try {
    if (fs.existsSync(ADMIN_STATE_PATH)) {
      const raw = fs.readFileSync(ADMIN_STATE_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<PersistedAdminState>;
      return {
        photoOverrides:
          parsed.photoOverrides && typeof parsed.photoOverrides === "object"
            ? parsed.photoOverrides
            : {},
        auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
      };
    }
  } catch {
    // Fallback cleanly to empty in-memory state if unreadable
  }
  return { photoOverrides: {}, auditLog: [] };
}

const adminState: PersistedAdminState = loadAdminState();

function persistAdminState(): void {
  try {
    fs.mkdirSync(ADMIN_STATE_DIR, { recursive: true });
    fs.writeFileSync(ADMIN_STATE_PATH, JSON.stringify(adminState, null, 2), "utf8");
  } catch {
    // Keep running in memory if container filesystem is read-only
  }
}

function normalizeSpeciesKey(scientificName: string): string {
  return scientificName
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type ScannerClassificationStatus =
  | "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION"
  | "SNAKE_DETECTED_SPECIES_UNCERTAIN"
  | "SNAKE_DETECTED_NO_INDIAN_MATCH"
  | "NO_SNAKE_DETECTED"
  | "IMAGE_TOO_UNCLEAR";

interface RawGeminiCandidate {
  recordId?: string;
  scientificName?: string;
  supportingVisibleFeatures?: unknown;
  similarLookingAlternatives?: unknown;
  cautionNote?: unknown;
}

interface RawGeminiVisionResult {
  snakeVisible?: unknown;
  classificationStatus?: unknown;
  outsideIndianCatalog?: unknown;
  imageTooUnclear?: unknown;
  visibleColours?: unknown;
  visiblePatterns?: unknown;
  visibleSetting?: unknown;
  apparentBuild?: unknown;
  observationalSummary?: unknown;
  broadVisualGroupCue?: unknown;
  limitationsNote?: unknown;
  insufficientInformation?: unknown;
  insufficientReason?: unknown;
  possibleCandidates?: unknown;
  similarLookingAlternatives?: unknown;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  if (cachedAiClient && cachedAiKey === apiKey) {
    return cachedAiClient;
  }
  cachedAiKey = apiKey;
  cachedAiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  return cachedAiClient;
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || "").trim();
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function hashPasscodeScrypt(passcode: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(passcode, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPasscodeScrypt(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, hexKey] = parts;
  if (!salt || !hexKey) return false;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(hexKey, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signAdminToken(authMode: "env_passcode" | "bootstrap"): {
  token: string;
  expiresAt: number;
} {
  const now = Date.now();
  const expiresAt = now + TOKEN_TTL_MS;
  const payload = {
    jti: crypto.randomUUID(),
    role: "admin",
    authMode,
    iat: now,
    exp: expiresAt,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encodedPayload)
    .digest("base64url");
  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt,
  };
}

function verifyAdminToken(token: string): {
  valid: boolean;
  jti?: string;
  authMode?: string;
  expiresAt?: number;
} {
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return { valid: false };

  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encodedPayload)
    .digest("base64url");

  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as {
      jti?: string;
      role?: string;
      authMode?: string;
      exp?: number;
    };
    if (decoded.role !== "admin" || !decoded.jti || !decoded.exp) {
      return { valid: false };
    }
    if (Date.now() > decoded.exp) {
      return { valid: false };
    }
    if (revokedTokenIds.has(decoded.jti)) {
      return { valid: false };
    }
    return {
      valid: true,
      jti: decoded.jti,
      authMode: decoded.authMode,
      expiresAt: decoded.exp,
    };
  } catch {
    return { valid: false };
  }
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return "";
  return header.slice(7).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: "Admin authentication required." });
    return;
  }
  const verified = verifyAdminToken(token);
  if (!verified.valid) {
    res.status(401).json({ error: "Invalid or expired admin session token." });
    return;
  }
  (req as Request & { adminSession?: typeof verified }).adminSession = verified;
  next();
}

function checkLoginRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const rec = failedLoginAttempts.get(clientKey);
  if (!rec || now > rec.resetAt) {
    return true;
  }
  return rec.count < 10;
}

function recordFailedLogin(clientKey: string): void {
  const now = Date.now();
  const rec = failedLoginAttempts.get(clientKey);
  if (!rec || now > rec.resetAt) {
    failedLoginAttempts.set(clientKey, { count: 1, resetAt: now + 5 * 60 * 1000 });
  } else {
    rec.count += 1;
  }
}

function clearFailedLogin(clientKey: string): void {
  failedLoginAttempts.delete(clientKey);
}

function consumeVisionRateLimit(
  clientKey: string
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  if (visionRequestAttempts.size > 2000) {
    for (const [key, value] of visionRequestAttempts) {
      if (now >= value.resetAt) visionRequestAttempts.delete(key);
    }
  }
  const existing = visionRequestAttempts.get(clientKey);

  if (!existing || now >= existing.resetAt) {
    visionRequestAttempts.set(clientKey, {
      count: 1,
      resetAt: now + VISION_RATE_LIMIT_WINDOW_MS,
    });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= MAX_VISION_REQUESTS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

function cleanShortString(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.replace(/\s+/g, " ").trim().slice(0, maxLen);
}

function cleanStringArray(val: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(val)) return [];
  const out: string[] = [];
  for (const item of val) {
    const cleaned = cleanShortString(item, maxLen);
    if (cleaned && !out.includes(cleaned)) {
      out.push(cleaned);
    }
    if (out.length >= maxItems) break;
  }
  return out;
}

function sanitizeCatalog(rawCatalog: unknown): CatalogEntryInput[] {
  if (!Array.isArray(rawCatalog)) return [];
  const seen = new Set<string>();
  const sanitized: CatalogEntryInput[] = [];

  for (const item of rawCatalog) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const recordId = cleanShortString(obj.recordId, 80);
    const commonName = cleanShortString(obj.commonName, 120);
    const scientificName = cleanShortString(obj.scientificName, 140);
    const verificationStatus = cleanShortString(obj.verificationStatus, 100);
    const collection = obj.collection === "field_guide" ? "field_guide" : "starter";

    if (!recordId || !commonName || !scientificName) continue;
    const key = `${collection}:${recordId.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    sanitized.push({
      recordId,
      collection,
      commonName,
      scientificName,
      verificationStatus: verificationStatus || "UNVERIFIED",
      family: cleanShortString(obj.family, 80) || undefined,
      medicalSignificance: cleanShortString(obj.medicalSignificance, 60) || undefined,
      venomWarning: cleanShortString(obj.venomWarning, 240) || undefined,
      appearanceSummary: cleanShortString(obj.appearanceSummary, 240) || undefined,
      habitatSummary: cleanShortString(obj.habitatSummary, 160) || undefined,
      distributionSummary: cleanShortString(obj.distributionSummary, 180) || undefined,
      lookAlikesSummary: cleanShortString(obj.lookAlikesSummary, 180) || undefined,
    });

    if (sanitized.length >= MAX_CATALOG_ITEMS) break;
  }

  return sanitized;
}

function getOrPrepareCatalog(rawCatalog: unknown): PreparedCatalog {
  let cacheKey = "empty";
  if (Array.isArray(rawCatalog) && rawCatalog.length > 0) {
    try {
      const serialized = JSON.stringify(rawCatalog);
      cacheKey = crypto.createHash("sha256").update(serialized).digest("hex");
      const hit = preparedCatalogCache.get(cacheKey);
      if (hit) {
        preparedCatalogCache.delete(cacheKey);
        preparedCatalogCache.set(cacheKey, hit);
        return hit;
      }
    } catch {
      cacheKey = "";
    }
  } else {
    const emptyHit = preparedCatalogCache.get("empty");
    if (emptyHit) return emptyHit;
  }

  const catalog = sanitizeCatalog(rawCatalog);
  const catalogById = new Map<string, CatalogEntryInput>();
  const catalogBySci = new Map<string, CatalogEntryInput>();

  for (const entry of catalog) {
    catalogById.set(entry.recordId.toLowerCase(), entry);
    const sciKey = entry.scientificName.toLowerCase();
    if (!catalogBySci.has(sciKey)) {
      catalogBySci.set(sciKey, entry);
    }
  }

  const catalogText =
    catalog.length > 0
      ? catalog
          .map((entry) => {
            const note = entry.appearanceSummary
              ? entry.appearanceSummary.slice(0, 80)
              : "";
            const extras = [
              entry.family || "",
              note,
              entry.habitatSummary ? `Hab: ${entry.habitatSummary.slice(0, 40)}` : "",
            ]
              .filter(Boolean)
              .join(" | ");
            return `- [${entry.recordId}] ${entry.commonName} (${entry.scientificName})${extras ? ` — ${extras}` : ""}`;
          })
          .join("\n")
      : "(No local species catalog records were supplied.)";

  const prepared: PreparedCatalog = {
    catalog,
    catalogById,
    catalogBySci,
    catalogText,
  };

  if (cacheKey) {
    if (preparedCatalogCache.size >= MAX_CATALOG_CACHE) {
      const oldestKey = preparedCatalogCache.keys().next().value;
      if (oldestKey) preparedCatalogCache.delete(oldestKey);
    }
    preparedCatalogCache.set(cacheKey, prepared);
  }

  return prepared;
}

function isValidBase64Image(raw: string): {
  valid: boolean;
  cleaned: string;
  approxBytes: number;
} {
  const cleaned = raw.replace(/\s+/g, "");
  if (!cleaned || cleaned.length > MAX_BASE64_LENGTH) {
    return { valid: false, cleaned: "", approxBytes: 0 };
  }
  if (!/^[A-Za-z0-9+/]+=*$/.test(cleaned)) {
    return { valid: false, cleaned: "", approxBytes: 0 };
  }
  const padding = cleaned.endsWith("==") ? 2 : cleaned.endsWith("=") ? 1 : 0;
  const approxBytes = Math.floor((cleaned.length * 3) / 4) - padding;
  if (approxBytes <= 0 || approxBytes > MAX_DECODED_BYTES) {
    return { valid: false, cleaned: "", approxBytes };
  }
  return { valid: true, cleaned, approxBytes };
}

function parseJsonResponse(rawText: string): RawGeminiVisionResult {
  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(unfenced) as RawGeminiVisionResult;
}

const VISION_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    snakeVisible: {
      type: "boolean",
      description:
        "True ONLY if a real snake is visibly present in the photograph; false when no snake is present (people, empty scenery, lizard, stick, rope) or when image quality is too degraded to tell whether a snake is present.",
    },
    classificationStatus: {
      type: "string",
      enum: [
        "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION",
        "SNAKE_DETECTED_SPECIES_UNCERTAIN",
        "SNAKE_DETECTED_NO_INDIAN_MATCH",
        "NO_SNAKE_DETECTED",
        "IMAGE_TOO_UNCLEAR",
      ],
      description:
        "Exact classification category: SNAKE_DETECTED_POSSIBLE_IDENTIFICATION (snake clearly visible and matches 1-3 Indian catalog entries), SNAKE_DETECTED_SPECIES_UNCERTAIN (snake clearly visible, plausibly local or ambiguous angle/detail so species remains uncertain), SNAKE_DETECTED_NO_INDIAN_MATCH (snake clearly visible and outside/incompatible with the Indian catalog, e.g. rattlesnake/exotic viper/coral/boa), NO_SNAKE_DETECTED (clear image with no snake present), IMAGE_TOO_UNCLEAR (extreme blur, darkness, tiny distant subject, or heavy occlusion prevents visual analysis).",
    },
    outsideIndianCatalog: {
      type: "boolean",
      description:
        "True ONLY when a snake is clearly visible AND exhibits traits of a non-Indian / exotic taxon or snake clearly not represented in the loaded Indian database; false otherwise.",
    },
    imageTooUnclear: {
      type: "boolean",
      description:
        "True ONLY when severe blur, extreme darkness/glare, heavy occlusion, or tiny pixel resolution prevents visual assessment; false when the image subject is reasonably visible.",
    },
    visibleColours: {
      type: "array",
      items: { type: "string" },
      description:
        "Broad visible colour categories from: Black, Dark Brown, Tan / Light Brown, Grey, Olive / Green, Yellow, Red / Rust, White / Cream, Mixed / Unclear.",
    },
    visiblePatterns: {
      type: "array",
      items: { type: "string" },
      description:
        "Broad visible pattern categories from: Solid / Uniform, Crossbands / Rings, Stripes, Blotches / Spots / Chains, Checkered / Netted, Speckled, Unclear.",
    },
    visibleSetting: {
      type: "string",
      description:
        "General visible setting such as Ground, Vegetation / Tree, Water / Wet edge, Building / Indoors, Road / Open area, or Unclear.",
    },
    apparentBuild: {
      type: "string",
      description:
        "Brief neutral visual note on apparent build (e.g., slender, medium, heavy-bodied, or unclear from image).",
    },
    observationalSummary: {
      type: "string",
      description:
        "2 to 3 plain-language sentences describing strictly what is visible in the image without claiming certainty or safety.",
    },
    broadVisualGroupCue: {
      type: "string",
      enum: [
        "",
        "Pit viper-like group",
        "Elapid-like group",
        "Colubrid-like group",
        "Python/boa-like group",
        "Other / unclear",
      ],
      description:
        "Optional broad morphology cue only, never an exact species identity. Use one of the listed broad groups only when multiple visible traits support that group; otherwise return an empty string. Do not infer geographic origin, venom status, or medical risk from this cue.",
    },
    limitationsNote: {
      type: "string",
      description:
        "Clear note on image quality, distance, lighting, angle, or occlusion limits and why photo observation alone cannot confirm identity.",
    },
    insufficientInformation: {
      type: "boolean",
      description:
        "True unless classificationStatus is SNAKE_DETECTED_POSSIBLE_IDENTIFICATION with concrete supporting traits.",
    },
    insufficientReason: {
      type: "string",
      description:
        "Plain-language explanation when insufficientInformation is true; empty string otherwise.",
    },
    similarLookingAlternatives: {
      type: "array",
      items: { type: "string" },
      description:
        "Broad visually similar species or groups that could be confused with the observed snake (empty array if no snake is visible).",
    },
    possibleCandidates: {
      type: "array",
      description:
        "At most 3 possible matches STRICTLY from the provided Snake Intelligence catalog where visible evidence supports them. Must be empty unless classificationStatus is SNAKE_DETECTED_POSSIBLE_IDENTIFICATION.",
      items: {
        type: "object",
        properties: {
          recordId: {
            type: "string",
            description: "Exact recordId copied from the provided catalog.",
          },
          scientificName: {
            type: "string",
            description: "Exact scientificName copied from the provided catalog.",
          },
          supportingVisibleFeatures: {
            type: "array",
            items: { type: "string" },
            description:
              "Specific visible morphological traits observed in the photo that support this candidate.",
          },
          similarLookingAlternatives: {
            type: "array",
            items: { type: "string" },
            description:
              "Similar-looking Indian snakes that can be confused with this candidate.",
          },
          cautionNote: {
            type: "string",
            description:
              "Brief cautious reminder about overlap or why expert confirmation is needed (never claim safe/harmless, never give percentages).",
          },
        },
        required: [
          "recordId",
          "scientificName",
          "supportingVisibleFeatures",
          "similarLookingAlternatives",
          "cautionNote",
        ],
      },
    },
  },
  required: [
    "snakeVisible",
    "classificationStatus",
    "outsideIndianCatalog",
    "imageTooUnclear",
    "visibleColours",
    "visiblePatterns",
    "visibleSetting",
    "apparentBuild",
    "observationalSummary",
    "broadVisualGroupCue",
    "limitationsNote",
    "insufficientInformation",
    "insufficientReason",
    "similarLookingAlternatives",
    "possibleCandidates",
  ],
};

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runVisionInteraction(
  ai: GoogleGenAI,
  model: string,
  thinkingLevel: "low" | "minimal",
  mimeType: string,
  imageBase64: string,
  systemInstruction: string,
  promptText: string,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const interaction = await ai.interactions.create(
      {
        model,
        store: false,
        system_instruction: systemInstruction,
        input: [
          {
            type: "image",
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: "text",
            text: promptText,
          },
        ],
        generation_config: {
          thinking_level: thinkingLevel,
          max_output_tokens: 900,
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: VISION_RESPONSE_SCHEMA,
        },
      },
      {
        retries: { strategy: "none" },
        timeout_ms: timeoutMs,
        signal: controller.signal,
      }
    );

    return (interaction.output_text ?? "").trim();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const name = err instanceof Error ? err.name : "";
    if (
      controller.signal.aborted ||
      name === "APIUserAbortError" ||
      name === "AbortError" ||
      msg.includes("Request aborted") ||
      msg.includes("timed out")
    ) {
      throw new Error(`UPSTREAM_TIMEOUT: ${model} exceeded ${timeoutMs}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function isRetryableUpstreamError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("UPSTREAM_TIMEOUT") ||
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("500") ||
    msg.includes("INTERNAL") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("ECONNRESET") ||
    msg.includes("ETIMEDOUT") ||
    msg.includes("fetch failed")
  );
}

function isNonFallbackAuthError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("API_KEY_INVALID") ||
    msg.includes("PERMISSION_DENIED") ||
    msg.includes("403")
  );
}

async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "10mb" }));

  // Avoid noisy /favicon.ico 404 logs in dev/preview tools
  app.get("/favicon.ico", (_req, res) => {
    res.status(204).end();
  });

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      experimentalVisionConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"
      ),
      visionModel: PRIMARY_VISION_MODEL,
      fallbackVisionModel: FALLBACK_VISION_MODEL,
    });
  });

  // --- Server-Verified Admin Auth Endpoints (Research Workspace & Photo Approval) ---
  app.get("/api/admin/status", (_req, res) => {
    const envPasscode = getEnvAdminPasscode();
    const authMode = envPasscode ? "env_passcode" : "bootstrap";
    const adminConfigured = Boolean(envPasscode || bootstrappedAdminHash);
    const bootstrapAllowed = process.env.NODE_ENV !== "production";
    res.json({
      authMode,
      adminConfigured,
      bootstrapAllowed,
      requiresSetup: !envPasscode && !bootstrappedAdminHash && bootstrapAllowed,
    });
  });

  app.post("/api/admin/bootstrap", (req, res) => {
    if (process.env.NODE_ENV === "production") {
      res.status(403).json({
        error:
          "First-run admin setup is disabled in production. Configure ADMIN_PASSCODE as a server-side secret, then sign in.",
      });
      return;
    }

    const envPasscode = getEnvAdminPasscode();
    if (envPasscode || bootstrappedAdminHash) {
      res.status(409).json({
        error: "Administrator passcode is already configured. Please sign in.",
      });
      return;
    }

    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode : "";
    if (passcode.trim().length < 8 || passcode.length > 128) {
      res.status(400).json({
        error: "Choose an administrator passcode between 8 and 128 characters.",
      });
      return;
    }

    bootstrappedAdminHash = hashPasscodeScrypt(passcode);
    const { token, expiresAt } = signAdminToken("bootstrap");
    res.status(201).json({
      token,
      expiresAt,
      authMode: "bootstrap",
      role: "admin",
    });
  });

  app.post("/api/admin/login", (req, res) => {
    const clientKey = req.ip || "local";
    if (!checkLoginRateLimit(clientKey)) {
      res.status(429).json({
        error: "Too many failed sign-in attempts. Please wait a few minutes and try again.",
      });
      return;
    }

    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode : "";
    if (!passcode) {
      res.status(400).json({ error: "Enter the administrator passcode." });
      return;
    }

    const envPasscode = getEnvAdminPasscode();
    let authorized = false;
    let authMode: "env_passcode" | "bootstrap" = "env_passcode";

    if (envPasscode) {
      authorized = crypto.timingSafeEqual(
        sha256Buffer(passcode),
        sha256Buffer(envPasscode)
      );
      authMode = "env_passcode";
    } else if (bootstrappedAdminHash) {
      authorized = verifyPasscodeScrypt(passcode, bootstrappedAdminHash);
      authMode = "bootstrap";
    } else {
      res.status(503).json({
        error:
          process.env.NODE_ENV === "production"
            ? "Administrator access is not configured. Set ADMIN_PASSCODE as a server-side secret before using the Research Workspace."
            : "Administrator passcode has not been initialized yet. Complete first-run setup.",
      });
      return;
    }

    if (!authorized) {
      recordFailedLogin(clientKey);
      res.status(401).json({ error: "Incorrect administrator passcode." });
      return;
    }

    clearFailedLogin(clientKey);
    const { token, expiresAt } = signAdminToken(authMode);
    res.json({
      token,
      expiresAt,
      authMode,
      role: "admin",
    });
  });

  app.post("/api/admin/logout", (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      const verified = verifyAdminToken(token);
      if (verified.valid && verified.jti) {
        revokedTokenIds.add(verified.jti);
      }
    }
    res.json({ ok: true });
  });

  app.get("/api/admin/session", requireAdmin, (req, res) => {
    const session = (
      req as Request & {
        adminSession?: { authMode?: string; expiresAt?: number };
      }
    ).adminSession;
    res.json({
      authenticated: true,
      role: "admin",
      authMode: session?.authMode ?? "unknown",
      expiresAt: session?.expiresAt ?? null,
    });
  });

  // --- Public Read-Only Admin Photo Overrides & Protected Admin Moderation Endpoints ---
  app.get("/api/photo-overrides", (_req, res) => {
    res.json({
      overrides: adminState.photoOverrides,
    });
  });

  app.get("/api/admin/photo-registry", requireAdmin, (_req, res) => {
    res.json({
      overrides: adminState.photoOverrides,
      count: Object.keys(adminState.photoOverrides).length,
    });
  });

  app.post("/api/admin/photo-review", requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const action = cleanShortString(body.action, 20);
    const scientificName = cleanShortString(body.scientificName, 140);

    if (!["approve", "unapprove", "reject"].includes(action)) {
      res.status(400).json({ error: "Invalid review action. Expected approve, unapprove, or reject." });
      return;
    }
    if (!scientificName) {
      res.status(400).json({ error: "scientificName is required." });
      return;
    }

    const key = normalizeSpeciesKey(scientificName);
    const existing: ServerPhotoOverride = adminState.photoOverrides[key] ?? {
      scientificName,
      approvedPhoto: null,
      rejectedCandidateIds: [],
      updatedAt: new Date().toISOString(),
    };

    const nowIso = new Date().toISOString();

    if (action === "approve") {
      const rawPhoto = body.photo as Record<string, unknown> | undefined;
      const imageUrl = cleanShortString(rawPhoto?.imageUrl, 500);
      const sourceUrl = cleanShortString(rawPhoto?.sourceUrl, 500);
      const photographerObserver = cleanShortString(rawPhoto?.photographerObserver, 180);
      const imageLicence = cleanShortString(rawPhoto?.imageLicence, 120);
      const attribution = cleanShortString(rawPhoto?.attribution, 260);
      const originalSource = cleanShortString(rawPhoto?.originalSource, 60) || "Curated Registry";
      const id = cleanShortString(rawPhoto?.id, 140) || `srv-${Date.now()}`;
      const matchedTaxon = cleanShortString(rawPhoto?.matchedTaxon, 140) || scientificName;
      const dateRetrieved = cleanShortString(rawPhoto?.dateRetrieved, 60) || nowIso;

      if (!imageUrl.startsWith("https://") || !photographerObserver || !imageLicence || !attribution) {
        res.status(400).json({
          error: "Approving a photo requires a valid https:// imageUrl, photographer, licence, and attribution.",
        });
        return;
      }

      const approvedPhoto: ServerPhotoItem = {
        id,
        scientificSpeciesName: scientificName,
        reviewStatus: "PHOTO_APPROVED",
        verificationStatus: `PHOTO_APPROVED — ${originalSource.toUpperCase()}`,
        imageUrl,
        originalSource,
        sourceUrl,
        photographerObserver,
        imageLicence,
        attribution,
        dateRetrieved,
        matchedTaxon,
      };

      const nextOverride: ServerPhotoOverride = {
        scientificName,
        approvedPhoto,
        rejectedCandidateIds: existing.rejectedCandidateIds.filter((rid) => rid !== id),
        updatedAt: nowIso,
      };
      adminState.photoOverrides[key] = nextOverride;
      adminState.auditLog.unshift({
        id: `srv-audit-${Date.now()}`,
        timestamp: nowIso,
        action: "Species Photo Approved",
        dataset: "Photo Metadata Registry",
        summary: `Approved ${originalSource} photograph (${imageLicence}) by ${photographerObserver} for ${scientificName}.`,
      });
      adminState.auditLog = adminState.auditLog.slice(0, 200);
      persistAdminState();
      res.json({ ok: true, override: nextOverride });
      return;
    }

    if (action === "unapprove") {
      const nextOverride: ServerPhotoOverride = {
        scientificName,
        approvedPhoto: null,
        rejectedCandidateIds: existing.rejectedCandidateIds,
        updatedAt: nowIso,
      };
      adminState.photoOverrides[key] = nextOverride;
      adminState.auditLog.unshift({
        id: `srv-audit-${Date.now()}`,
        timestamp: nowIso,
        action: "Species Photo Returned to Review",
        dataset: "Photo Metadata Registry",
        summary: `Returned approved photograph for ${scientificName} to CANDIDATE_UNREVIEWED.`,
      });
      adminState.auditLog = adminState.auditLog.slice(0, 200);
      persistAdminState();
      res.json({ ok: true, override: nextOverride });
      return;
    }

    // reject candidate
    const candidateId = cleanShortString(body.candidateId, 140);
    if (!candidateId) {
      res.status(400).json({ error: "candidateId is required to reject a candidate photo." });
      return;
    }
    const rejectedSet = new Set(existing.rejectedCandidateIds);
    rejectedSet.add(candidateId);
    const nextOverride: ServerPhotoOverride = {
      scientificName,
      approvedPhoto: existing.approvedPhoto,
      rejectedCandidateIds: Array.from(rejectedSet),
      updatedAt: nowIso,
    };
    adminState.photoOverrides[key] = nextOverride;
    adminState.auditLog.unshift({
      id: `srv-audit-${Date.now()}`,
      timestamp: nowIso,
      action: "Species Photo Candidate Rejected",
      dataset: "Photo Metadata Registry",
      summary: `Removed candidate photo (${candidateId}) for ${scientificName}.`,
    });
    adminState.auditLog = adminState.auditLog.slice(0, 200);
    persistAdminState();
    res.json({ ok: true, override: nextOverride });
  });

  app.get("/api/admin/audit", requireAdmin, (_req, res) => {
    res.json({
      entries: adminState.auditLog,
      count: adminState.auditLog.length,
    });
  });

  app.post("/api/admin/audit", requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const action = cleanShortString(body.action, 100);
    const dataset = cleanShortString(body.dataset, 100);
    const summary = cleanShortString(body.summary, 400);
    if (!action || !summary) {
      res.status(400).json({ error: "action and summary are required." });
      return;
    }
    const entry: ServerAuditEntry = {
      id: `srv-audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action,
      dataset: dataset || "Admin Workspace",
      summary,
    };
    adminState.auditLog.unshift(entry);
    adminState.auditLog = adminState.auditLog.slice(0, 200);
    persistAdminState();
    res.status(201).json({ ok: true, entry });
  });

  // --- Cached, Throttled, 429-Safe Species Photo Proxy (GBIF + iNaturalist + Wikimedia Commons) ---
  const PHOTO_PROXY_USER_AGENT =
    "SnakeIntelligence/1.0 (https://snake-intelligence.local; wildlife-educational-reference)";
  const PHOTO_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
  const PHOTO_EMPTY_TTL_MS = 30 * 60 * 1000;
  const WIKIMEDIA_MIN_INTERVAL_MS = 900;
  const DEFAULT_429_COOLDOWN_MS = 5 * 60 * 1000;

  const SERVER_PHOTO_SYNONYM_GROUPS: string[][] = [
    ["typhlops diardii", "argyrophis diardii"],
    ["typhlops beddomei", "gerrhopilus beddomei"],
    ["ramphotyphlops braminus", "indotyphlops braminus"],
    ["python reticulatus", "malayopython reticulatus", "broghammerus reticulatus"],
    ["gongylophis conicus", "eryx conicus"],
    ["elaphe prasina", "rhadinophis prasinus"],
    ["elaphe frenata", "rhadinophis frenatus"],
    ["elaphe porphyracea", "oreocryptophis porphyraceus"],
    ["orthriophis taeniurus", "elaphe taeniura"],
    ["orthriophis hodgsonii", "elaphe hodgsoni", "elaphe hodgsonii"],
    ["orthriophis cantoris", "elaphe cantoris"],
    ["coluber ladacensis", "platyceps ladacensis"],
    ["coluber gracilis", "platyceps gracilis"],
    ["coluber ventromaculatus", "platyceps ventromaculatus"],
    ["amphiesma venningi", "hebius venningi"],
    ["amphiesma khasiense", "hebius khasiensis"],
    ["amphiesma xenura", "hebius xenura"],
    ["fowlea piscator", "xenochrophis piscator"],
    ["ptyas mucosa", "ptyas mucosus"],
    ["coelognathus helena", "elaphe helena"],
    ["lycodon capucinus", "lycodon aulicus capucinus"],
    ["argyrogena fasciolata", "coluber fasciolatus"],
  ];

  const SERVER_EXCLUDED_NON_PHOTO =
    /(map|range|distribution|diagram|skull|skeleton|head[_\s-]?scale|scalation|logo|icon|chart|graph|stamp|museum|jar|preserved|ethanol|alcohol|holotype|syntype|lectotype|drawing|illustration|plate|lithograph|engraving|etching|woodcut|coat[_\s-]?of[_\s-]?arms|flag|coin|poster|book[_\s-]?cover|sign|warning|roadkill|dead[_\s-]?on[_\s-]?road|anatomy|dissection|fang[_\s-]?diagram|venom[_\s-]?gland)/i;

  const SERVER_ALLOWED_CC = new Set([
    "cc-by",
    "cc-by-sa",
    "cc-by-nc",
    "cc-by-nc-sa",
    "cc-by-nd",
    "cc-by-nc-nd",
    "cc0",
    "pd",
  ]);

  interface CachedSpeciesPhotoPayload {
    status: "ready" | "empty";
    candidates: Array<Record<string, unknown>>;
    sourcesChecked: string[];
    retrievedAt: string;
    wikimediaCooldownUntil: number | null;
    expiresAt: number;
  }

  const speciesPhotoProxyCache = new Map<string, CachedSpeciesPhotoPayload>();
  const speciesPhotoInflight = new Map<string, Promise<CachedSpeciesPhotoPayload>>();
  let wikimediaCooldownUntil = 0;
  let lastWikimediaCallAt = 0;

  function parseRetryAfterMs(headerVal: string | null): number {
    if (!headerVal) return DEFAULT_429_COOLDOWN_MS;
    const seconds = Number(headerVal.trim());
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(15 * 60 * 1000, Math.max(30 * 1000, seconds * 1000));
    }
    const parsedDate = Date.parse(headerVal);
    if (!Number.isNaN(parsedDate)) {
      const delta = parsedDate - Date.now();
      if (delta > 0) {
        return Math.min(15 * 60 * 1000, Math.max(30 * 1000, delta));
      }
    }
    return DEFAULT_429_COOLDOWN_MS;
  }

  function isValidHttpsPhotoUrlServer(rawUrl: string | undefined | null): boolean {
    if (!rawUrl) return false;
    const trimmed = rawUrl.trim();
    if (!trimmed.startsWith("https://") || /\s/.test(trimmed)) return false;
    const low = trimmed.toLowerCase();
    if (
      low.includes("archive.org/stream/") ||
      low.includes("/wiki/file:") ||
      low.endsWith(".html") ||
      low.endsWith(".htm")
    ) {
      return false;
    }
    return true;
  }

  function getServerTaxonSearchTerms(rawScientificName: string): {
    canonicalKey: string;
    searchBinomials: string[];
  } {
    const cleaned = rawScientificName
      .replace(/\([^)]*\)/g, " ")
      .replace(/[.,;:/]+/g, " ")
      .replace(/\b(sp|spp|cf|aff|sensu|lato|stricto)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    const tokens = cleaned.split(" ").filter((t) => /^[A-Za-z-]+$/.test(t));
    const binomial =
      tokens[0] && tokens[1]
        ? `${tokens[0]} ${tokens[1]}`.toLowerCase()
        : cleaned.toLowerCase();

    const aliasList: string[] = [];
    if (binomial) aliasList.push(binomial);
    for (const grp of SERVER_PHOTO_SYNONYM_GROUPS) {
      if (grp.includes(binomial)) {
        for (const item of grp) {
          if (!aliasList.includes(item)) aliasList.push(item);
        }
      }
    }
    return {
      canonicalKey: binomial || cleaned.toLowerCase(),
      searchBinomials: aliasList.slice(0, 3),
    };
  }

  async function fetchServerJson(
    url: string,
    provider: "gbif" | "inat" | "wikimedia"
  ): Promise<{ ok: boolean; status: number; data: unknown; retryAfterMs?: number }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      if (provider === "wikimedia") {
        if (Date.now() < wikimediaCooldownUntil) {
          return {
            ok: false,
            status: 429,
            data: null,
            retryAfterMs: wikimediaCooldownUntil - Date.now(),
          };
        }
        const elapsed = Date.now() - lastWikimediaCallAt;
        if (elapsed < WIKIMEDIA_MIN_INTERVAL_MS) {
          await sleepMs(WIKIMEDIA_MIN_INTERVAL_MS - elapsed);
        }
        lastWikimediaCallAt = Date.now();
      }

      const resp = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": PHOTO_PROXY_USER_AGENT,
          Accept: "application/json",
        },
      });

      if (resp.status === 429 || resp.status === 503) {
        const waitMs = parseRetryAfterMs(resp.headers.get("retry-after"));
        if (provider === "wikimedia") {
          wikimediaCooldownUntil = Math.max(wikimediaCooldownUntil, Date.now() + waitMs);
        }
        return { ok: false, status: resp.status, data: null, retryAfterMs: waitMs };
      }
      if (!resp.ok) {
        return { ok: false, status: resp.status, data: null };
      }
      const ctype = resp.headers.get("content-type") ?? "";
      if (!ctype.includes("json")) {
        return { ok: false, status: resp.status, data: null };
      }
      return { ok: true, status: resp.status, data: await resp.json() };
    } catch {
      return { ok: false, status: 0, data: null };
    } finally {
      clearTimeout(timer);
    }
  }

  function stripServerHtml(raw?: string): string {
    if (!raw) return "";
    return raw
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#039;/gi, "'")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isServerAcceptableLicence(text: string): boolean {
    if (!text) return false;
    const low = text.toLowerCase();
    if (
      low.includes("non-free") ||
      low.includes("fair use") ||
      low.includes("all rights reserved")
    ) {
      return false;
    }
    return (
      low.includes("cc") ||
      low.includes("creative commons") ||
      low.includes("public domain") ||
      low.includes("publicdomain") ||
      low.includes("cc0") ||
      low.includes("pd") ||
      low.includes("gfdl") ||
      low.includes("attribution")
    );
  }

  async function lookupSpeciesPhotosServer(
    rawScientificName: string
  ): Promise<CachedSpeciesPhotoPayload> {
    const retrievedAt = new Date().toISOString();
    const { searchBinomials } = getServerTaxonSearchTerms(rawScientificName);
    if (searchBinomials.length === 0) {
      return {
        status: "empty",
        candidates: [],
        sourcesChecked: [],
        retrievedAt,
        wikimediaCooldownUntil: wikimediaCooldownUntil > Date.now() ? wikimediaCooldownUntil : null,
        expiresAt: Date.now() + PHOTO_EMPTY_TTL_MS,
      };
    }

    const candidates: Array<Record<string, unknown>> = [];
    const seenUrls = new Set<string>();
    const sourcesChecked = new Set<string>();

    const pushItem = (item: Record<string, unknown>) => {
      const url = String(item.imageUrl || "");
      const thumb = String(item.src || url);
      if (!isValidHttpsPhotoUrlServer(url) || !isValidHttpsPhotoUrlServer(thumb)) return;
      if (seenUrls.has(url)) return;
      seenUrls.add(url);
      candidates.push(item);
    };

    // 1. iNaturalist Research-Grade CC-licensed observations first (fast, high quality, low 429)
    sourcesChecked.add("iNaturalist");
    for (const term of searchBinomials) {
      if (candidates.length >= 6) break;
      const inatParams = new URLSearchParams({
        taxon_name: term,
        quality_grade: "research",
        photos: "true",
        photo_license: "cc-by,cc-by-sa,cc-by-nc,cc-by-nc-sa,cc0",
        per_page: "6",
        order_by: "votes",
      });
      const inatResp = await fetchServerJson(
        `https://api.inaturalist.org/v1/observations?${inatParams.toString()}`,
        "inat"
      );
      const results =
        (inatResp.data as { results?: Array<Record<string, unknown>> } | null)?.results ?? [];
      for (const obs of results) {
        const taxon = obs.taxon as { name?: string } | undefined;
        const taxonName = (taxon?.name || "").trim();
        const taxonLower = taxonName.toLowerCase();
        if (taxonLower !== term && !taxonLower.startsWith(`${term} `)) continue;
        const photos = (obs.photos as Array<Record<string, unknown>> | undefined) ?? [];
        const licPhoto = photos.find(
          (p) =>
            typeof p.url === "string" &&
            SERVER_ALLOWED_CC.has(String(p.license_code || "").toLowerCase())
        );
        if (!licPhoto?.url) continue;
        const rawUrl = String(licPhoto.url);
        const mediumUrl = rawUrl.replace(/\/square\./i, "/medium.");
        const largeUrl = rawUrl.replace(/\/square\./i, "/large.");
        const licCode = String(licPhoto.license_code || "").toUpperCase().replace(/-/g, " ");
        const user = obs.user as { name?: string; login?: string } | undefined;
        const photographer = user?.name?.trim() || user?.login?.trim() || "Observer on iNaturalist";
        const attribution =
          typeof licPhoto.attribution === "string" && licPhoto.attribution.trim()
            ? `${licPhoto.attribution.trim()} via iNaturalist`
            : `${photographer} (${licCode}) via iNaturalist`;
        pushItem({
          id: `inat-obs-${obs.id}-${licPhoto.id ?? obs.id}`,
          imageUrl: largeUrl,
          src: mediumUrl,
          fullSrc: largeUrl,
          scientificSpeciesName: rawScientificName,
          originalSource: "iNaturalist",
          sourceName: "iNaturalist",
          sourceUrl:
            typeof obs.uri === "string" && obs.uri.startsWith("http")
              ? obs.uri
              : `https://www.inaturalist.org/observations/${obs.id}`,
          photographerObserver: photographer.slice(0, 140),
          photographer: photographer.slice(0, 140),
          imageLicence: licCode,
          licence: licCode,
          attribution: attribution.slice(0, 220),
          dateRetrieved: retrievedAt,
          reviewStatus: "CANDIDATE_UNREVIEWED",
          verificationStatus: "CANDIDATE_UNREVIEWED — INATURALIST RESEARCH-GRADE",
          matchedTaxon: taxonName || term,
          title: `${taxonName || term} observation #${obs.id}`,
        });
        if (candidates.length >= 6) break;
      }
      if (candidates.length > 0) break;
    }

    // 2. GBIF strict taxonomic match & occurrence StillImage fallback
    if (candidates.length < 6) {
      sourcesChecked.add("GBIF");
      for (const term of searchBinomials) {
        if (candidates.length >= 6) break;
        const matchResp = await fetchServerJson(
          `https://api.gbif.org/v1/species/match?${new URLSearchParams({
            name: term,
            strict: "true",
            kingdom: "Animalia",
          }).toString()}`,
          "gbif"
        );
        const match = matchResp.data as {
          usageKey?: number;
          matchType?: string;
          canonicalName?: string;
        } | null;
        if (
          !match?.usageKey ||
          match.matchType !== "EXACT" ||
          match.canonicalName?.toLowerCase() !== term
        ) {
          continue;
        }
        const occResp = await fetchServerJson(
          `https://api.gbif.org/v1/occurrence/search?${new URLSearchParams({
            taxonKey: String(match.usageKey),
            mediaType: "StillImage",
            limit: "8",
          }).toString()}`,
          "gbif"
        );
        const occResults =
          (occResp.data as { results?: Array<Record<string, unknown>> } | null)?.results ?? [];
        for (const occ of occResults) {
          const mediaList = (occ.media as Array<Record<string, unknown>> | undefined) ?? [];
          for (const media of mediaList) {
            if (media.type && media.type !== "StillImage") continue;
            const imgUrl = String(media.identifier || "").trim();
            if (!isValidHttpsPhotoUrlServer(imgUrl)) continue;
            if (SERVER_EXCLUDED_NON_PHOTO.test(imgUrl)) continue;
            const rawLic = String(media.license || occ.license || "");
            if (!isServerAcceptableLicence(rawLic)) continue;
            const photographer =
              String(media.creator || media.rightsHolder || occ.recordedBy || "").trim() ||
              "Observer listed on GBIF";
            const srcPage =
              typeof media.references === "string" && media.references.startsWith("http")
                ? media.references
                : `https://www.gbif.org/occurrence/${occ.key}`;
            pushItem({
              id: `gbif-${occ.key}-${candidates.length + 1}`,
              imageUrl: imgUrl,
              src: imgUrl,
              fullSrc: imgUrl,
              scientificSpeciesName: rawScientificName,
              originalSource: "GBIF",
              sourceName: "GBIF",
              sourceUrl: srcPage,
              photographerObserver: photographer.slice(0, 140),
              photographer: photographer.slice(0, 140),
              imageLicence: rawLic.slice(0, 60),
              licence: rawLic.slice(0, 60),
              attribution: `${photographer} (${rawLic}) via GBIF Occurrence #${occ.key}`.slice(
                0,
                220
              ),
              dateRetrieved: retrievedAt,
              reviewStatus: "CANDIDATE_UNREVIEWED",
              verificationStatus: "CANDIDATE_UNREVIEWED — GBIF OCCURRENCE",
              matchedTaxon: match.canonicalName,
              title: `${match.canonicalName} GBIF occurrence #${occ.key}`,
            });
            if (candidates.length >= 6) break;
          }
          if (candidates.length >= 6) break;
        }
        if (candidates.length > 0) break;
      }
    }

    // 3. Wikimedia Commons fallback (skipped automatically while 429 cooldown is active)
    if (candidates.length < 4 && Date.now() >= wikimediaCooldownUntil) {
      sourcesChecked.add("Wikimedia Commons");
      for (const term of searchBinomials) {
        if (Date.now() < wikimediaCooldownUntil || candidates.length >= 6) break;
        const [genus, epithet] = term.split(" ");
        if (!genus || !epithet) continue;
        const wmParams = new URLSearchParams({
          action: "query",
          format: "json",
          generator: "search",
          gsrnamespace: "6",
          gsrlimit: "10",
          prop: "imageinfo",
          iiprop: "url|mime|size|extmetadata",
          iiurlwidth: "960",
          gsrsearch: `"${term}" filetype:bitmap`,
        });
        const wmResp = await fetchServerJson(
          `https://commons.wikimedia.org/w/api.php?${wmParams.toString()}`,
          "wikimedia"
        );
        if (!wmResp.ok) break;
        const pages = Object.values(
          (
            wmResp.data as {
              query?: { pages?: Record<string, Record<string, unknown>> };
            } | null
          )?.query?.pages ?? {}
        );
        for (const page of pages) {
          const infoArr = page.imageinfo as Array<Record<string, unknown>> | undefined;
          const info = infoArr?.[0];
          if (!info) continue;
          const mime = String(info.mime || "").toLowerCase();
          if (mime !== "image/jpeg" && mime !== "image/png" && mime !== "image/webp") continue;
          if (Number(info.width || 0) < 280 || Number(info.height || 0) < 200) continue;
          const rawTitle = String(page.title || "").replace(/^File:/i, "");
          const meta = (info.extmetadata as Record<string, { value?: string }>) ?? {};
          const descText = stripServerHtml(meta.ImageDescription?.value);
          const objName = stripServerHtml(meta.ObjectName?.value);
          const combined = `${rawTitle} ${objName} ${descText}`.toLowerCase().replace(/[_-]+/g, " ");
          if (SERVER_EXCLUDED_NON_PHOTO.test(rawTitle) || SERVER_EXCLUDED_NON_PHOTO.test(objName)) {
            continue;
          }
          if (!combined.includes(genus) || !combined.includes(epithet)) continue;
          const lic =
            stripServerHtml(meta.LicenseShortName?.value) ||
            stripServerHtml(meta.UsageTerms?.value) ||
            "";
          if (!isServerAcceptableLicence(lic)) continue;
          const src = String(info.thumburl || info.url || "");
          const fullSrc = String(info.url || info.thumburl || "");
          const descUrl = String(info.descriptionurl || info.url || "");
          if (!isValidHttpsPhotoUrlServer(src) || !isValidHttpsPhotoUrlServer(fullSrc) || !descUrl) {
            continue;
          }
          const photographer =
            stripServerHtml(meta.Artist?.value) ||
            stripServerHtml(meta.Credit?.value) ||
            "Photographer listed on Wikimedia Commons";
          const customAttr = stripServerHtml(meta.Attribution?.value);
          pushItem({
            id: `wm-${page.pageid ?? rawTitle}`,
            imageUrl: fullSrc,
            src,
            fullSrc,
            scientificSpeciesName: rawScientificName,
            originalSource: "Wikimedia Commons",
            sourceName: "Wikimedia Commons",
            sourceUrl: descUrl,
            photographerObserver: photographer.slice(0, 140),
            photographer: photographer.slice(0, 140),
            imageLicence: lic,
            licence: lic,
            attribution: (
              customAttr || `${photographer} (${lic}) via Wikimedia Commons`
            ).slice(0, 220),
            dateRetrieved: retrievedAt,
            reviewStatus: "CANDIDATE_UNREVIEWED",
            verificationStatus: "CANDIDATE_UNREVIEWED — WIKIMEDIA COMMONS",
            matchedTaxon: term,
            title: rawTitle.replace(/\.[a-z0-9]+$/i, "").replace(/_/g, " "),
          });
          if (candidates.length >= 6) break;
        }
      }
    }

    const hasHits = candidates.length > 0;
    return {
      status: hasHits ? "ready" : "empty",
      candidates: candidates.slice(0, 8),
      sourcesChecked: Array.from(sourcesChecked),
      retrievedAt,
      wikimediaCooldownUntil:
        wikimediaCooldownUntil > Date.now() ? wikimediaCooldownUntil : null,
      expiresAt: Date.now() + (hasHits ? PHOTO_CACHE_TTL_MS : PHOTO_EMPTY_TTL_MS),
    };
  }

  app.get("/api/species-photos", async (req, res) => {
    const rawName = cleanShortString(req.query.name, 140);
    if (!rawName) {
      res.status(400).json({ error: "Query parameter 'name' is required." });
      return;
    }
    const { canonicalKey } = getServerTaxonSearchTerms(rawName);
    const cacheHit = speciesPhotoProxyCache.get(canonicalKey);
    if (cacheHit && cacheHit.expiresAt > Date.now()) {
      res.json({
        ...cacheHit,
        cached: true,
        wikimediaCooldownUntil:
          wikimediaCooldownUntil > Date.now() ? wikimediaCooldownUntil : null,
      });
      return;
    }

    let inflight = speciesPhotoInflight.get(canonicalKey);
    if (!inflight) {
      inflight = lookupSpeciesPhotosServer(rawName)
        .then((payload) => {
          if (speciesPhotoProxyCache.size >= 400) {
            const oldestKey = speciesPhotoProxyCache.keys().next().value;
            if (oldestKey) speciesPhotoProxyCache.delete(oldestKey);
          }
          speciesPhotoProxyCache.set(canonicalKey, payload);
          return payload;
        })
        .finally(() => {
          speciesPhotoInflight.delete(canonicalKey);
        });
      speciesPhotoInflight.set(canonicalKey, inflight);
    }

    const result = await inflight;
    res.json({ ...result, cached: false });
  });

  // --- Optimized Gemini Vision Sighting Analysis ---
  app.post("/api/analyze-sighting", async (req, res) => {
    const tTotalStart = performance.now();
    try {
      const tValStart = performance.now();
      const { imageBase64, mimeType, catalog: rawCatalog, observationContext } =
        req.body ?? {};

      if (typeof imageBase64 !== "string" || typeof mimeType !== "string") {
        res.status(400).json({
          error: "Invalid request. Provide a base64-encoded image and MIME type.",
        });
        return;
      }

      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error:
            "Unsupported image type. Please upload a JPEG, PNG, or WebP photograph.",
        });
        return;
      }

      const b64Check = isValidBase64Image(imageBase64);
      if (!b64Check.valid) {
        res.status(400).json({
          error: "Image payload is empty, corrupted, or exceeds the 5.5 MB limit.",
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            "Experimental photo analysis is unavailable because GEMINI_API_KEY is not configured on the server. Check Settings > Secrets or continue with the guided observation form.",
        });
        return;
      }

      const rateLimit = consumeVisionRateLimit(req.ip || "unknown-client");
      if (!rateLimit.allowed) {
        res.setHeader("Retry-After", String(rateLimit.retryAfterSeconds));
        res.status(429).json({
          error:
            "To protect the shared vision service, this connection is limited to 8 image analyses per minute. Please wait and try again.",
          retryAfterSeconds: rateLimit.retryAfterSeconds,
        });
        return;
      }

      const validationAndDecodeMs = Math.round(performance.now() - tValStart);

      const tCatStart = performance.now();
      const { catalog, catalogById, catalogBySci, catalogText } =
        getOrPrepareCatalog(rawCatalog);
      const ctxState = cleanShortString(observationContext?.state, 60);
      const ctxHabitat = cleanShortString(observationContext?.habitat, 80);
      const ctxTime = cleanShortString(observationContext?.timeOfSighting, 40);

      const optionalContextLines = [
        ctxState ? `Reported Indian State/UT: ${ctxState}` : "",
        ctxHabitat && ctxHabitat !== "Not sure"
          ? `Reported habitat: ${ctxHabitat}`
          : "",
        ctxTime && ctxTime !== "Not sure"
          ? `Reported time of sighting: ${ctxTime}`
          : "",
      ]
        .filter(Boolean)
        .join("\n");

      const systemInstruction = [
        "You are an EXPERIMENTAL multimodal wildlife visual assistant for Snake Intelligence (India).",
        "Analyze ONLY the actual photograph provided and classify it strictly into ONE of the 5 classificationStatus categories.",
        "1. NO_SNAKE_DETECTED: Set snakeVisible=false, imageTooUnclear=false, outsideIndianCatalog=false, insufficientInformation=true, possibleCandidates=[] when the photograph clearly shows no snake (e.g. people, empty forest/grass, lizards, frogs, sticks, rope, household objects).",
        "2. IMAGE_TOO_UNCLEAR: Set snakeVisible=false, imageTooUnclear=true, outsideIndianCatalog=false, insufficientInformation=true, possibleCandidates=[] when severe blur, darkness, tiny distant pixel size, or occlusion makes it impossible to reliably see whether a snake is present or read any body/head traits.",
        "3. SNAKE_DETECTED_NO_INDIAN_MATCH: Set snakeVisible=true, outsideIndianCatalog=true, imageTooUnclear=false, insufficientInformation=true, possibleCandidates=[] when a snake IS clearly visible, AND visible features clearly indicate a non-Indian / exotic taxon or a snake species absent from the supplied Indian catalog (for example a segmented rattlesnake rattle or black-and-white ringed tail below diamond blotches like Crotalus/rattlesnakes, New World pit vipers/coral snakes, North American corn/milk snakes, or African adders). Explain in insufficientReason that the visible snake may fall outside the current Indian database. NEVER force an Indian species match (do NOT map a rattlesnake onto Daboia russelii or Echis carinatus), and NEVER claim a non-Indian species identification with certainty based on appearance alone.",
        "4. SNAKE_DETECTED_SPECIES_UNCERTAIN: Set snakeVisible=true, outsideIndianCatalog=false, imageTooUnclear=false, insufficientInformation=true, possibleCandidates=[] when a snake IS clearly visible, could plausibly belong to Indian fauna or cannot be excluded as exotic, but lighting, angle, partial view, or distance prevents reliably matching 1 to 3 candidates in the loaded Indian catalog.",
        "5. SNAKE_DETECTED_POSSIBLE_IDENTIFICATION: Set snakeVisible=true, outsideIndianCatalog=false, imageTooUnclear=false, insufficientInformation=false ONLY when a snake is clearly visible AND observable features (such as hood/spectacle/monocle, broad crossbands, three longitudinal rows of oval blotches, checkered pattern, scale/head proportions, colouration, or build) genuinely support 1 to 3 species STRICTLY from the supplied Snake Intelligence Indian catalog below. Even if some angles (such as the rear of a hood) are unseen, return the 1 to 3 plausible Indian matches and note missing angles in limitationsNote.",
        "STEP 2 — VISIBLE CHARACTERISTICS: Always describe visibleColours, visiblePatterns, visibleSetting, apparentBuild, and a factual 2-3 sentence observationalSummary plus limitationsNote. Also return broadVisualGroupCue using only the allowed broad morphology labels when multiple visible traits support one; otherwise return an empty string. This is a visual grouping hint only, never an exact species identification, geographic-origin claim, or venom/medical assessment.",
        "STEP 3 — STRICT SAFETY & ANTI-HALLUCINATION RULES:",
        "- NEVER invent species names outside the provided catalog for possibleCandidates.",
        "- NEVER claim or imply any snake is safe, harmless, or safe to approach/handle.",
        "- NEVER output confidence percentages, probability numbers, or certainty scores.",
        "- NEVER advise approaching, touching, catching, or taking a closer photograph.",
      ].join("\n");

      const promptText = [
        "Examine the attached photograph carefully and return the structured JSON assessment.",
        optionalContextLines
          ? `\nOptional user-reported safe-distance context:\n${optionalContextLines}`
          : "",
        `\nExisting Snake Intelligence Catalog (${catalog.length} records — match ONLY against these exact entries):\n${catalogText}`,
      ].join("\n");
      const catalogPrepMs = Math.round(performance.now() - tCatStart);

      const tGeminiStart = performance.now();
      let analyzedModel = PRIMARY_VISION_MODEL;
      let fallbackUsed = false;
      let rawText = "";

      try {
        rawText = await runVisionInteraction(
          ai,
          PRIMARY_VISION_MODEL,
          "minimal",
          mimeType,
          b64Check.cleaned,
          systemInstruction,
          promptText,
          PRIMARY_TIMEOUT_MS
        );
      } catch (primaryErr) {
        if (isNonFallbackAuthError(primaryErr)) {
          throw primaryErr;
        }
        if (!isRetryableUpstreamError(primaryErr)) {
          throw primaryErr;
        }
        await sleepMs(250);
        // Fast single retry on primary model (explicit retries:none failed fast in ~1.5s on 503)
        try {
          fallbackUsed = true;
          rawText = await runVisionInteraction(
            ai,
            PRIMARY_VISION_MODEL,
            "minimal",
            mimeType,
            b64Check.cleaned,
            systemInstruction,
            promptText,
            RETRY_TIMEOUT_MS
          );
        } catch (retryErr) {
          if (isNonFallbackAuthError(retryErr) || !isRetryableUpstreamError(retryErr)) {
            throw retryErr;
          }
          await sleepMs(250);
          analyzedModel = FALLBACK_VISION_MODEL;
          rawText = await runVisionInteraction(
            ai,
            FALLBACK_VISION_MODEL,
            "minimal",
            mimeType,
            b64Check.cleaned,
            systemInstruction,
            promptText,
            FALLBACK_TIMEOUT_MS
          );
        }
      }
      const geminiApiMs = Math.round(performance.now() - tGeminiStart);

      if (!rawText) {
        res.status(502).json({
          error: "The experimental vision service returned an empty response.",
        });
        return;
      }

      let parsed: RawGeminiVisionResult;
      try {
        parsed = parseJsonResponse(rawText);
      } catch {
        res.status(502).json({
          error:
            "The experimental vision service returned an unexpected format. Please try again or use the guided observation form.",
        });
        return;
      }

      const tMatchStart = performance.now();
      const snakeVisible = Boolean(parsed.snakeVisible);
      const visibleColours = cleanStringArray(parsed.visibleColours, 6, 40);
      const visiblePatterns = cleanStringArray(parsed.visiblePatterns, 6, 40);
      const visibleSetting = cleanShortString(parsed.visibleSetting, 60) || "Unclear";
      const apparentBuild =
        cleanShortString(parsed.apparentBuild, 100) || "Unclear from image";
      const observationalSummary =
        cleanShortString(parsed.observationalSummary, 500) ||
        "Visual traits could not be summarised clearly from this photograph.";
      const limitationsNote =
        cleanShortString(parsed.limitationsNote, 450) ||
        "Photograph angle, lighting, distance, or image detail limit visual comparison; a single photograph cannot confirm species identity.";
      const topLookAlikes = snakeVisible
        ? cleanStringArray(parsed.similarLookingAlternatives, 6, 120)
        : [];

      const rawCandidates = Array.isArray(parsed.possibleCandidates)
        ? (parsed.possibleCandidates as RawGeminiCandidate[])
        : [];
      const verifiedCandidates: Array<{
        recordId: string;
        collection: "starter" | "field_guide";
        commonName: string;
        scientificName: string;
        family?: string;
        medicalSignificance?: string;
        venomWarning?: string;
        appearanceSummary?: string;
        habitatSummary?: string;
        distributionSummary?: string;
        verificationStatus: string;
        supportingVisibleFeatures: string[];
        similarLookingAlternatives: string[];
        cautionNote: string;
      }> = [];
      const usedRecordIds = new Set<string>();

      if (snakeVisible && catalog.length > 0) {
        for (const cand of rawCandidates) {
          if (!cand || typeof cand !== "object") continue;
          const idLookup = cleanShortString(cand.recordId, 80).toLowerCase();
          const sciLookup = cleanShortString(cand.scientificName, 140).toLowerCase();
          const matchedEntry =
            (idLookup ? catalogById.get(idLookup) : undefined) ??
            (sciLookup ? catalogBySci.get(sciLookup) : undefined);

          if (!matchedEntry) continue;
          const dedupKey = `${matchedEntry.collection}:${matchedEntry.recordId.toLowerCase()}`;
          if (usedRecordIds.has(dedupKey)) continue;
          usedRecordIds.add(dedupKey);

          const supporting = cleanStringArray(cand.supportingVisibleFeatures, 5, 180);
          if (supporting.length === 0) continue;

          verifiedCandidates.push({
            recordId: matchedEntry.recordId,
            collection: matchedEntry.collection,
            commonName: matchedEntry.commonName,
            scientificName: matchedEntry.scientificName,
            family: matchedEntry.family,
            medicalSignificance: matchedEntry.medicalSignificance,
            venomWarning: matchedEntry.venomWarning,
            appearanceSummary: matchedEntry.appearanceSummary,
            habitatSummary: matchedEntry.habitatSummary,
            distributionSummary: matchedEntry.distributionSummary,
            verificationStatus: matchedEntry.verificationStatus,
            supportingVisibleFeatures: supporting,
            similarLookingAlternatives: cleanStringArray(
              cand.similarLookingAlternatives,
              5,
              120
            ),
            cautionNote:
              cleanShortString(cand.cautionNote, 260) ||
              "Possible visual resemblance only — never assume harmlessness; consult a qualified local expert.",
          });

          if (verifiedCandidates.length >= 3) break;
        }
      }

      const modelFlaggedInsufficient = Boolean(parsed.insufficientInformation);
      const rawStatus =
        typeof parsed.classificationStatus === "string" ? parsed.classificationStatus : "";
      const outsideIndianCatalogFlag =
        Boolean(parsed.outsideIndianCatalog) ||
        rawStatus === "SNAKE_DETECTED_NO_INDIAN_MATCH";
      const imageTooUnclearFlag =
        Boolean(parsed.imageTooUnclear) || rawStatus === "IMAGE_TOO_UNCLEAR";

      let classificationStatus: ScannerClassificationStatus;
      if (!snakeVisible) {
        classificationStatus = imageTooUnclearFlag
          ? "IMAGE_TOO_UNCLEAR"
          : "NO_SNAKE_DETECTED";
      } else if (outsideIndianCatalogFlag) {
        classificationStatus = "SNAKE_DETECTED_NO_INDIAN_MATCH";
      } else if (
        verifiedCandidates.length > 0 &&
        !modelFlaggedInsufficient &&
        rawStatus !== "SNAKE_DETECTED_SPECIES_UNCERTAIN"
      ) {
        classificationStatus = "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION";
      } else if (
        imageTooUnclearFlag &&
        rawStatus === "IMAGE_TOO_UNCLEAR" &&
        verifiedCandidates.length === 0
      ) {
        classificationStatus = "IMAGE_TOO_UNCLEAR";
      } else if (
        rawStatus === "SNAKE_DETECTED_NO_INDIAN_MATCH" &&
        verifiedCandidates.length === 0
      ) {
        classificationStatus = "SNAKE_DETECTED_NO_INDIAN_MATCH";
      } else {
        classificationStatus = "SNAKE_DETECTED_SPECIES_UNCERTAIN";
      }

      const insufficientInformation =
        classificationStatus !== "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION";
      const allowedBroadVisualGroupCues = new Set([
        "Pit viper-like group",
        "Elapid-like group",
        "Colubrid-like group",
        "Python/boa-like group",
        "Other / unclear",
      ]);
      const rawBroadVisualGroupCue = cleanShortString(parsed.broadVisualGroupCue, 48);
      const broadVisualGroupCue =
        (classificationStatus === "SNAKE_DETECTED_NO_INDIAN_MATCH" ||
          classificationStatus === "SNAKE_DETECTED_SPECIES_UNCERTAIN") &&
        allowedBroadVisualGroupCues.has(rawBroadVisualGroupCue)
          ? rawBroadVisualGroupCue
          : "";
      const finalCandidates =
        classificationStatus === "SNAKE_DETECTED_POSSIBLE_IDENTIFICATION"
          ? verifiedCandidates
          : [];

      let insufficientReason = cleanShortString(parsed.insufficientReason, 400);
      if (insufficientInformation && !insufficientReason) {
        if (classificationStatus === "NO_SNAKE_DETECTED") {
          insufficientReason =
            "No snake appears visible in this photograph. Do not move closer if you think a snake may still be nearby; use the Guided Form if you observed one from a safe distance.";
        } else if (classificationStatus === "IMAGE_TOO_UNCLEAR") {
          insufficientReason =
            "Image blur, darkness, distance, or occlusion prevents reliable visual analysis. Do not approach closer for another photo; treat any unseen or unclear snake as potentially dangerous.";
        } else if (classificationStatus === "SNAKE_DETECTED_NO_INDIAN_MATCH") {
          insufficientReason =
            "A snake is visible, but its traits do not match species currently covered in the Indian Snake Intelligence catalog. It may be a species outside this geographic database — no Indian match is forced, and no non-Indian identification is claimed with certainty.";
        } else if (catalog.length === 0) {
          insufficientReason =
            "A snake is visible, but no Snake Intelligence species catalog records were loaded for matching.";
        } else {
          insufficientReason =
            "A snake is visible, but key identifying features (such as head scalation, neck/hood markings, or dorsal pattern detail) cannot be matched reliably to a single catalog species from this angle or lighting.";
        }
      }

      const catalogMatchMs = Math.round(performance.now() - tMatchStart);
      const totalServerMs = Math.round(performance.now() - tTotalStart);

      res.json({
        experimental: true,
        disclaimer:
          "EXPERIMENTAL VISUAL ANALYSIS ONLY — NOT EXPERT CONFIRMATION. Never assume any snake is safe to approach or handle. For any suspected snakebite, call 112 or go to an emergency hospital immediately.",
        features: {
          snakeVisible,
          classificationStatus,
          outsideIndianCatalog: classificationStatus === "SNAKE_DETECTED_NO_INDIAN_MATCH",
          imageTooUnclear: classificationStatus === "IMAGE_TOO_UNCLEAR",
          visibleColours,
          visiblePatterns,
          visibleSetting,
          apparentBuild,
          observationalSummary,
          broadVisualGroupCue,
          limitationsNote,
          insufficientInformation,
          insufficientReason: insufficientInformation ? insufficientReason : "",
          possibleCandidates: finalCandidates,
          similarLookingAlternatives: topLookAlikes,
          analyzedModel,
          fallbackUsed,
          timings: {
            validationAndDecodeMs,
            catalogPrepMs,
            geminiApiMs,
            catalogMatchMs,
            totalServerMs,
          },
        },
      });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      if (isNonFallbackAuthError(err)) {
        res.status(503).json({
          error:
            "Experimental photo analysis could not authenticate with Gemini. Check GEMINI_API_KEY in Settings > Secrets, or continue using the guided observation form.",
        });
        return;
      }
      if (
        rawMsg.includes("Unable to process input image") ||
        rawMsg.includes("INVALID_ARGUMENT") ||
        rawMsg.includes("400 ")
      ) {
        res.status(400).json({
          error:
            "The uploaded image could not be decoded by the vision service. Try another clear JPEG or PNG photograph, or use the guided observation form below.",
        });
        return;
      }
      if (rawMsg.includes("UPSTREAM_TIMEOUT")) {
        res.status(504).json({
          error:
            "The vision service took too long to respond. Please retry or continue with the guided observation form below.",
        });
        return;
      }
      if (rawMsg.includes("RESOURCE_EXHAUSTED") || rawMsg.includes("429")) {
        res.status(429).json({
          error:
            "The experimental vision service is temporarily rate-limited. Please wait a moment and try again, or use the guided observation form.",
        });
        return;
      }
      if (rawMsg.includes("503") || rawMsg.includes("UNAVAILABLE")) {
        res.status(503).json({
          error:
            "The upstream Gemini vision service is temporarily overloaded (503). Please try again in a few moments or use the guided observation form.",
        });
        return;
      }
      if (rawMsg.includes("NOT_FOUND") || rawMsg.includes("404")) {
        res.status(502).json({
          error:
            "The configured Gemini vision model could not be reached. Please try again later or use the guided observation form.",
        });
        return;
      }
      res.status(500).json({
        error:
          "Experimental photo analysis could not be completed due to a server error. You can continue comparing observations using the guided form.",
      });
    }
  });

  const distPath = path.resolve(__dirname, "dist");
  const isRunningViaTsx = process.execArgv.some((arg) => arg.includes("tsx"));
  const isProduction =
    process.env.NODE_ENV === "production" ||
    (process.env.NODE_ENV !== "development" &&
      !isRunningViaTsx &&
      fs.existsSync(path.join(distPath, "index.html")));

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      if (req.path.startsWith("/api/")) {
        res.status(404).json({ error: "API endpoint not found." });
        return;
      }
      const indexPath = path.join(distPath, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Build artifacts not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Snake Intelligence server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
