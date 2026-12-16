import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { CheckCircle2, Download, Expand, Shrink, Smartphone, Upload, Volume2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { ParticipantAgenda } from "@/components/app/ParticipantAgenda";
import { useAccount } from "@/lib/account";
import { ConfirmButton } from "@/components/app/ConfirmButton";
import { AccountSettings } from "@/components/app/AccountSettings";
import { AppVersionSettings } from "@/components/app/AppVersionSettings";
import { VideoLibrary } from "@/components/app/VideoLibrary";
import { RestoreBackupSheet } from "@/components/app/RestoreBackupSheet";
import { INVALID_BACKUP_MESSAGE, parseBackup, type BackupPreview } from "@/lib/backup";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useFullscreen, useInstallState } from "@/lib/install";
import { type SpinDuration } from "@/lib/roleta";
import { playApplause, playFanfare, playTick, setVolume, unlockAudio } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ajustes")({
  head: () => ({
    meta: [
      { title: "Ajustes · Roleta Coletividade" },
      {
        name: "description",
        content: "Som, tempo do giro, nomes repetidos e cópia de segurança da roleta.",
      },
      { property: "og:title", content: "Ajustes · Roleta Coletividade" },
      { property: "og:description", content: "Ajustes da Roleta Coletividade." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AjustesPage,
});

const DURATIONS: { value: SpinDuration; label: string }[] = [
  { value: 5, label: "Curto · 5 s" },
  { value: 7, label: "Normal · 7 s" },
  { value: 11, label: "Longo · 11 s" },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="px-1 font-display text-xl text-gold">{title}</h2>
      <div className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-card">
        {children}
      </div>
    </section>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "flex min-h-16 items-center justify-between gap-4 px-4 py-3",
        disabled && "opacity-50",
      )}
    >
      <span className="text-lg font-bold">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </label>
  );
}

