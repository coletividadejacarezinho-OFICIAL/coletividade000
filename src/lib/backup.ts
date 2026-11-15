import { MAX_NAMES, DEFAULT_SETTINGS, reviveData, type AppData } from "./roleta";

export const INVALID_BACKUP_MESSAGE = "Esse arquivo não é uma cópia válida da roleta.";
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === "string";
const nonempty = (v: unknown): v is string => text(v) && v.trim().length > 0;
const timestamp = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 8640000000000000;
const optionalText = (v: unknown) => v === undefined || text(v);
const uniqueIds = (rows: Record<string, unknown>[]) =>
  new Set(rows.map((r) => r["id"])).size === rows.length;
function validDate(v: unknown): boolean {
  if (!text(v) || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v;
}
function validLogo(v: unknown): boolean {
  if (v === undefined) return true;
  if (!text(v)) return false;
  // Unavailable Cloud logos retain a private reference; permissions still apply on restore.
  if (/^storage:[a-zA-Z0-9/_\.\-]+$/.test(v)) return true;
  const match = /^data:image\/(?:png|jpe?g|webp|gif|avif);base64,([A-Za-z0-9+/]+={0,2})$/.exec(v);
  if (!match?.[1] || match[1].length % 4 !== 0) return false;
  try {
    return atob(match[1]).length > 0;
  } catch {
    return false;
  }
}

export interface BackupPreview {
  data: AppData;
  draws: number;
  names: number;
  merchants: number;
  createdAt: number;
}

/** Validates every row before revival, so normalization cannot conceal invalid input. */
export function parseBackup(value: unknown, fileDate: number): BackupPreview {
  const invalid = () => {
    throw new Error(INVALID_BACKUP_MESSAGE);
  };
  if (
    !record(value) ||
    value["version"] !== 1 ||
    !text(value["currentDrawId"]) ||
    !Array.isArray(value["draws"]) ||
    !record(value["settings"])
  )
    return invalid();
  const merchants = value["merchants"] === undefined ? [] : value["merchants"];
  if (!Array.isArray(merchants) || !merchants.every(record) || !value["draws"].every(record))
    return invalid();
  if (!uniqueIds(merchants) || !uniqueIds(value["draws"])) return invalid();
  if (
    !merchants.every(
      (m) =>
        nonempty(m["id"]) &&
        nonempty(m["name"]) &&
        optionalText(m["address"]) &&
        optionalText(m["contact"]) &&
        timestamp(m["createdAt"]) &&
        validLogo(m["logo"]),
    )
  )
    return invalid();
  const merchantIds = new Set(merchants.map((m) => m["id"]));
  for (const d of value["draws"]) {
    if (
      !nonempty(d["id"]) ||
      !nonempty(d["title"]) ||
      !optionalText(d["prize"]) ||
      !timestamp(d["createdAt"]) ||
      (d["date"] !== undefined && !validDate(d["date"])) ||
      typeof d["removeWinner"] !== "boolean" ||
      !optionalText(d["pendingRemoval"])
    )
      return invalid();
    if (
      d["merchantId"] !== undefined &&
      (!nonempty(d["merchantId"]) || !merchantIds.has(d["merchantId"]))
    )
      return invalid();
    if (
      !Array.isArray(d["names"]) ||
      d["names"].length > MAX_NAMES ||
      !d["names"].every(nonempty) ||
      !Array.isArray(d["winners"]) ||
      !d["winners"].every(record)
    )
      return invalid();
    if (
      !uniqueIds(d["winners"]) ||
      !d["winners"].every((w) => nonempty(w["id"]) && nonempty(w["name"]) && timestamp(w["at"]))
    )
      return invalid();
  }
  if (value["draws"].length > 0 && !value["draws"].some((d) => d["id"] === value["currentDrawId"]))
    return invalid();
  const s = { ...DEFAULT_SETTINGS, ...value["settings"] };
  if (
    !["sound", "applause", "idleSpin", "allowDuplicates", "countdown"].every(
      (k) => typeof s[k as keyof typeof s] === "boolean",
    ) ||
    typeof s.volume !== "number" ||
    !Number.isFinite(s.volume) ||
    s.volume < 0 ||
    s.volume > 1 ||
    ![5, 7, 11].includes(s.spinDuration) ||
    !["voice", "camera"].includes(s.recordMode) ||
    !["left", "right"].includes(s.cameraSide)
  )
    return invalid();
  if (value["backupCreatedAt"] !== undefined && !timestamp(value["backupCreatedAt"]))
    return invalid();
  const data = reviveData({ ...value, merchants, settings: s } as unknown as AppData);
  return {
    data,
    draws: value["draws"].length,
    names: value["draws"].reduce((n, d) => n + (d["names"] as string[]).length, 0),
    merchants: merchants.length,
    createdAt: timestamp(value["backupCreatedAt"])
      ? value["backupCreatedAt"]
      : timestamp(fileDate)
        ? fileDate
        : Date.now(),
  };
}
