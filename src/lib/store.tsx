import { closeVoucher, type Voucher, type VoucherOperation } from "./voucher";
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
  finishLegacyImport,
  legacyImportWasHandled,
  readDeviceData,
  rememberDeviceData,
} from "./device-cache";

import {
  STORAGE_KEY,
  createDraw,
  createSeedData,
  finishWinnerRemoval,
  isAppData,
  normalizeData,
  reviveData,
  planParticipantEdit,
  type ParticipantEdit,
  type AppData,
  type Draw,
  type Merchant,
  type Settings,
} from "./roleta";

import { transferPlan } from "./enigma-report";
import type { Result as ConferenceResult } from "./enigma-conference";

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
  editParticipant: (edit: ParticipantEdit, name: string) => Promise<boolean>;
  importConference: (snapshot: Draw, result: ConferenceResult) => Promise<boolean>;
  setVoucherDays: (days: number) => Promise<boolean>;
  redeem: (code: string, closed: NonNullable<Voucher["closed"]>) => Promise<boolean>;
  updateDraw: (id: string, patch: Partial<Draw> | ((d: Draw) => Partial<Draw>), voucher?: Voucher) => Promise<boolean>;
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
  const { online, userId, verified } = useAccount();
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
  const recordingRef = useRef(false);
  const writeGeneration = useRef(0);
  const alive = useRef(true);
  spinningRef.current = spinning;
  recordingRef.current = recording;

  useEffect(() => {
    alive.current = true;
    const cached = readDeviceData(userId);
    if (cached && !latest.current) {
      latest.current = cached.data;
      revision.current = cached.revision;
      setData(cached.data);
    }
    return () => {
      alive.current = false;
    };
  }, [userId]);

  const refresh = useCallback(async () => {
    if (
      writing.current ||
      reading.current ||
      spinningRef.current ||
      recordingRef.current ||
      verified === false ||
      !navigator.onLine
    )
      return;
    const generation = writeGeneration.current;
    reading.current = true;
    try {
      const result = await readCloudData(userId);
      if (
        !alive.current ||
        writing.current ||
        spinningRef.current ||
        recordingRef.current ||
        generation !== writeGeneration.current ||
        result.revision < revision.current
      )
        return;
      revision.current = result.revision;
      if (result.data) {
        latest.current = result.data;
        setData(result.data);
        rememberDeviceData(userId, result.data, result.revision);
        setMigration(null);
        setFailed(false);
        // The confirmed Cloud marker survives failures, closed apps and two-name lists.
        if (result.data.draws.some((draw) => draw.pendingRemoval)) {
          const next = {
            ...result.data,
            draws: result.data.draws.map((draw) =>
              draw.pendingRemoval ? { ...draw, ...finishWinnerRemoval(draw) } : draw,
            ),
          };
          writing.current = true;
          writeGeneration.current++;
          setSaving(true);
          try {
            const savedRevision = await writeCloudData(next, result.revision, userId);
            if (!alive.current) return;
            revision.current = savedRevision;
            latest.current = next;
            setData(next);
            rememberDeviceData(userId, next, savedRevision);
          } finally {
            writing.current = false;
            setSaving(false);
          }
        }
      } else {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        let old: AppData | null = null;
        try {
          const parsed: unknown = raw ? JSON.parse(raw) : null;
          if (!legacyImportWasHandled() && isAppData(parsed)) old = reviveData(parsed);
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
            revision.current = await writeCloudData(empty, result.revision, userId);
            latest.current = empty;
            setData(empty);
            rememberDeviceData(userId, empty, revision.current);
            setFailed(false);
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
  }, [userId, verified]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    window.addEventListener("online", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", refresh);
    };
  }, [refresh]);

  useEffect(() => {
    if (!spinning && !recording && data?.draws.some((draw) => draw.pendingRemoval)) void refresh();
  }, [spinning, recording, refresh]);

  const migrate = async (take: boolean) => {
    if (writing.current || verified === false || !navigator.onLine || !migration) return;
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
      revision.current = await writeCloudData(next, revision.current, userId);
      finishLegacyImport();
      rememberDeviceData(userId, next, revision.current);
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
    async (fn: (d: AppData) => AppData | null, operation?: VoucherOperation): Promise<boolean> => {
      if (!navigator.onLine || verified === false || writing.current || !latest.current) {
        toast.error(
          !navigator.onLine
            ? "Sem internet. Conecte para salvar."
            : "Aguarde salvar a mudança anterior.",
        );
        return false;
      }
      writing.current = true;
      writeGeneration.current++;
      setSaving(true);
      try {
        const candidate = fn(latest.current);
        if (!candidate) return false;
        const next = normalizeData(candidate);
        revision.current = await writeCloudData(next, revision.current, userId, operation);
        if (!alive.current) return false;
        latest.current = next;
        setData(next);
        rememberDeviceData(userId, next, revision.current);
        setFailed(false);
        return true;
      } catch (error) {
        const message =
          error && typeof error === "object" && "message" in error ? String(error.message) : "";
        toast.error(
          message.includes("Conflict")
            ? "Sua conta alterou os dados em outra tela. Confira e tente novamente."
            : "Não deu para salvar. Tente de novo.",
        );
        return false;
      } finally {
        writing.current = false;
        setSaving(false);
      }
    },
    [refresh, userId, verified],
  );

  const store = useMemo<Store>(() => {
    const safe = data ?? normalizeData({ ...createSeedData(), draws: [] });
    const current = (safe.draws.find((d) => d.id === safe.currentDrawId) ?? safe.draws[0]) as Draw;
    return {
      ready: data !== null,
      canEdit: online && verified !== false && !saving && !failed,
      saving,
      data: safe,
      current,
      spinning,
      setSpinning: (value) => {
        spinningRef.current = value;
        setSpinning(value);
      },
      recording,
      setRecording: (value) => {
        recordingRef.current = value;
        setRecording(value);
      },
      editParticipant: (edit, name) =>
        mutate((d) => {
          if (spinningRef.current || recordingRef.current || failed || !online) {
            toast.error("Aguarde o fim do sorteio ou da gravação.");
            return null;
          }
          const result = planParticipantEdit(d, edit, name);
          if ("error" in result) {
            toast.error(result.error);
            return null;
          }
          return {
            ...d,
            draws: d.draws.map((dr) =>
              dr.id === edit.draw.id ? { ...dr, names: result.names } : dr,
            ),
          };
        }),
      importConference: (snapshot, result) => mutate((d) => {
        if (spinningRef.current || recordingRef.current || failed || !online || d.currentDrawId !== snapshot.id) { toast.error("Sorteio em uso ou alterado. Confira novamente."); return null; }
        const draw = d.draws.find(dr => dr.id === snapshot.id);
        if (!draw || draw.winners.length || JSON.stringify(draw) !== JSON.stringify(snapshot)) { toast.error("Lista ou sorteio mudou. Confira novamente."); return null; }
        try { const plan = transferPlan(draw, result); if (!plan.added) return null; return {...d, draws: d.draws.map(dr => dr.id === draw.id ? {...dr, names: plan.names} : dr)}; }
        catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível importar."); return null; }
      }),
      setVoucherDays: (days) => mutate(d => ({ ...d, voucherDays: days }), {kind:"days",days}),
      redeem: (code, closed) => mutate(d => {
        const vouchers = closeVoucher(d.vouchers ?? [], code, closed);
        return vouchers ? { ...d, vouchers } : null;
      }, {kind:"close",code,action:closed.action}),
      updateDraw: (id, patch, voucher) =>
        mutate((d) => voucher && (!d.draws.some(dr => dr.id === id) ||
          d.vouchers?.some(v => v.code === voucher.code || v.winnerId === voucher.winnerId)) ? null : ({
          ...d,
          ...(voucher ? { vouchers: [voucher, ...(d.vouchers ?? [])] } : {}),
          draws: d.draws.map((dr) =>
            dr.id === id ? { ...dr, ...(typeof patch === "function" ? patch(dr) : patch) } : dr,
          ),
        }), voucher ? {kind:"issue",voucher,drawId:id} : undefined),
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
      replaceAll: (next) => mutate(d => ({...next, vouchers: d.vouchers, voucherDays: d.voucherDays})),
      eraseAll: () =>
        mutate((d) => {
          const draw = createDraw();
          return { ...d, draws: [draw], currentDrawId: draw.id, settings: { ...d.settings } };
        }),
    };
  }, [data, spinning, recording, mutate, online, verified, saving, failed]);

  if (migration)
    return (
      <div className="pt-safe pb-safe flex h-dvh flex-col items-center justify-center gap-5 bg-background px-6 text-center">
        <h1 className="font-display text-3xl text-gold">Roleta Coletividade</h1>
        <p className="max-w-sm text-xl font-bold">
          Encontramos sorteios salvos neste celular. Quer levar para a sua conta?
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
              : "Carregando…"}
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
