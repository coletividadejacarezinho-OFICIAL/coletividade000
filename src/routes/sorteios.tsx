import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";
import { Pencil, Plus, Trophy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmButton } from "@/components/app/ConfirmButton";
import { DrawForm, type DrawFormValues } from "@/components/app/DrawForm";
import { Button } from "@/components/ui/button";
import { createDraw, type Draw } from "@/lib/roleta";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sorteios")({
  head: () => ({
    meta: [
      { title: "Sorteios · Roleta Coletividade" },
      {
        name: "description",
        content: "Crie sorteios, escolha qual vai para a roleta e veja os ganhadores.",
      },
      { property: "og:title", content: "Sorteios · Roleta Coletividade" },
      {
        property: "og:description",
        content: "Sorteios e ganhadores da Coletividade Jacarezinho PR.",
      },
    ],
  }),
  component: SorteiosPage,
});

function SorteiosPage() {
  const { data, current, addDraw, updateDraw, deleteDraw, selectDraw } = useStore();
  const navigate = useNavigate();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Draw | null>(null);

  const submit = (values: DrawFormValues) => {
    if (editing) {
      updateDraw(editing.id, {
        title: values.title,
        prize: values.prize,
        removeWinner: values.removeWinner,
        pendingRemoval: values.removeWinner ? editing.pendingRemoval : undefined,
      });
      toast.success("Sorteio salvo.");
    } else {
      addDraw(
        createDraw({
          title: values.title,
          prize: values.prize,
          removeWinner: values.removeWinner,
          names: values.copyParticipants ? [...current.names] : [],
        }),
      );
      toast.success("Sorteio criado e colocado na roleta.");
    }
    setFormOpen(false);
  };

  return (
    <div className="h-full overflow-y-auto overscroll-contain">
      <div className="space-y-4 p-4">
        <Button
          variant="gold"
          size="xl"
          className="w-full"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus /> Novo sorteio
        </Button>

        {data.draws.map((draw) => {
          const active = draw.id === current.id;
          return (
            <article
              key={draw.id}
              className={cn(
                "rounded-3xl border bg-card p-4 shadow-card",
                active ? "border-primary shadow-glow" : "border-primary/15",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-display text-2xl text-gold">{draw.title}</h2>
                  <p className="text-base font-bold">
                    Prêmio: <span className="text-gold-bright">{draw.prize || "—"}</span>
                  </p>
                  <p className="text-sm font-semibold text-muted-foreground">
                    {draw.names.length} {draw.names.length === 1 ? "participante" : "participantes"}
                  </p>
                </div>
                {active && (
                  <span className="shrink-0 rounded-full bg-gradient-gold px-3 py-1 text-xs font-extrabold text-primary-foreground">
                    NA ROLETA
                  </span>
                )}
              </div>

              <div className="mt-3 rounded-2xl bg-secondary/70 p-3">
                <p className="mb-1.5 flex items-center gap-1.5 text-sm font-extrabold text-gold">
                  <Trophy className="h-4 w-4" /> Ganhadores
                </p>
                {draw.winners.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Ainda ninguém ganhou.</p>
                ) : (
                  <ul className="space-y-1">
                    {draw.winners.map((w) => (
                      <li key={w.id} className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 truncate text-base font-bold">{w.name}</span>
                        <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                          {format(w.at, "dd/MM/yyyy 'às' HH:mm")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <Button
                  variant={active ? "soft" : "gold"}
                  size="touch"
                  className="px-2 text-sm"
                  disabled={active}
                  onClick={() => {
                    selectDraw(draw.id);
                    void navigate({ to: "/" });
                  }}
                >
                  {active ? "Na roleta" : "Usar na roleta"}
                </Button>
                <Button
                  variant="soft"
                  size="touch"
                  className="px-2 text-sm"
                  onClick={() => {
                    setEditing(draw);
                    setFormOpen(true);
                  }}
                >
                  <Pencil /> Editar
                </Button>
                <ConfirmButton
                  size="touch"
                  className="whitespace-normal px-2 text-sm leading-tight"
                  confirmLabel="Toque de novo"
                  onConfirm={() => {
                    deleteDraw(draw.id);
                    toast("Sorteio apagado.");
                  }}
                >
                  Apagar
                </ConfirmButton>
              </div>
            </article>
          );
        })}
      </div>

      <DrawForm open={formOpen} onOpenChange={setFormOpen} editing={editing} onSubmit={submit} />
    </div>
  );
}
