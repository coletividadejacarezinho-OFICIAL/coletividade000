import {validLedger} from "./voucher";
// Pure logic for Roleta Coletividade: data model, name parsing, fair draw and wheel math.

export const MAX_NAMES = 200;
export const MIN_NAMES = 2;
export const STORAGE_KEY = "roleta-coletividade:v1";

export type SpinDuration = 5 | 7 | 11;

export interface Winner {
  id: string;
  name: string;
  at: number;
}

/** Partner shop that offers the day's courtesy (cortesia). */
export interface Merchant {
  id: string;
  name: string;
  /** Small image as a data URL, picked from the phone gallery. */
  logo?: string | undefined;
  address: string;
  contact: string;
  createdAt: number;
}

export interface Draw {
  id: string;
  title: string;
  /** The courtesy given away ("Cortesia"). */
  prize: string;
  merchantId?: string | undefined;
  /** Draw day as YYYY-MM-DD (local time). */
  date: string;
  names: string[];
  winners: Winner[];
  removeWinner: boolean;
  /** Winner already committed, awaiting removal when celebration finishes. */
  pendingRemoval?: string | undefined;
  createdAt: number;
}

export interface Settings {
  sound: boolean;
  volume: number; // 0..1
  applause: boolean;
  spinDuration: SpinDuration;
  idleSpin: boolean;
  allowDuplicates: boolean;
  countdown: boolean;
  /** Last choice in "Como você quer gravar?". */
  recordMode: RecordMode;
  /** Top corner of the stage where the camera bubble sits. */
  cameraSide: CameraSide;
}

export type RecordMode = "voice" | "camera";
export type CameraSide = "left" | "right";

export interface AppData {
  vouchers?: import("./voucher").Voucher[] | undefined;
  voucherDays?: number | undefined;
  version: 1;
  draws: Draw[];
  currentDrawId: string;
  settings: Settings;
  merchants: Merchant[];
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  volume: 0.8,
  applause: true,
  spinDuration: 7,
  idleSpin: true,
  allowDuplicates: false,
  countdown: true,
  recordMode: "voice",
  cameraSide: "left",
};

/** Countdown shown before the wheel spins: one step per second, then the spin starts. */
export const COUNTDOWN_STEPS = ["3", "2", "1", "VALENDO!"] as const;
export const COUNTDOWN_STEP_MS = 1000;
/** The wheel starts this long after "VALENDO!" appears. */
export const COUNTDOWN_SPIN_DELAY_MS = 450;
/** Drum roll runs under the numbers, until "VALENDO!". */
export const COUNTDOWN_ROLL_SECONDS = ((COUNTDOWN_STEPS.length - 1) * COUNTDOWN_STEP_MS) / 1000;

export const SAMPLE_NAMES = [
  "Ana Paula",
  "João Pedro",
  "Maria Eduarda",
  "Carlos Henrique",
  "Fernanda",
  "Lucas",
  "Juliana",
  "Rafael",
  "Beatriz",
  "Gustavo",
  "Larissa",
  "Diego",
  "Camila",
  "Marcos",
  "Patrícia",
  "Thiago",
];

