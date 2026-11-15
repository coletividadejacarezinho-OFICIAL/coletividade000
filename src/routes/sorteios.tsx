import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";
import { AtSign, ChevronRight, MapPin, Pencil, Plus, Store, Trophy } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { ConfirmButton } from "@/components/app/ConfirmButton";
import { VideoLibrary } from "@/components/app/VideoLibrary";
import { DrawForm, type DrawFormValues } from "@/components/app/DrawForm";
import { ListaoShareSheet } from "@/components/app/ListaoShareSheet";
import type { MerchantValues } from "@/components/app/MerchantFields";
import { MerchantForm } from "@/components/app/MerchantForm";
import { MerchantLogo } from "@/components/app/MerchantLogo";
import { WhatsAppIcon } from "@/components/app/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import { LISTAO_TITLE, LISTAO_TOP_TITLE, companiesLabel } from "@/lib/listao";
import { shortDate } from "@/lib/lista";
import { createDraw, createMerchant, findMerchant, type Draw, type Merchant } from "@/lib/roleta";
import { useStore } from "@/lib/store";
import { useListao } from "@/lib/useListao";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sorteios")({
  head: () => ({
    meta: [
      { title: "Sorteios · Roleta Coletividade" },
      {
        name: "description",
        content:
          "Crie sorteios, cadastre os comércios parceiros, escolha qual vai para a roleta e veja os ganhadores.",
      },
      { property: "og:title", content: "Sorteios · Roleta Coletividade" },
      {
        property: "og:description",
        content: "Sorteios, comércios parceiros e ganhadores da Coletividade Jacarezinho PR.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SorteiosPage,
});

type Tab = "sorteios" | "comercios";

function SorteiosPage() {
  const { data, current, addDraw, updateDraw, deleteDraw, selectDraw, canEdit } = useStore();
  const [selecting, setSelecting] = useState<string | null>(null);
  const selectLock = useRef(false);
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("sorteios");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Draw | null>(null);

  const submit = async (values: DrawFormValues) => {
    if (editing) {
      const saved = await updateDraw(editing.id, {
        title: values.title,
        prize: values.prize,
        merchantId: values.merchantId || undefined,
        date: values.date,
        removeWinner: values.removeWinner,
        pendingRemoval: values.removeWinner ? editing.pendingRemoval : undefined,
      });
      if (!saved) return;
      toast.success("Sorteio salvo.");
    } else {
      const saved = await addDraw(
        createDraw({
          title: values.title,
          prize: values.prize,
          merchantId: values.merchantId || undefined,
          date: values.date,
          removeWinner: values.removeWinner,
          names: values.copyParticipants ? [...current.names] : [],
        }),
      );
      if (!saved) return;
      toast.success("Sorteio criado e colocado na roleta.");
    }
    setFormOpen(false);
  };

  return (
    <div className="h-full overflow-y-auto overscroll-contain">
      <div className="space-y-4 p-4">
        <ListaoCard />

        <div
          role="tablist"
          aria-label="Mostrar"
          className="grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1"
        >
          {(
            [
              ["sorteios", "Sorteios"],
              ["comercios", "Comércios parceiros"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "h-12 rounded-xl px-2 text-base font-extrabold leading-tight transition-colors",
                tab === key
                  ? "bg-gradient-gold text-primary-foreground shadow-gold"
                  : "text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "comercios" ? (
          <MerchantsArea />
        ) : (
          <>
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
              const merchant = findMerchant(data, draw.merchantId);
              return (
                <article
                  key={draw.id}
                  className={cn(
                    "rounded-3xl border bg-card p-4 shadow-card",
                    active ? "border-primary shadow-glow" : "border-border",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-2xl text-gold">{draw.title}</h2>
                      <p className="text-sm font-semibold text-muted-foreground">
                        {shortDate(draw.date)} · {draw.names.length}{" "}
                        {draw.names.length === 1 ? "participante" : "participantes"}
                      </p>
                    </div>
                    {active && (
                      <span className="shrink-0 rounded-full bg-gradient-gold px-3 py-1 text-xs font-extrabold text-primary-foreground">
                        NA ROLETA
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    {merchant && (
                      <MerchantLogo
                        logo={merchant.logo}
                        name={merchant.name}
                        className="h-14 w-14"
                      />
                    )}
                    <div className="min-w-0">
                      {merchant && (
                        <p className="truncate text-base font-bold">
                          Oferecimento: <span className="text-gold-bright">{merchant.name}</span>
                        </p>
                      )}
                      <p className="text-base font-bold">
                        Cortesia: <span className="text-gold-bright">{draw.prize || "—"}</span>
                      </p>
                    </div>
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
                      disabled={active || !canEdit || selecting !== null}
                      onClick={async () => {
                        if (selectLock.current) return;
                        selectLock.current = true;
                        setSelecting(draw.id);
                        try {
                          if (await selectDraw(draw.id)) await navigate({ to: "/" });
                        } finally {
                          selectLock.current = false;
                          setSelecting(null);
                        }
                      }}
                    >
                      {selecting === draw.id
                        ? "Salvando..."
                        : active
                          ? "Na roleta"
                          : "Usar na roleta"}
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
                      onConfirm={async () => {
                        if (await deleteDraw(draw.id)) toast("Sorteio apagado.");
                      }}
                    >
                      Apagar
                    </ConfirmButton>
                  </div>
                  <VideoLibrary drawId={draw.id} />
                </article>
              );
            })}
          </>
        )}
      </div>

      <DrawForm open={formOpen} onOpenChange={setFormOpen} editing={editing} onSubmit={submit} />
    </div>
  );
}

function ListaoCard() {
  const { entries, today } = useListao();
  const [shareOpen, setShareOpen] = useState(false);
  const n = entries.length;
  const top = entries[0];
  return (
    <section className="rounded-3xl border-2 border-gold bg-gradient-stage p-4 shadow-gold">
      <Link
        to="/sorteios/listao"
        className="flex items-center gap-3"
        aria-label={`Abrir o ${LISTAO_TITLE}`}
      >
        <span className="shrink-0 text-4xl leading-none" aria-hidden>
          🎉
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[1.65rem] leading-tight text-gradient-gold">
            {LISTAO_TITLE}
          </h2>
          <p className="text-base font-extrabold text-cream">
            {n > 0 ? `${companiesLabel(n)} no Listão agora` : "Nenhuma empresa ainda"}
          </p>
          {top && (
            <p className="truncate text-sm font-bold text-muted-foreground">
              {LISTAO_TOP_TITLE}: <span className="text-gold-bright">{top.merchant.name}</span>
            </p>
          )}
        </div>
        <ChevronRight className="h-8 w-8 shrink-0 text-gold" />
      </Link>
      {n > 0 && (
        <>
          <Button
            variant="gold"
            size="touch"
            className="mt-3 w-full text-lg"
            onClick={() => setShareOpen(true)}
          >
            <WhatsAppIcon /> Divulgar no grupo
          </Button>
          <ListaoShareSheet
            open={shareOpen}
            onOpenChange={setShareOpen}
            entries={entries}
            today={today}
          />
        </>
      )}
    </section>
  );
}

function MerchantsArea() {
  const { data, addMerchant, updateMerchant, deleteMerchant } = useStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Merchant | null>(null);

  const submit = async (values: MerchantValues) => {
    if (editing) {
      if (!(await updateMerchant(editing.id, values))) return;
      toast.success("Comércio salvo.");
    } else {
      if (!(await addMerchant(createMerchant(values)))) return;
      toast.success("Comércio cadastrado.");
    }
    setOpen(false);
  };

  return (
    <>
      <Button
        variant="gold"
        size="xl"
        className="w-full"
        onClick={() => {
          setEditing(null);
          setOpen(true);
        }}
      >
        <Plus /> Novo comércio
      </Button>

      {data.merchants.length === 0 && (
        <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-card">
          <Store className="mx-auto h-10 w-10 text-gold" />
          <p className="mt-2 text-lg font-bold">Nenhum comércio ainda.</p>
          <p className="text-base text-muted-foreground">
            Cadastre os comércios que oferecem a cortesia. Eles ficam salvos para os próximos dias.
          </p>
        </div>
      )}

      {data.merchants.map((m) => {
        const uses = data.draws.filter((d) => d.merchantId === m.id).length;
        return (
          <article key={m.id} className="rounded-3xl border border-border bg-card p-4 shadow-card">
            <div className="flex items-center gap-3">
              <MerchantLogo logo={m.logo} name={m.name} className="h-16 w-16" />
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-display text-2xl text-gold">{m.name}</h2>
                {m.address && (
                  <p className="flex items-center gap-1 truncate text-sm font-semibold text-muted-foreground">
                    <MapPin className="h-4 w-4 shrink-0" /> {m.address}
                  </p>
                )}
                {m.contact && (
                  <p className="flex items-center gap-1 truncate text-sm font-semibold text-muted-foreground">
                    <AtSign className="h-4 w-4 shrink-0" /> {m.contact}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button
                variant="soft"
                size="touch"
                className="px-2 text-sm"
                onClick={() => {
                  setEditing(m);
                  setOpen(true);
                }}
              >
                <Pencil /> Editar
              </Button>
              <ConfirmButton
                size="touch"
                className="whitespace-normal px-2 text-sm leading-tight"
                confirmLabel="Toque de novo"
                onConfirm={async () => {
                  if (await deleteMerchant(m.id)) toast("Comércio apagado.");
                }}
              >
                Apagar
              </ConfirmButton>
            </div>
            {uses > 0 && (
              <p className="mt-2 text-center text-xs font-semibold text-muted-foreground">
                Usado em {uses} {uses === 1 ? "sorteio" : "sorteios"}
              </p>
            )}
          </article>
        );
      })}

      <MerchantForm open={open} onOpenChange={setOpen} editing={editing} onSubmit={submit} />
    </>
  );
}
