// "Instalar no celular": install prompt, installed detection and fullscreen toggle.

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const INSTALLED_KEY = "roleta-coletividade:installed";

let deferred: BeforeInstallPromptEvent | null = null;
let installedFlag = false;
let started = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Call once on app start so the install offer is not missed before Ajustes opens. */
export function initInstallPrompt() {
  if (started || typeof window === "undefined") return;
  started = true;
  try {
    installedFlag = window.localStorage.getItem(INSTALLED_KEY) === "1";
  } catch {
    installedFlag = false;
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    // the browser only offers this when the app is NOT installed
    installedFlag = false;
    try {
      window.localStorage.removeItem(INSTALLED_KEY);
    } catch {
      // ignore
    }
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installedFlag = true;
    try {
      window.localStorage.setItem(INSTALLED_KEY, "1");
    } catch {
      // ignore
    }
    notify();
  });
  // iOS ignores user-scalable=no: block pinch zoom gestures
  document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
}

export function useInstallState() {
  const [, force] = useState(0);
  const [standalone, setStandalone] = useState(false);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    setStandalone(isStandalone());
    return () => {
      listeners.delete(l);
    };
  }, []);
  return {
    installed: standalone || installedFlag,
    canPrompt: deferred !== null,
    promptInstall: async (): Promise<boolean> => {
      const ev = deferred;
      if (!ev) return false;
      deferred = null;
      notify();
      try {
        await ev.prompt();
        const choice = await ev.userChoice;
        return choice.outcome === "accepted";
      } catch {
        return false;
      }
    },
  };
}

export function useFullscreen() {
  const [active, setActive] = useState(false);
  const [supported, setSupported] = useState(true);
  useEffect(() => {
    setSupported(typeof document.documentElement.requestFullscreen === "function");
    const onChange = () => setActive(document.fullscreenElement !== null);
    onChange();
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const toggle = async (): Promise<boolean> => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return true;
      }
      if (typeof document.documentElement.requestFullscreen !== "function") return false;
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (o: "portrait") => Promise<void>;
      };
      await orientation.lock?.("portrait").catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  };
  return { active, supported, toggle };
}