export function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Local calendar day as YYYY-MM-DD. */
export function toISODate(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

/** "2026-11-15" → local Date at midnight (invalid input → today). */
export function fromISODate(iso: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return new Date();
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function createMerchant(partial: Partial<Merchant> = {}): Merchant {
  return { id: makeId(), name: "", address: "", contact: "", createdAt: Date.now(), ...partial };
}

export function findMerchant(data: AppData, id: string | undefined): Merchant | undefined {
  return id ? data.merchants.find((m) => m.id === id) : undefined;
}

export function createDraw(partial: Partial<Draw> = {}): Draw {
  return {
    id: makeId(),
    title: "Enigma Premiado",
    prize: "",
    date: toISODate(new Date()),
    names: [],
    winners: [],
    removeWinner: true,
    createdAt: Date.now(),
    ...partial,
  };
}

export function createSeedData(): AppData {
  const draw = createDraw({ prize: "Cortesia do dia", names: [...SAMPLE_NAMES] });
  return {
    version: 1,
    draws: [draw],
    currentDrawId: draw.id,
    settings: { ...DEFAULT_SETTINGS },
    merchants: [],
  };
}

/** Always keep at least one draw and a valid current draw. */
export function normalizeData(data: AppData): AppData {
  const draws = data.draws.length > 0 ? data.draws : [createDraw()];
  const first = draws[0] as Draw;
  const currentDrawId = draws.some((d) => d.id === data.currentDrawId)
    ? data.currentDrawId
    : first.id;
  return { ...data, draws, currentDrawId, merchants: data.merchants ?? [] };
}

// ---------- names ----------

export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

export function nameKey(name: string): string {
  return cleanName(name)
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const LEADING_MARKER =
  /^(?:\s|[\u200e\u200f\u202a-\u202e\ufeff]|\d+\s*[.\-)\]:ºª°–—]\s*|\d+\s+|[•·▪●◦○■□►▶➤✓✔*\-–—>]\s*|\d\ufe0f?\u20e3\s*)+/u;

/** Strips list numbers/bullets ("1.", "2-", "3)", "•") and WhatsApp formatting from one line. */
export function stripListMarker(line: string): string {
  let s = line.replace(LEADING_MARKER, "");
  s = s.replace(/^[*_~]+|[*_~]+$/g, "");
  return cleanName(s);
}

export interface AddResult {
  names: string[];
  added: number;
  duplicates: number;
  overLimit: number;
}

/** Adds names respecting the duplicate rule and the 200-name limit. */
export function addNames(
  current: string[],
  incoming: string[],
  allowDuplicates: boolean,
): AddResult {
  const names = [...current];
  const seen = new Set(current.map(nameKey));
  let added = 0;
  let duplicates = 0;
  let overLimit = 0;
  for (const raw of incoming) {
    const name = cleanName(raw);
    if (!name) continue;
    const key = nameKey(name);
    if (!allowDuplicates && seen.has(key)) {
      duplicates++;
      continue;
    }
    if (names.length >= MAX_NAMES) {
      overLimit++;
      continue;
    }
    names.push(name);
    seen.add(key);
    added++;
  }
  return { names, added, duplicates, overLimit };
}

export function parsePastedList(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map(stripListMarker)
    .filter((n) => n.length > 0);
}

export function removeFirst(names: string[], name: string): string[] {
  const i = names.indexOf(name);
  if (i < 0) return names;
  return [...names.slice(0, i), ...names.slice(i + 1)];
}

// ---------- fair randomness ----------

/** Uniform integer in [0, n) using crypto with rejection sampling (no modulo bias). */
export function randomIndex(n: number): number {
  if (n <= 0) throw new Error("n must be positive");
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / n) * n;
  for (;;) {
    crypto.getRandomValues(buf);
    const v = buf[0] ?? 0;
    if (v < limit) return v % n;
  }
}

/** Uniform float in [0, 1) using crypto. */
export function randomFloat(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0] ?? 0) / 0x100000000;
}

// ---------- wheel math ----------
// Rotation θ (radians, clockwise). Slice i spans [i·s, (i+1)·s] clockwise from the
// top pointer when θ = 0. The pointer sits at the top of the wheel.

const TAU = Math.PI * 2;

export function mod(a: number, m: number): number {
  return ((a % m) + m) % m;
}

/** Index of the slice under the top pointer for a given rotation. */
export function indexAtPointer(rotation: number, count: number): number {
  const s = TAU / count;
  return Math.floor(mod(-rotation, TAU) / s) % count;
}

/**
 * Final rotation so the pointer lands inside the winner's slice.
 * `offset` (0..1) picks where inside the slice; kept away from the edges.
 */
export function targetRotation(
  current: number,
  winner: number,
  count: number,
  turns: number,
  offset: number,
): number {
  const s = TAU / count;
  const f = 0.15 + offset * 0.7;
  const desired = mod(-(winner + f) * s, TAU);
  const delta = mod(desired - mod(current, TAU), TAU);
  return current + turns * TAU + delta;
}

