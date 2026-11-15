import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Video } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import logo from "@/assets/logo-coletividade.webp";
import { Wheel, type WheelHandle } from "@/components/roleta/Wheel";
import { launchConfetti } from "@/components/roleta/confetti";
import { Button } from "@/components/ui/button";
import { MIN_NAMES, makeId, randomIndex, removeFirst, turnsFor } from "@/lib/roleta";
import { playApplause, playFanfare, playTick, unlockAudio, vibrate } from "@/lib/sound";
import { useStore } from "@/lib/store";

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
    ],
  }),
  component: RoletaPage,
});

interface WinnerShown {
  name: string;
  prize: string;
}

function RoletaPage() {
  const { current, data, spinning, setSpinning, updateDraw } = useStore();
  const settings = data.settings;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const wheelRef = useRef<WheelHandle>(null);
  const liveNameRef = useRef<HTMLSpanElement>(null);
  const confettiRef = useRef<HTMLCanvasElement>(null);
  const [winner, setWinner] = useState<WinnerShown | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(format(new Date(), "d 'de' MMMM 'de' yyyy", { locale: ptBR }));
  }, []);

  useEffect(() => {
    setWinner(null);
  }, [current.id]);

  const onTick = useCallback((name: string) => {
    if (liveNameRef.current) liveNameRef.current.textContent = name;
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
    if (spinning || !wheelRef.current) return;
    if (settings.sound) unlockAudio(settings.volume);

    let list = current.names;
    if (current.pendingRemoval) {
      list = removeFirst(list, current.pendingRemoval);
      updateDraw(current.id, { names: list, pendingRemoval: undefined });
    }
    if (list.length < MIN_NAMES) {
      setWinner(null);
      toast.error("Coloque pelo menos 2 nomes na aba Nomes.");
      return;
    }

    const drawId = current.id;
    const prize = current.prize;
    const index = randomIndex(list.length);
    setWinner(null);
    setSpinning(true);
    if (liveNameRef.current) liveNameRef.current.textContent = "…";

    await wheelRef.current.spin(
      list,
      index,
      settings.spinDuration * 1000,
      turnsFor(settings.spinDuration),
    );

    const name = list[index] ?? "";
    updateDraw(drawId, (d) => ({
      winners: [{ id: makeId(), name, at: Date.now() }, ...d.winners],
      pendingRemoval: d.removeWinner ? name : undefined,
    }));
    setSpinning(false);
    setWinner({ name, prize });
    celebrate();
  };

  const count = current.names.length;

  return (
    <div className="flex h-full flex-col">
      <div className="stage-frame flex min-h-0 flex-1 items-center justify-center px-2 pt-2">
        <section
          className="status-stage relative flex flex-col items-center justify-between overflow-hidden rounded-[1.75rem] border border-primary/30 bg-gradient-stage px-[4cqw] py-[2.5cqh] shadow-card"
          aria-label="Roleta do sorteio"
        >
          <img
            src={logo}
            alt="Coletividade Jacarezinho PR"
            width={512}
            height={512}
            className="h-[14cqh] w-[14cqh] drop-shadow-xl"
          />
          <div className="w-full text-center leading-none">
            <h1 className="truncate font-display text-[8.5cqw] text-gradient-gold drop-shadow">
              {current.title}
            </h1>
            <p className="mt-[0.8cqh] truncate text-[4.4cqw] font-extrabold text-cream">
              Prêmio: <span className="text-gold-bright">{current.prize || "—"}</span>
            </p>
          </div>

          <div className="relative mt-[1.5cqh] w-[min(88cqw,50cqh)]">
            <Wheel
              ref={wheelRef}
              names={current.names}
              idle={settings.idleSpin && !spinning && !winner}
              celebrating={!!winner}
              logoSrc={logo}
              onTick={onTick}
            />
            {winner && (
              <button
                type="button"
                onClick={() => setWinner(null)}
                className="absolute left-1/2 top-1/2 z-20 w-[96cqw] -translate-x-1/2 -translate-y-1/2"
                aria-label="Fechar faixa do ganhador"
              >
                <div className="animate-winner-pop rounded-2xl border-[3px] border-gold bg-emerald-deep/95 px-[4cqw] py-[2cqh] text-center shadow-gold">
                  <p className="font-display text-[5.5cqw] tracking-widest text-gold">
                    GANHADOR(A)
                  </p>
                  <p className="my-[0.6cqh] line-clamp-2 break-words font-display text-[11cqw] leading-[1.05] text-cream">
                    {winner.name}
                  </p>
                  {winner.prize && (
                    <p className="text-[4.4cqw] font-extrabold text-gold-bright">
                      Prêmio: {winner.prize}
                    </p>
                  )}
                </div>
              </button>
            )}
          </div>

          <div
            className="flex h-[8.5cqh] w-full items-center justify-center rounded-2xl border-2 border-primary/50 bg-emerald-deep/80 px-[3cqw] text-center shadow-glow"
            aria-live="polite"
          >
            {spinning ? (
              <span
                key="live"
                ref={liveNameRef}
                className="truncate font-display text-[8cqw] text-gold-bright"
              />
            ) : (
              <span key="idle" className="truncate text-[4.6cqw] font-extrabold text-cream">
                {count} participantes · boa sorte!
              </span>
            )}
          </div>

          <p className="text-[3.4cqw] font-bold text-muted-foreground">
            Jacarezinho · PR{today && <> · {today}</>}
          </p>
        </section>
      </div>

      <div className="flex shrink-0 gap-3 px-4 py-3">
        <Button
          variant="soft"
          size="xl"
          className="px-4"
          disabled={spinning}
          onClick={() => toast("Disponível na próxima etapa")}
        >
          <Video /> Gravar
        </Button>
        <Button
          variant="spin"
          size="xl"
          className="h-16 flex-1 text-3xl tracking-wider"
          disabled={spinning}
          onClick={() => void handleSpin()}
        >
          {spinning ? "GIRANDO…" : "GIRAR"}
        </Button>
      </div>

      <canvas
        ref={confettiRef}
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
        aria-hidden
      />
      {flashKey > 0 && (
        <div
          key={flashKey}
          className="pointer-events-none fixed inset-0 z-40 animate-flash bg-gold-bright"
          aria-hidden
        />
      )}
    </div>
  );
}
