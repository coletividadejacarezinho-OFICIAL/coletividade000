// "Plano B" for the installed app: if Android opened it with the status bar still showing,
// the first tap anywhere puts it in real full screen, and the next tap after leaving does it again.
// Only the installed app (standalone window) does this; a normal browser tab is never forced.

export type DisplayMode = "browser" | "minimal-ui" | "standalone" | "fullscreen";

export function shouldAutoFullscreen(opts: {
  displayMode: DisplayMode;
  iosStandalone: boolean;
  inFullscreen: boolean;
  canRequest: boolean;
}): boolean {
  if (!opts.canRequest || opts.inFullscreen || opts.iosStandalone) return false;
  // "fullscreen" already hides every bar; "browser" is a normal tab we must not force.
  return opts.displayMode === "standalone" || opts.displayMode === "minimal-ui";
}

function currentDisplayMode(): DisplayMode {
  for (const mode of ["fullscreen", "standalone", "minimal-ui"] as const) {
    if (window.matchMedia(`(display-mode: ${mode})`).matches) return mode;
  }
  return "browser";
}

/** Requests full screen with the system bars hidden and keeps the phone upright. */
export async function enterFullscreen(): Promise<boolean> {
  const root = document.documentElement;
  if (typeof root.requestFullscreen !== "function") return false;
  try {
    await root.requestFullscreen({ navigationUI: "hide" });
  } catch {
    return false;
  }
  const orientation = screen.orientation as ScreenOrientation & {
    lock?: (o: "portrait") => Promise<void>;
  };
  await orientation.lock?.("portrait").catch(() => undefined);
  return true;
}

let started = false;

/** Call once on app start. */
export function initAutoFullscreen() {
  if (started || typeof window === "undefined") return;
  started = true;
  let pending = false;
  const onTap = () => {
    if (pending) return;
    const go = shouldAutoFullscreen({
      displayMode: currentDisplayMode(),
      iosStandalone: (navigator as Navigator & { standalone?: boolean }).standalone === true,
      inFullscreen: document.fullscreenElement !== null,
      canRequest: typeof document.documentElement.requestFullscreen === "function",
    });
    if (!go) return;
    pending = true;
    void enterFullscreen().finally(() => {
      pending = false;
    });
  };
  // These events count as a real tap for the browser, so full screen is allowed without asking.
  for (const type of ["pointerup", "touchend", "click"] as const) {
    window.addEventListener(type, onTap, { capture: true, passive: true });
  }
}
