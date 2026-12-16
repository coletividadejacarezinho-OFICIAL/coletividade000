import { VoucherPanel } from "@/components/VoucherPanel";
import { issueVoucher } from "@/lib/voucher";
import { recordedFileName } from "@/lib/video-integrity";
import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Square, Store, Video } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import logo from "@/assets/logo.png";
import { measureCircularLogoZoom } from "@/lib/circular-logo";
import { Wheel, type WheelHandle } from "@/components/roleta/Wheel";
import { CameraBubble } from "@/components/roleta/CameraBubble";
import { QuickPrizeSheet } from "@/components/roleta/QuickPrizeSheet";
import { RecordModeSheet } from "@/components/roleta/RecordModeSheet";
import { VideoReadySheet, type ReadyVideo } from "@/components/roleta/VideoReadySheet";
import { launchConfetti } from "@/components/roleta/confetti";
import { Button } from "@/components/ui/button";
import {
  COUNTDOWN_ROLL_SECONDS,
  COUNTDOWN_SPIN_DELAY_MS,
  COUNTDOWN_STEPS,
  COUNTDOWN_STEP_MS,
  MIN_NAMES,
  findMerchant,
  finishWinnerRemoval,
  makeId,
  randomIndex,
  turnsFor,
  type CameraSide,
  type RecordMode,
} from "@/lib/roleta";
import {
  playApplause,
  playCountBeat,
  playCountGo,
  playDrumRoll,
  playFanfare,
  playTick,
  unlockAudio,
  vibrate,
} from "@/lib/sound";
import { openCamera, stopStream, type Facing } from "@/lib/camera";
import { canRecord, startStageRecording, type StageRecording } from "@/lib/recorder";
import { useStore } from "@/lib/store";
import { useVideos } from "@/lib/video-store";
import { useAccount } from "@/lib/account";
import { type SavedVideo } from "@/lib/video-library";
import { cn } from "@/lib/utils";
import {
  CAMERA_FAIL_MESSAGE,
  UNSUPPORTED_MESSAGE,
  formatElapsed,
  shareMessage,
  videoFileName,
} from "@/lib/video";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Roleta · Roleta Coletividade" },
      {
        name: "description",
        content:
          "Gire a roleta de sorteio do grupo Coletividade Jacarezinho PR e descubra o ganhador.",
      },
      { property: "og:title", content: "Roleta · Roleta Coletividade" },
      {
        property: "og:description",
        content: "Roleta de sorteio do grupo Coletividade Jacarezinho PR.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RoletaPage,
});

interface WinnerShown {
  name: string;
  prize: string;
  merchant: string;
}

