import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { statusOf, displayDay, normalizeCode, type Voucher } from "@/lib/voucher";
import { voucherTime } from "@/lib/voucherTime.functions";
import { voucherImage } from "./voucherImage";

let cached: { key: string; promise: Promise<File> } | undefined;
function prepare(v: Voucher, now: number) {
  const key = JSON.stringify([v, statusOf(v, now)]);
  if (cached?.key === key) return cached.promise;
  const promise = voucherImage(v, now).catch((e) => {
    if (cached?.key === key) cached = undefined;
    throw e;
  });
  cached = { key, promise };
  return promise;
}
function Picture({ v, open, now }: { v: Voucher; open: boolean; now: number }) {
  const state = statusOf(v, now);
  const [image, setImage] = useState<{ file: File; url: string; state: string }>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true,
      url = "";
    setFailed(false);
    prepare(v, now)
      .then((file) => {
        if (!active) return;
        url = URL.createObjectURL(file);
        setImage({ file, url, state });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [v.code, state]);
  if (!open) return null;
  if (failed) return <p>Falha ao gerar imagem. Feche e abra o painel para tentar novamente.</p>;
  if (!image || image.state !== state) return <p>Preparando imagem…</p>;
  const { url, file } = image;
  async function share() {
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
    }
    toast.info("Salve a imagem e anexe no WhatsApp como foto.");
  }
  return (
    <>
      <img
        className="w-full max-w-[300px] mx-auto rounded-xl"
        src={url}
        alt={"Vale de " + v.name + " • " + state}
      />
      <Button onClick={share}>Compartilhar • escolha WhatsApp</Button>
      <a className="text-center underline" href={url} download={file.name}>
        Salvar imagem PNG
      </a>
    </>
  );
}

export function VoucherPanel() {
  const { data, current, canEdit, redeem, setVoucherDays, recording, spinning } = useStore();
  const list = data.vouchers ?? [];
  const latest = list.find((v) => v.winnerId === current.winners[0]?.id);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [now, setNow] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const v = query ? list.find((item) => normalizeCode(item.code) === normalizeCode(query)) : latest;
  useEffect(() => {
    if (!open) return;
    let active = true;
    const tick = async () => {
      try {
        const time = await voucherTime();
        if (active) setNow(time);
      } catch {
        if (active) setNow(null);
      }
    };
    tick();
    const timer = setInterval(tick, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [open]);
  function select(s: string) {
    setQuery(s);
    setNotice("");
  }
  async function finish(item: Voucher, action: "Utilizado" | "Cancelado") {
    if (
      !window.confirm(
        (action === "Utilizado" ? "Confirmar retirada" : "Cancelar vale") +
          " de " +
          item.name +
          " • " +
          item.prize +
          " • " +
          item.code +
          "?",
      )
    )
      return;
    setBusy(true);
    setNotice("Aguarde a confirmação antes de entregar.");
    try {
      const at = await voucherTime();
      setNow(at);
      if (statusOf(item, at) !== "Válido" || !(await redeem(item.code, { at, action })))
        throw Error();
      setNotice(
        action === "Utilizado"
          ? "Retirada confirmada para " + item.code + ". Entregue apenas uma vez."
          : "Vale cancelado.",
      );
    } catch {
      setNotice("Sem confirmação. Não entregue. Atualize o painel e confira o histórico.");
    } finally {
      setBusy(false);
    }
  }
  const state = v && now !== null ? statusOf(v, now) : "Aguardando horário do servidor";
  useEffect(() => {
    if (!latest || spinning) return;
    voucherTime()
      .then((time) => prepare(latest, time))
      .catch(() => {});
  }, [latest?.code, spinning]);
  return (
    <>
      {!recording && !spinning && (
        <button
          className="ml-2 underline text-gold"
          onClick={() => {
            setNow(null);
            select("");
            setOpen(true);
          }}
        >
          {latest ? "Ver vale" : "Vales e prazos"}
        </button>
      )}
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (!busy) setOpen(o);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle>Vales da Coletividade</DialogTitle>
          <label>
            Consultar código do vale
            <input
              className="block w-full rounded-lg bg-muted p-3"
              placeholder="Digite ou cole o código do QR"
              disabled={busy}
              value={query}
              onChange={(e) => select(e.target.value)}
            />
          </label>
          {notice && <strong role="status">{notice}</strong>}
          {v ? (
            <>
              <p className="break-words">
                {v.name} • {v.prize} • {v.shop}
                <br />
                {v.code} • <strong>{state}</strong> até {displayDay(v.until)}
                {v.closed && (
                  <span className="block">
                    {v.closed.action} em{" "}
                    {new Date(v.closed.at).toLocaleString("pt-BR", {
                      timeZone: "America/Sao_Paulo",
                    })}{" "}
                    (Brasília)
                  </span>
                )}
              </p>
              {now !== null && <Picture key={v.code} v={v} open={open} now={now} />}
              {state === "Válido" && (
                <>
                  <p className="text-sm">
                    Confira o nome e o código. Só entregue após a confirmação online da retirada.
                  </p>
                  <Button disabled={!canEdit || busy} onClick={() => finish(v, "Utilizado")}>
                    Confirmar retirada
                  </Button>
                  <Button
                    variant="outline"
                    disabled={!canEdit || busy}
                    onClick={() => finish(v, "Cancelado")}
                  >
                    Cancelar vale
                  </Button>
                </>
              )}
            </>
          ) : (
            <p>
              {query
                ? "Código não localizado nesta conta."
                : "Preencha a cortesia antes de girar para emitir um vale."}
            </p>
          )}

          <label>
            Prazo para os próximos giros
            <select
              className="ml-2 bg-muted p-2"
              disabled={!canEdit || busy}
              value={data.voucherDays ?? 7}
              onChange={(e) => void setVoucherDays(Number(e.target.value))}
            >
              {[1, 3, 7, 15, 30, 60, 90].map((n) => (
                <option key={n} value={n}>
                  {n} dia{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </label>
          <p className="text-sm">
            Até o fim do dia, horário de Brasília. O histórico permanece ao apagar sorteios ou
            restaurar cópias.
          </p>
          <strong>Histórico ({list.length})</strong>
          {list.map((item) => (
            <button
              key={item.code}
              disabled={busy}
              className="text-left border-t pt-2 break-words"
              onClick={(e) => {
                select(item.code);
                e.currentTarget.closest("[role=dialog]")?.scrollTo(0, 0);
              }}
            >
              {item.name} • {item.prize} • {now === null ? "Consultando…" : statusOf(item, now)}
              <br />
              {item.code} · até {displayDay(item.until)}
            </button>
          ))}
        </DialogContent>
      </Dialog>
    </>
  );
}