/** Fast start, long gentle braking. */
export function spinEase(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

export function turnsFor(duration: SpinDuration): number {
  return duration === 5 ? 6 : duration === 7 ? 8 : 12;
}

// ---------- backup ----------

export function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<AppData>;
  if (v.version !== 1 || !Array.isArray(v.draws) || typeof v.currentDrawId !== "string")
    return false;
  if (v.vouchers !== undefined && !validLedger(v.vouchers)) return false;
  if (v.voucherDays !== undefined && ![1,3,7,15,30,60,90].includes(v.voucherDays)) return false;
  if (v.merchants !== undefined && !Array.isArray(v.merchants)) return false;
  return v.draws.every((d: Partial<Draw>) => {
    return (
      typeof d.id === "string" &&
      typeof d.title === "string" &&
      Array.isArray(d.names) &&
      Array.isArray(d.winners)
    );
  });
}

function reviveMerchant(m: Partial<Merchant>): Merchant | null {
  if (typeof m.id !== "string" || typeof m.name !== "string" || !m.name.trim()) return null;
  return {
    id: m.id,
    name: m.name,
    logo:
      typeof m.logo === "string" &&
      (m.logo.startsWith("data:image/") || m.logo.startsWith("storage:"))
        ? m.logo
        : undefined,
    address: typeof m.address === "string" ? m.address : "",
    contact: typeof m.contact === "string" ? m.contact : "",
    createdAt: typeof m.createdAt === "number" ? m.createdAt : Date.now(),
  };
}

function reviveSettings(value: Partial<Settings> | undefined): Settings {
  const merged = { ...DEFAULT_SETTINGS, ...(value ?? {}) };
  return {
    ...merged,
    recordMode: merged.recordMode === "camera" ? "camera" : "voice",
    cameraSide: merged.cameraSide === "right" ? "right" : "left",
  };
}

export function reviveData(value: AppData): AppData {
  const merchants = (Array.isArray(value.merchants) ? value.merchants : [])
    .map((m) => reviveMerchant(m))
    .filter((m): m is Merchant => m !== null);
  const known = new Set(merchants.map((m) => m.id));
  return normalizeData({
    version: 1,
    currentDrawId: value.currentDrawId,
    vouchers: value.vouchers,
    voucherDays: value.voucherDays,
    settings: reviveSettings(value.settings),
    merchants,
    draws: value.draws.map((d) => ({
      ...createDraw(),
      ...d,
      prize: typeof d.prize === "string" ? d.prize : "",
      merchantId:
        typeof d.merchantId === "string" && known.has(d.merchantId) ? d.merchantId : undefined,
      date:
        typeof d.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.date)
          ? d.date
          : toISODate(new Date(typeof d.createdAt === "number" ? d.createdAt : Date.now())),
      names: d.names.filter((n): n is string => typeof n === "string").slice(0, MAX_NAMES),
      removeWinner: d.removeWinner !== false,
    })),
  });
}

/** Complete a committed removal, preserving duplicate entries and winner history. */
export function finishWinnerRemoval(draw: Draw): Partial<Draw> {
  return {
    names:
      draw.removeWinner && draw.pendingRemoval
        ? removeFirst(draw.names, draw.pendingRemoval)
        : draw.names,
    pendingRemoval: undefined,
  };
}

export interface ParticipantEdit {
  draw: Draw;
  index: number;
  allowDuplicates: boolean;
}
export function planParticipantEdit(
  data: AppData,
  edit: ParticipantEdit,
  input: string,
): { names: string[] } | { error: string } {
  const draw = data.draws.find((d) => d.id === edit.draw.id);
  const previous = edit.draw;
  if (
    !draw ||
    data.currentDrawId !== previous.id ||
    draw.pendingRemoval ||
    data.settings.allowDuplicates !== edit.allowDuplicates ||
    draw.names.length !== previous.names.length ||
    draw.names.some((n, i) => n !== previous.names[i]) ||
    draw.winners.length !== previous.winners.length ||
    draw.winners.some((w, i) => w.id !== previous.winners[i]?.id)
  ) {
    return { error: "A lista mudou. Cancele e abra a edição novamente." };
  }
  if (!Number.isInteger(edit.index) || edit.index < 0 || edit.index >= draw.names.length)
    return { error: "Participante não encontrado." };
  const name = cleanName(input);
  if (!name) return { error: "Escreva um nome." };
  if (
    name !== draw.names[edit.index] &&
    !edit.allowDuplicates &&
    draw.names.some((n, i) => i !== edit.index && nameKey(n) === nameKey(name))
  )
    return { error: "Esse nome já está na lista." };
  return { names: draw.names.map((n, i) => (i === edit.index ? name : n)) };
}