function RoletaPage() {
  const { userId } = useAccount();
  const { enqueue } = useVideos();
  const recMetadata = useRef<{
    drawId: string;
    title: string;
    prize: string;
    startedAt: number;
  } | null>(null);
  const {
    current,
    data,
    spinning,
    setSpinning,
    recording,
    setRecording,
    updateDraw,
    updateSettings,
    canEdit,
  } = useStore();
  // Migration 0008 writes both fields, even on a legacy save. Until a
  // confirmed read contains them, keep the original draw path intact.
  const vouchersReady = Array.isArray(data.vouchers) && data.voucherDays !== undefined;
  const settings = data.settings;
  const merchant = findMerchant(data, current.merchantId);
  const [failedMerchantLogo, setFailedMerchantLogo] = useState<string | undefined>();
  const [merchantLogoZoom, setMerchantLogoZoom] = useState<{src:string;zoom:number}>();
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const wheelRef = useRef<WheelHandle>(null);
  const liveNameRef = useRef<HTMLSpanElement>(null);
  const confettiRef = useRef<HTMLCanvasElement>(null);
  const [winner, setWinner] = useState<WinnerShown | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [today, setToday] = useState("");
  const stageRef = useRef<HTMLElement>(null);
  const recRef = useRef<StageRecording | null>(null);
  const startAbortRef = useRef<AbortController | null>(null);
  const interruptRef = useRef<() => void>(() => {});
  const recWinnerRef = useRef<string | null>(null);
  const [recStart, setRecStart] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);
  const [readyVideo, setReadyVideo] = useState<ReadyVideo | null>(null);
  const [countStep, setCountStep] = useState<number | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [modeOpen, setModeOpen] = useState(false);
  const [cam, setCam] = useState<{ stream: MediaStream; facing: Facing } | null>(null);
  const camRef = useRef<MediaStream | null>(null);
  const [flipping, setFlipping] = useState(false);
  const countTimers = useRef<number[]>([]);
  const mountedRef = useRef(true);
  const spinRun = useRef(0);
  const spinActive = useRef(false);
  const countdownDone = useRef<((completed: boolean) => void) | null>(null);
  const committedWinner = useRef<WinnerShown | null>(null);
  const interruptSpin = () => {
    spinRun.current++;
    for (const id of countTimers.current) window.clearTimeout(id);
    countTimers.current = [];
    countdownDone.current?.(false);
    countdownDone.current = null;
    wheelRef.current?.finish();
    if (mountedRef.current) {
      setCountStep(null);
      if (committedWinner.current) setWinner(committedWinner.current);
    }
    spinActive.current = false;
    setSpinning(false);
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      interruptSpin();
    };
  }, []);

  /** Shows 3, 2, 1, VALENDO! over the wheel; resolves when the wheel should start. */
  const runCountdown = () =>
    new Promise<boolean>((resolve) => {
      countdownDone.current = resolve;
      const later = (fn: () => void, ms: number) =>
        countTimers.current.push(window.setTimeout(fn, ms));
      if (settingsRef.current.sound) playDrumRoll(COUNTDOWN_ROLL_SECONDS);
      COUNTDOWN_STEPS.forEach((_, i) => {
        later(() => {
          setCountStep(i);
          const isGo = i === COUNTDOWN_STEPS.length - 1;
          vibrate(isGo ? [60, 40, 120] : 50);
          if (settingsRef.current.sound) {
            if (isGo) playCountGo();
            else playCountBeat();
          }
        }, i * COUNTDOWN_STEP_MS);
      });
      const goAt = (COUNTDOWN_STEPS.length - 1) * COUNTDOWN_STEP_MS;
      later(() => {
        countdownDone.current = null;
        resolve(true);
      }, goAt + COUNTDOWN_SPIN_DELAY_MS);
      later(() => setCountStep(null), goAt + 950);
    });

  useEffect(() => {
    if (recStart === null) return;
    const id = window.setInterval(() => setElapsed((Date.now() - recStart) / 1000), 250);
    return () => window.clearInterval(id);
  }, [recStart]);

  const showCamera = (stream: MediaStream | null, facing: Facing) => {
    camRef.current = stream;
    if (!stream) {
      setCam(null);
      return;
    }
    // if the phone takes the camera away, the bubble goes and the voice keeps recording
    stream.getVideoTracks()[0]?.addEventListener("ended", () => {
      if (camRef.current === stream) showCamera(null, facing);
    });
    setCam({ stream, facing });
  };

  const closeCamera = () => {
    stopStream(camRef.current);
    showCamera(null, "user");
  };

  // Backgrounding also invalidates permission requests that cannot be dismissed by JS.
  useEffect(() => {
    const leave = () => interruptRef.current();
    const visibility = () => {
      if (document.visibilityState === "hidden") leave();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", leave);
    document.addEventListener("freeze", leave);
    return () => {
      leave();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("freeze", leave);
    };
  }, []);

  const askRecordMode = () => {
    if (busy || recording) return;
    setModeOpen(true);
  };

  const chooseRecordMode = (mode: RecordMode) => {
    // A saved preference is only a reminder, never permission to start recording.
    if (!modeOpen || busy || recording) return;
    setModeOpen(false);
    if (mode !== settingsRef.current.recordMode) updateSettings({ recordMode: mode });
    void startRecording(mode);
  };

  const startRecording = async (mode: RecordMode) => {
    if (busy || recording) return;
    if (!stageRef.current || !canRecord()) {
      toast.error(UNSUPPORTED_MESSAGE, { duration: 7000 });
      return;
    }
    const controller = new AbortController();
    startAbortRef.current = controller;
    setBusy(true);
    let camera: MediaStream | null = null;
    try {
      unlockAudio(settingsRef.current.volume);
      if (mode === "camera") {
        camera = await openCamera("user");
        if (controller.signal.aborted || !mountedRef.current) {
          stopStream(camera);
          return;
        }
        camRef.current = camera;
        if (!camera) toast(CAMERA_FAIL_MESSAGE, { duration: 6000 });
      }
      const rec = await startStageRecording({
        stage: stageRef.current,
        confetti: confettiRef.current,
        signal: controller.signal,
        onInterrupted: () => {
          closeCamera();
          setBusy(true);
          setRecStart(null);
        },
      });
      if (controller.signal.aborted || !mountedRef.current) {
        rec.cancel();
        stopStream(camera);
        return;
      }
      showCamera(camera, "user");
      recRef.current = rec;
      recWinnerRef.current = null;
      setElapsed(0);
      setRecStart(Date.now());
      setRecording(true);
      recMetadata.current = {
        drawId: current.id,
        title: current.title,
        prize: current.prize,
        startedAt: Date.now(),
      };
      void rec.done
        .then((result) => finishRecording(result))
        .catch(() => {
          toast.error("Não deu para recuperar o vídeo desta gravação. Tente de novo.");
        })
        .finally(() => {
          if (recRef.current === rec) recRef.current = null;
          closeCamera();
          setRecording(false);
          setRecStart(null);
          setBusy(false);
        });
      if (rec.micDenied) {
        toast("Sem o microfone: o vídeo vai gravar só a roleta e os sons do app.", {
          duration: 6000,
        });
      }
    } catch {
      stopStream(camera);
      closeCamera();
      setRecording(false);
      if (!controller.signal.aborted)
        toast.error("Não deu para começar a gravar. Tente de novo.", { duration: 7000 });
    } finally {
      if (startAbortRef.current === controller) startAbortRef.current = null;
      setBusy(false);
    }
  };

  const flipCamera = async () => {
    if (!cam || flipping) return;
    setFlipping(true);
    const from = cam.facing;
    const to: Facing = from === "user" ? "environment" : "user";
    // many phones can't open both cameras at once: close this one first
    stopStream(cam.stream);
    camRef.current = null;
    const controller = new AbortController();
    startAbortRef.current = controller;
    let stream = await openCamera(to);
    let facing = to;
    if (!stream && !controller.signal.aborted) {
      stream = await openCamera(from);
      facing = from;
      if (stream) toast("Não deu para trocar de câmera.", { duration: 4000 });
    }
    if (controller.signal.aborted || !recRef.current || !mountedRef.current) {
      stopStream(stream);
    } else {
      showCamera(stream, facing);
      if (!stream) toast(CAMERA_FAIL_MESSAGE, { duration: 6000 });
    }
    if (startAbortRef.current === controller) startAbortRef.current = null;
    setFlipping(false);
  };

  const finishRecording = (result: import("@/lib/recorder").RecordingResult) => {
    const metadata = recMetadata.current ?? {
      drawId: current.id,
      title: current.title,
      prize: current.prize,
      startedAt: recStart ?? Date.now(),
    };
    const id = crypto.randomUUID();
    const recordedAt = Date.now();
    const fileName = recordedFileName(
      videoFileName(metadata.title, new Date(recordedAt), result.mimeType),
      !!result.interrupted,
      result.expectedAudio,
    );
    const mimeType = result.mimeType.split(";")[0] ?? "video/webm";
    const video: SavedVideo = {
      id,
      userId,
      drawId: metadata.drawId,
      drawTitle: metadata.title,
      prize: metadata.prize,
      winnerName: recWinnerRef.current,
      recordedAt,
      duration: result.expectedDuration,
      size: result.blob.size,
      mimeType,
      fileName,
      storagePath: `${userId}/${id}.${mimeType === "video/mp4" ? "mp4" : "webm"}`,
    };
    setReadyVideo({
      id,
      blob: result.blob,
      mimeType: result.mimeType,
      fileName,
      message: shareMessage(metadata.title, recWinnerRef.current, metadata.prize),
      interrupted: result.interrupted ?? false,
      expectedDuration: result.expectedDuration,
      expectedBytes: result.blob.size,
    });
    void enqueue(video, result.blob);
  };

  const stopRecording = async (interrupted = false) => {
    const rec = recRef.current;
    startAbortRef.current?.abort();
    closeCamera();
    setRecStart(null);
    if (!rec) {
      setRecording(false);
      if (!startAbortRef.current) setBusy(false);
      return;
    }
    setBusy(true);
    // Completion is observed exactly once by the handler installed at startup.
    await rec.stop(interrupted).catch(() => undefined);
  };
  interruptRef.current = () => {
    interruptSpin();
    void stopRecording(true);
  };

  useEffect(() => {
    setToday(format(new Date(), "d 'de' MMMM 'de' yyyy", { locale: ptBR }));
  }, []);

  useEffect(() => {
    const previous = current.winners[0];
    setWinner(
      previous
        ? { name: previous.name, prize: current.prize, merchant: merchant?.name ?? "" }
        : null,
    );
  }, [current.id]);

  const onTick = useCallback((name: string, index: number) => {
    if (liveNameRef.current) liveNameRef.current.textContent = `${index + 1} — ${name}`;
    if (settingsRef.current.sound) playTick();
  }, []);

  const celebrate = () => {
    if (confettiRef.current) launchConfetti(confettiRef.current);
    setFlashKey((k) => k + 1);
    vibrate([180, 80, 180, 80, 400]);
    if (settingsRef.current.sound) {
      playFanfare();
      if (settingsRef.current.applause) playApplause();
    }
  };

  const handleSpin = async () => {
    if (
      busy ||
      spinActive.current ||
      spinning ||
      canEdit === false ||
      !navigator.onLine ||
      !wheelRef.current
    )
      return;
    if (settings.sound) unlockAudio(settings.volume);

    const list = finishWinnerRemoval(current).names ?? current.names;
    if (list.length < MIN_NAMES) {
      setWinner(null);
      toast.error("Coloque pelo menos 2 nomes na aba Nomes.");
      return;
    }

    const drawId = current.id;
    const prize = current.prize;
    const merchantName = merchant?.name ?? "";
    const run = ++spinRun.current;
    spinActive.current = true;
    committedWinner.current = null;
    setWinner(null);
    setSpinning(true);
    if (settings.countdown) {
      const completed = await runCountdown();
      if (!completed || run !== spinRun.current || !mountedRef.current) return;
    }
    const index = randomIndex(list.length);
    const name = list[index] ?? "";
    const entry = { id: makeId(), name, at: Date.now() };
    const voucher = vouchersReady && prize.trim() ? issueVoucher({
      winnerId: entry.id, name, prize, shop: merchantName || "Coletividade Jacarezinho PR",
      address: merchant?.address ?? "",
    }, entry.at, data.voucherDays ?? 7) : undefined;
    // Commit the selected winner before animation: disconnects cannot lose a result.
    const saved = await updateDraw(drawId, (d) => ({
      names: list,
      winners: [entry, ...d.winners],
      pendingRemoval: d.removeWinner ? name : undefined,
    }), voucher);
    if (!saved) {
      if (run !== spinRun.current) return;
      spinActive.current = false;
      setSpinning(false);
      return;
    }
    const result = { name, prize, merchant: merchantName };
    committedWinner.current = result;
    recWinnerRef.current = name;
    if (run !== spinRun.current || !mountedRef.current || !wheelRef.current) {
      if (mountedRef.current) setWinner(result);
      return;
    }
    if (liveNameRef.current) liveNameRef.current.textContent = "…";

    await wheelRef.current.spin(
      list,
      index,
      settings.spinDuration * 1000,
      turnsFor(settings.spinDuration),
    );

    if (run !== spinRun.current || !mountedRef.current) return;

    if (recRef.current) recWinnerRef.current = name;
    setWinner({ name, prize, merchant: merchantName });
    celebrate();
    countTimers.current.push(
      window.setTimeout(() => {
        spinActive.current = false;
        if (current.removeWinner)
          void updateDraw(drawId, finishWinnerRemoval).finally(() => setSpinning(false));
        else setSpinning(false);
      }, 4800),
    );
  };

  const count = current.names.length;
  const helpText = !recording
    ? "Toque em Gravar, fale com o pessoal, depois toque em GIRAR"
    : winner
      ? "Fale com o ganhador e toque em Parar"
      : "Gravando sua voz e a roleta. Toque em GIRAR";

  return (
    <div className="flex h-full flex-col">
      <div className="stage-frame flex min-h-0 flex-1 items-center justify-center px-2 pt-2">
        <section
          ref={stageRef}
          className="status-stage relative flex flex-col items-center justify-between overflow-hidden rounded-[1.75rem] border border-border bg-gradient-stage px-[4cqw] py-[2.5cqh] shadow-card"
          aria-label="Roleta do sorteio"
        >
          {recording && (
            <span
              className={cn(
                "absolute top-[2cqh] z-30 animate-rec-blink rounded-full bg-destructive px-3 py-1 text-sm font-extrabold tabular-nums text-destructive-foreground shadow-card",
                cam && settings.cameraSide === "right" ? "left-[3cqw]" : "right-[3cqw]",
              )}
              role="status"
            >
              ● {formatElapsed(elapsed)}
            </span>
          )}
          {cam && (
            <CameraBubble
              stream={cam.stream}
              mirrored={cam.facing === "user"}
              side={settings.cameraSide}
              onSideChange={(side: CameraSide) => updateSettings({ cameraSide: side })}
              onFlip={() => void flipCamera()}
              flipping={flipping}
            />
          )}
          <img
            data-rec="img"
            src={logo}
            alt="Coletividade Jacarezinho PR"
            width={512}
            height={512}
            className="h-[12cqh] w-[12cqh] drop-shadow-xl"
          />
          <div className="w-full text-center leading-none">
            <h1 className="font-display text-[8cqw]">
              <button
                type="button"
                data-rec="text"
                disabled={spinning}
                onClick={() => setQuickOpen(true)}
                className="block w-full truncate text-gradient-gold drop-shadow"
              >
                {current.title}
              </button>
            </h1>
            <button
              type="button"
              data-rec="box"
              disabled={spinning}
              onClick={() => setQuickOpen(true)}
              aria-label="Trocar a cortesia e o comércio"
              className="mt-[1cqh] flex w-full items-center gap-[3cqw] rounded-2xl border-2 border-gold/45 bg-night/60 px-[3cqw] py-[1cqh] text-left shadow-card"
            >
              {merchant ? (
                merchant.logo &&
                !merchant.logo.startsWith("storage:") &&
                merchant.logo !== failedMerchantLogo ? (
                  <span
                    data-rec="box"
                    className="h-[8.5cqh] w-[8.5cqh] shrink-0 rounded-full bg-gold p-[0.45cqh]"
                  >
                    <span data-logo-frame className="block h-full w-full overflow-hidden rounded-full bg-cream">
                      <img
                        key={merchant.logo}
                        data-rec="logo"
                        src={merchant.logo}
                        onLoad={(e) => setMerchantLogoZoom({src:merchant.logo!,zoom:measureCircularLogoZoom(e.currentTarget)})}
                        onError={() => setFailedMerchantLogo(merchant.logo)}
                        alt={`Logo de ${merchant.name}`}
                        className="block h-full w-full object-cover object-center"
                        style={{transform:`scale(${merchantLogoZoom&&merchantLogoZoom.src===merchant.logo?merchantLogoZoom.zoom:1})`}}
                      />
                    </span>
                  </span>
                ) : (
                  <span
                    data-rec="box"
                    className="flex h-[8.5cqh] w-[8.5cqh] shrink-0 items-center justify-center rounded-full border-2 border-gold-bright bg-gold"
                  >
                    <span
                      data-rec="text"
                      className="font-display text-[8cqw] leading-none text-primary-foreground"
                    >
                      {merchant.name.trim().charAt(0).toLocaleUpperCase("pt-BR")}
                    </span>
                  </span>
                )
              ) : (
                <span className="flex h-[8.5cqh] w-[8.5cqh] shrink-0 items-center justify-center rounded-full border-2 border-dashed border-gold/70 text-gold">
                  <Store className="h-1/2 w-1/2" />
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-[0.4cqh]">
                {merchant ? (
                  <>
                    <span
                      data-rec="text"
                      className="text-[3.3cqw] font-extrabold leading-none text-muted-foreground"
                    >
                      Oferecimento:
                    </span>
                    <span
                      data-rec="text"
                      className="truncate font-display text-[5.6cqw] leading-tight text-gold-bright"
                    >
                      {merchant.name}
                    </span>
                  </>
                ) : (
                  <span className="truncate text-[4.2cqw] font-extrabold leading-tight text-muted-foreground">
                    Toque para escolher o comércio
                  </span>
                )}
                {current.prize ? (
                  <span
                    data-rec="text"
                    className="line-clamp-2 break-words text-[3.9cqw] font-extrabold leading-tight text-cream"
                  >
                    Cortesia: <span className="text-gold-bright">{current.prize}</span>
                  </span>
                ) : (
                  <span className="truncate text-[4cqw] font-bold leading-tight text-muted-foreground">
                    Toque para escrever a cortesia
                  </span>
                )}
              </span>
            </button>
          </div>

          <div className="relative mt-[1cqh] w-[min(88cqw,50cqh)]">
            <Wheel
              ref={wheelRef}
              names={current.names}
              idle={settings.idleSpin && !spinning && !winner}
              celebrating={!!winner}
              logoSrc={logo}
              onTick={onTick}
            />
            {countStep !== null && (
              <div
                className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
                aria-live="assertive"
              >
                <span
                  key={countStep}
                  data-rec="countdown"
                  className={cn(
                    "animate-count-pop whitespace-nowrap font-display leading-none text-countdown",
                    countStep === COUNTDOWN_STEPS.length - 1 ? "text-[19cqw]" : "text-[48cqw]",
                  )}
                >
                  {COUNTDOWN_STEPS[countStep]}
                </span>
              </div>
            )}
            {winner && (
              <button
                type="button"
                onClick={() => setWinner(null)}
                className="absolute left-1/2 top-1/2 z-20 w-[96cqw] -translate-x-1/2 -translate-y-1/2"
                aria-label="Fechar faixa do ganhador"
              >
                <div
                  data-rec="box"
                  className="animate-winner-pop rounded-2xl border-[3px] border-gold bg-night/95 px-[4cqw] py-[2cqh] text-center shadow-gold"
                >
                  <p
                    data-rec="text"
                    className="font-display text-[5.5cqw] tracking-widest text-gold"
                  >
                    GANHADOR(A)
                  </p>
                  <p
                    data-rec="text"
                    className="my-[0.6cqh] line-clamp-2 break-words font-display text-[11cqw] leading-[1.05] text-cream"
                  >
                    {winner.name}
                  </p>
                  {winner.prize && (
                    <p data-rec="text" className="text-[4.4cqw] font-extrabold text-gold-bright">
                      Cortesia: {winner.prize}
                    </p>
                  )}
                  {winner.merchant && (
                    <p data-rec="text" className="mt-[0.3cqh] text-[3.8cqw] font-bold text-cream">
                      Oferecimento: {winner.merchant}
                    </p>
                  )}
                </div>
              </button>
            )}
          </div>

          <div
            data-rec="box"
            className="flex h-[8.5cqh] w-full items-center justify-center rounded-2xl border-2 border-primary/50 bg-night/80 px-[3cqw] text-center shadow-glow"
            aria-live="polite"
          >
            {spinning ? (
              <span
                key="live"
                data-rec="text"
                ref={liveNameRef}
                className="line-clamp-2 break-words font-display text-[5.5cqw] leading-tight text-gold-bright"
              />
            ) : (
              <span
                key="idle"
                data-rec="text"
                className="truncate text-[4.6cqw] font-extrabold text-cream"
              >
                {count} participantes · boa sorte!
              </span>
            )}
          </div>

          <p data-rec="text" className="text-[3.4cqw] font-bold text-muted-foreground">
            Jacarezinho · PR{today && <> · {today}</>}
          </p>
        </section>
      </div>

      <div className="flex shrink-0 gap-3 px-4 pt-3">
        {recording ? (
          <Button
            variant="destructive"
            size="xl"
            className="px-4"
            disabled={busy}
            onClick={() => void stopRecording()}
          >
            <Square className="fill-current" /> {busy ? "Finalizando…" : "Parar"}
          </Button>
        ) : (
          <Button
            variant="rec"
            size="xl"
            className="px-4"
            disabled={spinning || busy}
            onClick={askRecordMode}
          >
            <Video /> Gravar
          </Button>
        )}
        <Button
          variant="spin"
          size="xl"
          className="h-16 flex-1 text-3xl tracking-wider"
          disabled={spinning || busy}
          onClick={() => void handleSpin()}
        >
          {spinning ? "GIRANDO…" : "GIRAR"}
        </Button>
      </div>
      <p className="shrink-0 px-4 pb-2 pt-1.5 text-center text-sm font-bold text-muted-foreground">
        {helpText}
        {vouchersReady && <VoucherPanel />}
      </p>

      <canvas
        ref={confettiRef}
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
        aria-hidden
      />
      {flashKey > 0 && (
        <div
          key={flashKey}
          data-rec-flash
          className="pointer-events-none fixed inset-0 z-40 animate-flash bg-gold-bright"
          aria-hidden
        />
      )}

      <VideoReadySheet video={readyVideo} onClose={() => setReadyVideo(null)} />
      <QuickPrizeSheet open={quickOpen} onOpenChange={setQuickOpen} />
      <RecordModeSheet
        open={modeOpen}
        onOpenChange={setModeOpen}
        last={settings.recordMode}
        onChoose={chooseRecordMode}
      />
    </div>
  );
}