function AjustesPage() {
  const { data, updateSettings, replaceAll, eraseAll, canEdit } = useStore();
  const { userId } = useAccount();
  const s = data.settings;
  const [volumeDraft, setVolumeDraft] = useState<number | null>(null);
  const [volumeSaving, setVolumeSaving] = useState(false);
  const volumeLock = useRef(false);
  const confirmedVolume = useRef(s.volume);
  confirmedVolume.current = s.volume;
  useEffect(() => () => setVolume(confirmedVolume.current), []);
  const [backupSaving, setBackupSaving] = useState(false);
  const backupLock = useRef(false);
  useEffect(() => {
    if (volumeDraft === null) setVolume(s.volume);
  }, [s.volume, volumeDraft]);
  const commitVolume = async (value: number) => {
    if (volumeLock.current) return;
    volumeLock.current = true;
    setVolumeSaving(true);
    try {
      const saved = await updateSettings({ volume: value });
      if (saved) confirmedVolume.current = value;
      setVolume(saved ? value : s.volume);
    } finally {
      setVolumeDraft(null);
      setVolumeSaving(false);
      volumeLock.current = false;
    }
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const [backupPreview, setBackupPreview] = useState<BackupPreview | null>(null);
  const install = useInstallState();
  const fullscreen = useFullscreen();

  const testSound = () => {
    if (!s.sound) {
      toast("O som está desligado.");
      return;
    }
    unlockAudio(s.volume);
    for (let i = 0; i < 8; i++) window.setTimeout(playTick, i * 110);
    window.setTimeout(() => {
      playFanfare();
      if (s.applause) playApplause();
    }, 950);
  };

  const saveBackup = async () => {
    if (backupLock.current) return;
    backupLock.current = true;
    setBackupSaving(true);
    try {
      const blob = new Blob([JSON.stringify({ ...data, backupCreatedAt: Date.now() }, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `roleta-coletividade-${format(new Date(), "yyyy-MM-dd-HHmm")}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast("Procure a cópia na pasta Downloads");
    } catch {
      toast.error("Não deu para salvar. Tente de novo.");
    } finally {
      backupLock.current = false;
      setBackupSaving(false);
    }
  };

  const restoreBackup = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text());
      setBackupPreview(parseBackup(parsed, file.lastModified));
    } catch {
      toast.error(INVALID_BACKUP_MESSAGE);
    }
  };

  return (
    <div className="h-full overflow-y-auto overscroll-contain">
      <div className="space-y-6 p-4 pb-8">
        <AccountSettings />
        <AppVersionSettings />
        <ParticipantAgenda key={userId} scope={userId} manualManagement />
        <VideoLibrary />
        <Section title="Instalar no celular">
          <div className="space-y-3 p-4">
            {install.installed ? (
              <p className="flex items-center gap-2 text-lg font-extrabold text-success">
                <CheckCircle2 className="h-6 w-6 shrink-0" /> App já instalado neste celular
              </p>
            ) : install.canPrompt ? (
              <Button
                variant="gold"
                size="xl"
                className="w-full"
                onClick={() =>
                  void install.promptInstall().then((ok) => ok && toast.success("App instalado!"))
                }
              >
                <Smartphone /> Instalar o app
              </Button>
            ) : (
              <p className="text-base font-bold leading-snug">
                No Chrome, toque nos 3 pontinhos ⋮ e depois em Instalar app ou Adicionar à tela
                inicial.
              </p>
            )}
            <Button
              variant="soft"
              size="touch"
              className="w-full text-lg"
              onClick={() =>
                void fullscreen.toggle().then((ok) => {
                  if (!ok) toast("Este celular não deixa usar tela cheia por aqui.");
                })
              }
            >
              {fullscreen.active ? <Shrink /> : <Expand />}
              {fullscreen.active ? "Sair da tela cheia" : "Tela cheia"}
            </Button>
          </div>
        </Section>

        <Section title="Som">
          <ToggleRow
            label="Som ligado"
            checked={s.sound}
            onChange={(v) => updateSettings({ sound: v })}
          />
          <div className={cn("space-y-3 px-4 py-4", !s.sound && "opacity-50")}>
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold">Volume</span>
              <span className="font-display text-lg text-gold">
                {Math.round((volumeDraft ?? s.volume) * 100)}%
              </span>
            </div>
            <Slider
              value={[Math.round((volumeDraft ?? s.volume) * 100)]}
              min={0}
              max={100}
              step={5}
              disabled={!s.sound || !canEdit || volumeSaving}
              onValueCommit={([v = 0]) => void commitVolume(v / 100)}
              onValueChange={([v = 0]) => {
                setVolumeDraft(v / 100);
                setVolume(v / 100);
              }}
              aria-label="Volume"
            />
          </div>
          <ToggleRow
            label="Aplausos"
            checked={s.applause}
            disabled={!s.sound}
            onChange={(v) => updateSettings({ applause: v })}
          />
          <div className="p-4">
            <Button variant="soft" size="touch" className="w-full text-lg" onClick={testSound}>
              <Volume2 /> Testar o som
            </Button>
          </div>
        </Section>

        <Section title="Roleta">
          <div className="space-y-3 px-4 py-4">
            <span className="text-lg font-bold">Tempo do giro</span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tempo do giro">
              {DURATIONS.map((d) => (
                <Button
                  key={d.value}
                  role="radio"
                  aria-checked={s.spinDuration === d.value}
                  variant={s.spinDuration === d.value ? "gold" : "soft"}
                  size="touch"
                  className="whitespace-normal px-2 text-sm font-extrabold leading-tight"
                  onClick={() => updateSettings({ spinDuration: d.value })}
                >
                  {d.label}
                </Button>
              ))}
            </div>
          </div>
          <ToggleRow
            label="Contagem regressiva antes do giro"
            checked={s.countdown}
            onChange={(v) => updateSettings({ countdown: v })}
          />
          <ToggleRow
            label="Girar devagar enquanto espera"
            checked={s.idleSpin}
            onChange={(v) => updateSettings({ idleSpin: v })}
          />
          <ToggleRow
            label="Aceitar nomes repetidos"
            checked={s.allowDuplicates}
            onChange={(v) => updateSettings({ allowDuplicates: v })}
          />
        </Section>

        <Section title="Cópia de segurança">
          <div className="grid grid-cols-2 gap-2 p-4">
            <Button
              variant="soft"
              size="touch"
              disabled={backupSaving}
              onClick={() => void saveBackup()}
            >
              <Download /> {backupSaving ? "Salvando..." : "Salvar cópia"}
            </Button>
            <Button variant="soft" size="touch" onClick={() => fileRef.current?.click()}>
              <Upload /> Restaurar cópia
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void restoreBackup(f);
                e.target.value = "";
              }}
            />
          </div>
        </Section>

        <Section title="Zona de perigo">
          <div className="p-4">
            <ConfirmButton
              size="touch"
              className="w-full text-lg"
              disabled={!canEdit}
              confirmLabel="Toque de novo para apagar"
              confirmation="Isso apaga todos os sorteios, nomes e ganhadores. Os comércios e os ajustes continuam. O histórico dos vales mantém os dados de retirada."
              onConfirm={async () => {
                if (!(await eraseAll())) return;
                toast(
                  "Todos os sorteios, nomes e ganhadores foram apagados. Os comércios e os ajustes continuam. O histórico dos vales mantém os dados de retirada.",
                );
              }}
            >
              Apagar sorteios e nomes
            </ConfirmButton>
            <p className="mt-2 text-center text-sm text-muted-foreground">
              Isso apaga todos os sorteios, nomes e ganhadores. Os comércios e os ajustes continuam. O histórico dos vales mantém os dados de retirada.
            </p>
          </div>
        </Section>
      </div>
      <RestoreBackupSheet
        preview={backupPreview}
        onCancel={() => setBackupPreview(null)}
        onRestore={(preview) => replaceAll(preview.data)}
      />
    </div>
  );
}
