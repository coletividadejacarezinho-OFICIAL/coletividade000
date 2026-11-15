import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import {
  STORAGE_KEY,
  createDraw,
  createSeedData,
  isAppData,
  normalizeData,
  reviveData,
  type AppData,
  type Draw,
  type Merchant,
  type Settings,
} from "./roleta";

interface Store {
  ready: boolean;
  data: AppData;
  current: Draw;
  spinning: boolean;
  setSpinning: (v: boolean) => void;
  recording: boolean;
  setRecording: (v: boolean) => void;
  updateDraw: (id: string, patch: Partial<Draw> | ((d: Draw) => Partial<Draw>)) => void;
  addDraw: (draw: Draw, makeCurrent?: boolean) => void;
  deleteDraw: (id: string) => void;
  selectDraw: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  addMerchant: (merchant: Merchant) => void;
  updateMerchant: (id: string, patch: Partial<Merchant>) => void;
  /** Also clears the shop from draws that used it. */
  deleteMerchant: (id: string) => void;
  replaceAll: (data: AppData) => void;
  eraseAll: () => void;
}

const StoreContext = createContext<Store | null>(null);

function loadData(): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isAppData(parsed)) return reviveData(parsed);
    }
  } catch {
    // corrupted storage: fall through to sample data
  }
  return createSeedData();
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    setData(loadData());
  }, []);

  useEffect(() => {
    if (!data) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // storage full or blocked: warn, since photos of shops take space
      toast.error(
        "O celular está sem espaço para guardar. Apague fotos de comércios que não usa.",
        {
          id: "storage-full",
          duration: 7000,
        },
      );
    }
  }, [data]);

  const mutate = useCallback((fn: (d: AppData) => AppData) => {
    setData((prev) => (prev ? normalizeData(fn(prev)) : prev));
  }, []);

  const store = useMemo<Store>(() => {
    const safe = data ?? normalizeData({ ...createSeedData(), draws: [] });
    const current = (safe.draws.find((d) => d.id === safe.currentDrawId) ?? safe.draws[0]) as Draw;
    return {
      ready: data !== null,
      data: safe,
      current,
      spinning,
      setSpinning,
      recording,
      setRecording,
      updateDraw: (id, patch) =>
        mutate((d) => ({
          ...d,
          draws: d.draws.map((dr) =>
            dr.id === id ? { ...dr, ...(typeof patch === "function" ? patch(dr) : patch) } : dr,
          ),
        })),
      addDraw: (draw, makeCurrent = true) =>
        mutate((d) => ({
          ...d,
          draws: [draw, ...d.draws],
          currentDrawId: makeCurrent ? draw.id : d.currentDrawId,
        })),
      deleteDraw: (id) => mutate((d) => ({ ...d, draws: d.draws.filter((dr) => dr.id !== id) })),
      selectDraw: (id) => mutate((d) => ({ ...d, currentDrawId: id })),
      updateSettings: (patch) => mutate((d) => ({ ...d, settings: { ...d.settings, ...patch } })),
      addMerchant: (merchant) => mutate((d) => ({ ...d, merchants: [merchant, ...d.merchants] })),
      updateMerchant: (id, patch) =>
        mutate((d) => ({
          ...d,
          merchants: d.merchants.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        })),
      deleteMerchant: (id) =>
        mutate((d) => ({
          ...d,
          merchants: d.merchants.filter((m) => m.id !== id),
          draws: d.draws.map((dr) =>
            dr.merchantId === id ? { ...dr, merchantId: undefined } : dr,
          ),
        })),
      replaceAll: (next) => mutate(() => next),
      eraseAll: () =>
        mutate((d) => {
          const draw = createDraw();
          return { ...d, draws: [draw], currentDrawId: draw.id, settings: { ...d.settings } };
        }),
    };
  }, [data, spinning, recording, mutate]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
