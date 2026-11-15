import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, PartyPopper } from "lucide-react";
import { useState } from "react";

import { ListaoShareSheet } from "@/components/app/ListaoShareSheet";
import { MerchantBadge } from "@/components/app/MerchantBadge";
import { WhatsAppIcon } from "@/components/app/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import {
  LISTAO_EMPTY,
  LISTAO_PERIOD,
  LISTAO_SUBTITLE,
  LISTAO_TITLE,
  LISTAO_TOP_TITLE,
  companiesLabel,
  courtesyLabel,
  dayMonth,
  type ListaoEntry,
} from "@/lib/listao";
import { useListao } from "@/lib/useListao";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sorteios_/listao")({
  head: () => ({
    meta: [
      { title: "Listão da Alegria · Roleta Coletividade" },
      {
        name: "description",
        content:
          "Ranking das empresas que doaram cortesias ao grupo Coletividade Jacarezinho PR nos últimos 30 dias.",
      },
      { property: "og:title", content: "Listão da Alegria · Roleta Coletividade" },
      {
        property: "og:description",
        content: "As empresas que fortalecem o grupo Coletividade Jacarezinho PR.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ListaoPage,
});

const MEDAL = ["bg-gradient-gold", "bg-silver", "bg-bronze"] as const;
const BORDER = ["border-gold", "border-silver", "border-bronze"] as const;

function Medal({ rank, className }: { rank: number; className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-full border-[3px] border-night font-display leading-none text-night shadow-card",
        MEDAL[rank - 1],
        className,
      )}
      aria-label={`${rank}º lugar`}
    >
      {rank}
    </span>
  );
}

function PodiumSpot({ entry, rank }: { entry: ListaoEntry; rank: number }) {
  const first = rank === 1;
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col items-center",
        first ? "order-2" : rank === 2 ? "order-1" : "order-3",
      )}
    >
      <div className="relative">
        <MerchantBadge
          logo={entry.merchant.logo}
          name={entry.merchant.name}
          className={first ? "h-24 w-24" : "h-[4.5rem] w-[4.5rem]"}
          letterClassName={first ? "text-5xl" : "text-4xl"}
        />
        <Medal
          rank={rank}
          className={cn(
            "absolute -bottom-1 -right-1",
            first ? "h-9 w-9 text-xl" : "h-8 w-8 text-lg",
          )}
        />
      </div>
      <p
        className={cn(
          "mt-2 line-clamp-2 w-full break-words text-center font-display leading-tight",
          first ? "text-xl text-gold-bright" : "text-lg text-cream",
        )}
      >
        {entry.merchant.name}
      </p>
      <p className="text-sm font-extrabold text-gold-bright">{courtesyLabel(entry.count)}</p>
      <div
        className={cn(
          "mt-2 flex w-full items-start justify-center rounded-t-2xl border-x-[3px] border-t-[3px] bg-card pt-1.5 font-display text-2xl",
          BORDER[rank - 1],
          first ? "h-20 text-gold" : rank === 2 ? "h-14 text-silver" : "h-10 text-bronze",
        )}
      >
        {rank}º
      </div>
    </div>
  );
}

function ListaoPage() {
  const { entries, today } = useListao();
  const [shareOpen, setShareOpen] = useState(false);
  const podium = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="space-y-4 p-4">
          <Link
            to="/sorteios"
            className="-ml-1 inline-flex h-10 items-center gap-1 rounded-xl pr-3 text-base font-extrabold text-muted-foreground"
          >
            <ChevronLeft className="h-6 w-6" /> Sorteios
          </Link>

          <header className="text-center">
            <h1 className="font-display text-4xl leading-tight">
              <span aria-hidden>🎉 </span>
              <span className="text-gradient-gold">{LISTAO_TITLE}</span>
            </h1>
            <p className="mt-1 text-lg font-bold">{LISTAO_SUBTITLE}</p>
            <p className="text-sm font-bold text-muted-foreground">
              {LISTAO_PERIOD}
              {entries.length > 0 && <> · {companiesLabel(entries.length)}</>}
            </p>
          </header>

          {entries.length === 0 ? (
            <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-card">
              <PartyPopper className="mx-auto h-10 w-10 text-gold" />
              <p className="mt-2 text-lg font-bold">{LISTAO_EMPTY}</p>
            </div>
          ) : (
            <>
              <section
                aria-label="Pódio"
                className="grid grid-cols-3 items-end gap-2 rounded-3xl border border-border bg-gradient-stage px-2 pt-4 shadow-card"
              >
                <p className="order-first col-span-3 mx-auto -mb-1 max-w-full truncate rounded-full bg-gradient-gold px-4 py-1 text-sm font-extrabold text-primary-foreground shadow-gold">
                  ⭐ {LISTAO_TOP_TITLE}: {podium[0]?.merchant.name}
                </p>
                {podium.map((e, i) => (
                  <PodiumSpot key={e.merchant.id} entry={e} rank={i + 1} />
                ))}
              </section>

              {rest.length > 0 && (
                <ol className="space-y-2">
                  {rest.map((e, i) => (
                    <li
                      key={e.merchant.id}
                      className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-card"
                    >
                      <span className="w-9 shrink-0 text-center font-display text-2xl text-gold">
                        {i + 4}º
                      </span>
                      <MerchantBadge
                        logo={e.merchant.logo}
                        name={e.merchant.name}
                        className="h-14 w-14"
                        letterClassName="text-3xl"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-xl text-cream">
                          {e.merchant.name}
                        </p>
                        <p className="text-sm font-extrabold text-gold-bright">
                          {courtesyLabel(e.count)}
                        </p>
                        <p className="text-sm font-semibold text-muted-foreground">
                          Fica no Listão até {dayMonth(e.until)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
        </div>
      </div>

      <div className="shrink-0 px-4 pb-3 pt-2">
        <Button
          variant="gold"
          size="xl"
          className="w-full"
          disabled={entries.length === 0}
          onClick={() => setShareOpen(true)}
        >
          <WhatsAppIcon /> Divulgar no grupo
        </Button>
      </div>

      <ListaoShareSheet
        open={shareOpen}
        onOpenChange={setShareOpen}
        entries={entries}
        today={today}
      />
    </div>
  );
}
