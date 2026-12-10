import { isAppData, reviveData, type AppData } from "./roleta";

const PREFIX = "roleta-coletividade:confirmed:";
const IDENTITY_PREFIX = "roleta-coletividade:verified:";
const LAST_ACCOUNT_KEY = "roleta-coletividade:last-verified-account";
export const LEGACY_IMPORT_DONE_KEY = "roleta-coletividade:legacy-import-done";

export interface CachedAccount {
  userId: string;
  email: string;
  allowed: true;
}

/** Device copies are read-only snapshots, never a queue of offline writes. */
export function readDeviceData(userId: string): { data: AppData; revision: number } | null {
  try {
    const value = JSON.parse(localStorage.getItem(`${PREFIX}${userId}`) ?? "null");
    if (
      value?.userId !== userId ||
      !Number.isSafeInteger(value.revision) ||
      value.revision < 0 ||
      !isAppData(value.data)
    )
      return null;
    return { data: reviveData(value.data), revision: value.revision };
  } catch {
    return null;
  }
}

export function rememberDeviceData(userId: string, data: AppData, revision: number): void {
  try {
    localStorage.setItem(`${PREFIX}${userId}`, JSON.stringify({ userId, data, revision }));
  } catch {
    /* Storage full/unavailable must never interrupt Cloud or recording. */
  }
}

export function rememberVerifiedAccount(account: CachedAccount): void {
  try {
    localStorage.setItem(`${IDENTITY_PREFIX}${account.userId}`, JSON.stringify(account));
    localStorage.setItem(LAST_ACCOUNT_KEY, account.userId);
  } catch {
    /* The current connected session remains usable. */
  }
}

export function readVerifiedAccount(userId: string): CachedAccount | null {
  try {
    const value = JSON.parse(localStorage.getItem(`${IDENTITY_PREFIX}${userId}`) ?? "null");
    return value?.userId === userId && value.allowed === true && typeof value.email === "string"
      ? value
      : null;
  } catch {
    return null;
  }
}

export function forgetDeviceAccount(userId: string): void {
  try {
    localStorage.removeItem(`${PREFIX}${userId}`);
    localStorage.removeItem(`${IDENTITY_PREFIX}${userId}`);
    localStorage.removeItem(`roleta-coletividade:ep-c-alias:${userId}`);
    localStorage.removeItem(`roleta-coletividade:ep-c-contacts:${userId}`);
    localStorage.removeItem(`roleta-coletividade:ep-c-ai-consent:${userId}`);
    if (localStorage.getItem(LAST_ACCOUNT_KEY) === userId)
      localStorage.removeItem(LAST_ACCOUNT_KEY);
  } catch {
    /* Sign-out must still complete. */
  }
}

export function readLastOfflineAccount(): CachedAccount | null {
  try {
    const id = localStorage.getItem(LAST_ACCOUNT_KEY);
    return id ? readVerifiedAccount(id) : null;
  } catch {
    return null;
  }
}

export function legacyImportWasHandled(): boolean {
  try {
    return localStorage.getItem(LEGACY_IMPORT_DONE_KEY) === "1";
  } catch {
    return true;
  }
}

export function finishLegacyImport(): boolean {
  try {
    localStorage.setItem(LEGACY_IMPORT_DONE_KEY, "1");
    return true;
  } catch {
    return false;
  }
}
