import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useAccount } from "./account";
import { readCloudData, writeCloudData } from "./cloud-data";
import { Button } from "@/components/ui/button";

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
  canEdit: boolean;
  saving: boolean;
  data: AppData;
  current: Draw;
  spinning: boolean;
  setSpinning: (v: boolean) => void;
  recording: boolean;
  setRecording: (v: boolean) => void;
  updateDraw: (id: string, patch: Partial<Draw> | ((d: Draw) => Partial<Draw>)) => Promise<boolean>;
  addDraw: (draw: Draw, makeCurrent?: boolean) => Promise<boolean>;
  deleteDraw: (id: string) => Promise<boolean>;
  selectDraw: (id: string) => Promise<boolean>;
  updateSettings: (patch: Partial<Settings>) => Promise<boolean>;
  addMerchant: (merchant: Merchant) => Promise<boolean>;
  updateMerchant: (id: string, patch: Partial<Merchant>) => Promise<boolean>;
  /** Also clears the shop from draws that used it. */
  deleteMerchant: (id: string) => Promise<boolean>;
  replaceAll: (data: AppData) => Promise<boolean>;
  eraseAll: () => Promise<boolean>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { online, owner, email } = useAccount();
  const [data, setData] = useState<AppData | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [recording, setRecording] = useState(false);
  const [saving, setSaving] = useState(false);
  const [migration, setMigration] = useState<AppData | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef<AppData | null>(null);
  const revision = useRef(0);
  const writing = useRef(false);
  const reading = useRef(false);
  const spinningRef = useRef(false);
  spinningRef.current = spinning;

  const refresh = useCallback(async () => {
    if (writing.current || reading.current || spinningRef.current || !navigator.onLine) return;
    reading.current = true;
    try {
      const result = await readCloudData();
      if (writing.current || spinningRef.current) return;
      revision.current = result.revision;
      if (result.data) {
        latest.current = result.data;
        setData(result.data);
        setMigration(null);
        setFailed(false);
      } else if (owner) {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        let old: AppData | null = null;
        try {
          const parsed: unknown = raw ? JSON.parse(raw) : null;
          if (isAppData(parsed)) old = reviveData(parsed);
        } catch {
          /* Keep original backup untouched. */
        }
        if (old) setMigration(old);
        else {
          const empty = normalizeData({
            version: 1,
            draws: [],
            currentDrawId: "",
            merchants: [],
            settings: createSeedData().settings,
          });
          writing.current = true;
          try {
            revision.current = await writeCloudData(empty, result.revision);
            latest.current = empty;
            setData(empty);
          } finally {
            writing.current = false;
          }
        }
      }
    } catch {
      setFailed(true);
    } finally {
      reading.current = false;
    }
  }, [owner]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    window.addEventListener("online", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", refresh);
    };
  }, [refresh, email]);

  const migrate = async (take: boolean) => {
    if (writing.current || !navigator.onLine || !migration) return;
    const next = take
      ? migration
      : normalizeData({
          ...migration,
          draws: [],
          merchants: [],
          currentDrawId: "",
          settings: createSeedData().settings,
        });
    writing.current = true;
    setSaving(true);
    try {
      revision.current = await writeCloudData(next, revision.current);
      latest.current = next;
      setData(next);
      setMigration(null);
      toast.success("Pronto! Seus dados estão na nuvem.");
    } catch {
      toast.error(
        "Não deu para levar os dados. A cópia deste celular está intacta. Tente novamente.",
      );
    } finally {
      writing.current = false;
      setSaving(false);
    }
  };

  const mutate = useCallback(
    async (fn: (d: AppData) => AppData): Promise<boolean> => {
      if (!navigator.onLine || writing.current || !latest.current) {
        toast.error(
          !navigator.onLine
            ? "Sem internet. Conecte para salvar."
            : "Aguarde salvar a mudança anterior.",
        );
        return false;
      }
      writing.current = true;
      setSaving(true);
      const next = normalizeData(fn(latest.current));
      try {
        revision.current = await writeCloudData(next, revision.current);
        latest.current = next;
        setData(next);
        setFailed(false);
        return true;
      } catch (error) {
        const message =
          error && typeof error === "object" && "message" in error ? String(error.message) : "";
        toast.error(
          message.includes("Conflict")
            ? "Outra pessoa alterou os dados. Confira e tente novamente."
            : "Não foi possível salvar. Conecte à internet e tente novamente.",
        );
        return false;
      } finally {
        writing.current = false;
        setSaving(false);
        void refresh();
      }
    },
    [refresh],
  );

  const store = useMemo<Store>(() => {
    const safe = data ?? normalizeData({ ...createSeedData(), draws: [] });
    const current = (safe.draws.find((d) => d.id === safe.currentDrawId) ?? safe.draws[0]) as Draw;
    return {
      ready: data !== null,
      canEdit: online && !saving && !failed,
      saving,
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
  }, [data, spinning, recording, mutate, online, saving, failed]);

  if (migration)
    return (
      <div className="pt-safe pb-safe flex h-dvh flex-col items-center justify-center gap-5 bg-background px-6 text-center">
        <h1 className="font-display text-3xl text-gold">Roleta Coletividade</h1>
        <p className="max-w-sm text-xl font-bold">
          Encontramos sorteios salvos neste celular. Quer levar para a nuvem?
        </p>
        <Button
          variant="gold"
          size="touch"
          disabled={saving || !online}
          onClick={() => void migrate(true)}
        >
          Levar tudo
        </Button>
        <Button
          variant="soft"
          size="touch"
          disabled={saving || !online}
          onClick={() => void migrate(false)}
        >
          Começar do zero
        </Button>
        {!online && <p role="alert">Sem internet. Conecte para salvar.</p>}
      </div>
    );
  if (!data)
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <p role="status">
          {!online
            ? "Sem internet. Conecte para salvar."
            : failed
              ? "Não deu para carregar os dados."
              : owner
                ? "Carregando…"
                : "Aguarde a dona levar os dados para a nuvem."}
        </p>
        <Button variant="soft" onClick={() => void refresh()}>
          Tentar novamente
        </Button>
      </div>
    );
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
