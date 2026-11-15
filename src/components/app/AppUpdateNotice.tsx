import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { appUpdate, useAppUpdate } from "@/lib/app-update";

export function AppUpdateNotice() {
  const { available, busy } = useAppUpdate();
  if (!available || busy) return null;
  return (
    <div
      role="status"
      className="flex shrink-0 flex-wrap items-center justify-between gap-2 bg-primary px-3 py-2 text-primary-foreground"
    >
      <span className="text-sm font-extrabold">Nova versão disponível</span>
      <Button variant="soft" size="sm" onClick={() => void appUpdate.apply()}>
        <RefreshCw className="h-4 w-4" /> Atualizar agora
      </Button>
    </div>
  );
}
