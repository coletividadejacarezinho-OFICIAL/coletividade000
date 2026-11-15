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

export interface Draw {
  id: string;
  title: string;
  prize: string;
  names: string[];
  winners: Winner[];
  removeWinner: boolean;
  /** Winner that must leave the wheel before the next spin. */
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
}

export interface AppData {
  version: 1;
  draws: Draw[];
  currentDrawId: string;
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  volume: 0.8,
  applause: true,
  spinDuration: 7,
  idleSpin: true,
  allowDuplicates: false,
  countdown: true,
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

export function createDraw(partial: Partial<Draw> = {}): Draw {
  return {
    id: makeId(),
    title: "Enigma Premiado",
    prize: "",
    names: [],
    winners: [],
    removeWinner: true,
    createdAt: Date.now(),
    ...partial,
  };
}

export function createSeedData(): AppData {
  const draw = createDraw({ prize: "Cortesia do dia", names: [...SAMPLE_NAMES] });
  return { version: 1, draws: [draw], currentDrawId: draw.id, settings: { ...DEFAULT_SETTINGS } };
}

/** Always keep at least one draw and a valid current draw. */
export function normalizeData(data: AppData): AppData {
  const draws = data.draws.length > 0 ? data.draws : [createDraw()];
  const first = draws[0] as Draw;
  const currentDrawId = draws.some((d) => d.id === data.currentDrawId)
    ? data.currentDrawId
    : first.id;
  return { ...data, draws, currentDrawId };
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
  return v.draws.every((d: Partial<Draw>) => {
    return (
      typeof d.id === "string" &&
      typeof d.title === "string" &&
      Array.isArray(d.names) &&
      Array.isArray(d.winners)
    );
  });
}

export function reviveData(value: AppData): AppData {
  return normalizeData({
    version: 1,
    currentDrawId: value.currentDrawId,
    settings: { ...DEFAULT_SETTINGS, ...(value.settings ?? {}) },
    draws: value.draws.map((d) => ({
      ...createDraw(),
      ...d,
      prize: typeof d.prize === "string" ? d.prize : "",
      names: d.names.filter((n): n is string => typeof n === "string").slice(0, MAX_NAMES),
      removeWinner: d.removeWinner !== false,
    })),
  });
}
