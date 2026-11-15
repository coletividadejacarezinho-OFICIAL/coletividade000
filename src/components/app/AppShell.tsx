import { Link } from "@tanstack/react-router";
import { Disc3, Gift, Settings, Users } from "lucide-react";
import type { ReactNode } from "react";

import logo from "@/assets/logo-coletividade.webp";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";

const TABS = [
  { to: "/", label: "Roleta", icon: Disc3 },
  { to: "/nomes", label: "Nomes", icon: Users },
  { to: "/sorteios", label: "Sorteios", icon: Gift },
  { to: "/ajustes", label: "Ajustes", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { ready, current, spinning, recording } = useStore();
  const locked = spinning || recording;

  if (!ready) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-gradient-stage">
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
    <div className="mx-auto flex h-dvh max-w-xl flex-col bg-background">
      <header className="pt-safe shrink-0 border-b border-primary/20 bg-gradient-bar">
        <div className="flex h-14 items-center gap-2.5 px-3">
          <img src={logo} alt="" width={36} height={36} className="h-9 w-9 shrink-0" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-display text-[15px] text-gold">Coletividade Jacarezinho</p>
            <p className="truncate text-xs font-semibold text-muted-foreground">{current.title}</p>
          </div>
          <span className="shrink-0 rounded-full border border-primary/40 bg-secondary px-3 py-1 text-sm font-extrabold text-gold-bright">
            {count} {count === 1 ? "nome" : "nomes"}
          </span>
        </div>
      </header>

      <main className="min-h-0 flex-1">{children}</main>

      <nav
        className={cn(
          "pb-safe shrink-0 border-t border-primary/25 bg-gradient-bar transition-opacity",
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
                className="group flex flex-col items-center gap-0.5 py-2 text-muted-foreground"
                activeProps={{ className: "text-gold" }}
                activeOptions={{ exact: true }}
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
