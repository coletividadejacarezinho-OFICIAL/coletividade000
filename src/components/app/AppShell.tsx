import { Link } from "@tanstack/react-router";
import { Disc3, Gift, Settings, Users } from "lucide-react";
import { useLayoutEffect, type ReactNode } from "react";

import logo from "@/assets/logo.png";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useAccount } from "@/lib/account";
import { appUpdate } from "@/lib/app-update";
import { AppUpdateNotice } from "./AppUpdateNotice";

const TABS = [
  { to: "/", label: "Roleta", icon: Disc3 },
  { to: "/nomes", label: "Nomes", icon: Users },
  { to: "/sorteios", label: "Sorteios", icon: Gift },
  { to: "/ajustes", label: "Ajustes", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { ready, current, spinning, recording, canEdit, saving } = useStore();
  const { online } = useAccount();
  const locked = spinning || recording;
  useLayoutEffect(() => {
    appUpdate.setBusy(locked || saving);
  }, [locked, saving]);

  if (!ready) {
    return (
      <div className="pt-safe pb-safe flex h-dvh flex-col items-center justify-center gap-4 bg-gradient-stage">
        <img
          src={logo}
          alt="Coletividade Jacarezinho PR"
          width={160}
          height={160}
          className="h-40 w-40 animate-pulse"
        />
        <p className="font-display text-2xl text-gold">Roleta Coletividade</p>
      </div>
    );
  }

  const count = current.names.length;

  return (
    <div className="px-safe mx-auto flex h-dvh max-w-xl flex-col bg-background">
      <header className="pt-safe shrink-0 border-b border-border bg-gradient-bar">
        <div className="flex h-14 items-center gap-2.5 px-3">
          <img src={logo} alt="" width={36} height={36} className="h-9 w-9 shrink-0" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-display text-[15px] text-gold">Coletividade Jacarezinho</p>
            <p className="truncate text-xs font-semibold text-muted-foreground">{current.title}</p>
          </div>
          <span className="shrink-0 rounded-full border border-border bg-secondary px-3 py-1 text-sm font-extrabold text-gold-bright">
            {count} {count === 1 ? "nome" : "nomes"}
          </span>
        </div>
      </header>
      <AppUpdateNotice />

      {!online && (
        <p
          role="alert"
          className="shrink-0 bg-destructive px-3 py-2 text-center font-extrabold text-destructive-foreground"
        >
          Sem internet. Conecte para salvar.
        </p>
      )}
      {online && saving && (
        <p role="status" className="shrink-0 text-center text-sm text-gold">
          Salvando…
        </p>
      )}
      {online && !saving && !canEdit && (
        <p role="alert" className="shrink-0 px-3 py-2 text-center font-bold text-destructive">
          Não deu para conectar. Aguarde para salvar.
        </p>
      )}
      <main className="min-h-0 flex-1" inert={!canEdit && !recording}>
        {children}
      </main>

      <nav
        className={cn(
          "pb-safe shrink-0 border-t border-border bg-gradient-bar transition-opacity",
          locked && "pointer-events-none opacity-50",
        )}
        aria-label="Navegação principal"
      >
        <ul className="grid grid-cols-4">
          {TABS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                aria-disabled={locked}
                className="group flex flex-col items-center gap-0.5 py-2 text-muted-foreground data-[status=active]:text-gold"
                activeOptions={{ exact: to === "/" }}
              >
                <span className="flex h-8 w-14 items-center justify-center rounded-full transition-colors group-data-[status=active]:bg-primary/15">
                  <Icon className="h-6 w-6" strokeWidth={2.2} />
                </span>
                <span className="text-xs font-extrabold">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
