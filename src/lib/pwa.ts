/// <reference types="vite-plugin-pwa/client" />
import { appUpdate } from "./app-update";
// The only place the offline service worker is registered. It never runs in dev,
// inside an iframe, or on Lovable preview hosts; there it removes any stale worker instead.

const SW_PATH = "/sw.js";
const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const LOVABLE_PREVIEW_SUFFIXES = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
const PROJECT_DEV_LABEL = "project--01ff49d9-d33e-4009-a170-828bf0f0394b-dev";
let started = false;

export function isPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  const label = host.split(".")[0] ?? "";
  const onLovable = LOVABLE_PREVIEW_SUFFIXES.some((s) => host.endsWith(s));
  if (onLovable && (PREVIEW_LABEL.test(label) || label === PROJECT_DEV_LABEL)) return true;
  for (const base of ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"]) {
    if (host === base || host.endsWith(`.${base}`)) return true;
  }
  return false;
}

async function unregisterAppWorkers() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      regs
        .filter((r) => {
          const url = r.active?.scriptURL ?? r.installing?.scriptURL ?? r.waiting?.scriptURL ?? "";
          return url.endsWith(SW_PATH);
        })
        .map((r) => r.unregister()),
    );
  } catch {
    // ignore
  }
}

/** Call once from the browser after the app mounts. */
export async function registerAppServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  let inIframe = true;
  try {
    inIframe = window.self !== window.top;
  } catch {
    inIframe = true;
  }
  const refused =
    !import.meta.env.PROD ||
    inIframe ||
    isPreviewHost(window.location.hostname) ||
    new URLSearchParams(window.location.search).get("sw") === "off";
  if (refused) {
    appUpdate.unavailable();
    await unregisterAppWorkers();
    return;
  }
  if (started) return;
  started = true;
  try {
    const registration = await navigator.serviceWorker.register(SW_PATH, {
      updateViaCache: "none",
    });
    await appUpdate.attach(registration, true);
    void appUpdate.check(navigator.onLine);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void appUpdate.check(navigator.onLine);
    });
    window.addEventListener("online", () => void appUpdate.check(true));
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) void appUpdate.check(navigator.onLine);
    });
  } catch {
    appUpdate.unavailable();
    // offline support is a bonus; never break the app
  }
}
