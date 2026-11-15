import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { appUpdate, formatAppVersion, useAppUpdate } from "@/lib/app-update";

declare const __APP_BUILD_TIME__: string;

export function AppVersionSettings() {
  const { status, busy } = useAppUpdate();
  const messages = {
    idle: "",
    checking: "Procurando atualização…",
    available: "Nova versão disponível",
    current: "Você já está na versão mais nova",
    offline: "Sem internet. Conecte para procurar atualização.",
    error: "Não deu para conferir. Tente novamente.",
    unsupported: "Confira as atualizações no app publicado.",
  };
  return (
    <section className="space-y-3 border-t border-border py-4">
      <p className="text-lg font-bold">
        Versão do app: <span className="text-gold">{formatAppVersion(__APP_BUILD_TIME__)}</span>
      </p>
      <Button
        variant="soft"
        size="touch"
        className="w-full text-lg"
        disabled={busy || status === "checking"}
        onClick={() => void appUpdate.check(navigator.onLine)}
      >
        <RefreshCw /> Procurar atualização
      </Button>
      {messages[status] && (
        <p role="status" className="text-base font-bold text-muted-foreground">
          {messages[status]}
        </p>
      )}
    </section>
  );
}
