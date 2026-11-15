import { useSyncExternalStore } from "react";

export type UpdateStatus =
  "idle" | "checking" | "available" | "current" | "offline" | "error" | "unsupported";
type Snapshot = { status: UpdateStatus; available: boolean; busy: boolean };
const initial: Snapshot = { status: "idle", available: false, busy: false };

/** Event-driven updates: no version polling, storage changes or auth teardown. */
export function createUpdateController(reload: () => void) {
  let snapshot = initial;
  let registration: ServiceWorkerRegistration | undefined;
  let applying = false;
  const listeners = new Set<() => void>();
  const publish = (patch: Partial<Snapshot>) => {
    snapshot = { ...snapshot, ...patch };
    listeners.forEach((listener) => listener());
  };
  const available = () => publish({ available: true, status: "available" });
  const apply = async () => {
    if (snapshot.busy || !registration?.waiting || applying) return;
    applying = true;
    const worker = registration.waiting;
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") reload();
      if (worker.state === "redundant") {
        applying = false;
        publish({ status: "error" });
      }
    });
    worker.postMessage({ type: "SKIP_WAITING" });
  };
  const watchInstalling = () => {
    const worker = registration?.installing;
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed" && registration?.waiting) available();
    });
  };
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => initial,
    setBusy(busy: boolean) {
      if (snapshot.busy !== busy) publish({ busy });
    },
    unavailable() {
      publish({ status: "unsupported" });
    },
    async attach(reg: ServiceWorkerRegistration, resumePending: boolean) {
      registration = reg;
      reg.addEventListener("updatefound", watchInstalling);
      watchInstalling();
      if (reg.waiting) {
        available();
        // A waiting release from a previous launch is applied before user interaction.
        if (resumePending) await apply();
      }
    },
    async check(online: boolean) {
      if (!online) {
        publish({ status: "offline" });
        return;
      }
      if (!registration) {
        publish({ status: "unsupported" });
        return;
      }
      publish({ status: "checking" });
      try {
        await registration.update();
        const installing = registration.installing;
        if (installing && installing.state !== "installed" && installing.state !== "redundant") {
          await new Promise<void>((resolve) => {
            installing.addEventListener("statechange", () => {
              if (installing.state === "installed" || installing.state === "redundant") resolve();
            });
          });
        }
        if (registration.waiting) available();
        else publish({ status: installing?.state === "redundant" ? "error" : "current" });
      } catch {
        publish({ status: "error" });
      }
    },
    apply,
  };
}

export const appUpdate = createUpdateController(() => window.location.reload());
export function useAppUpdate() {
  return useSyncExternalStore(
    appUpdate.subscribe,
    appUpdate.getSnapshot,
    appUpdate.getServerSnapshot,
  );
}

export function formatAppVersion(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(new Date(value))
    .replace(",", "");
}
