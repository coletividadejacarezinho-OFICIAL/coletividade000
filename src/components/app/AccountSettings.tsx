import { useEffect, useState } from "react";
import { LogOut, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAccount } from "@/lib/account";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmButton } from "./ConfirmButton";

export function AccountSettings() {
  const { email, owner, signOut, online } = useAccount();
  const [emails, setEmails] = useState<string[]>([]);
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const { data, error } = await supabase.from("roleta_access").select("email").order("email");
    if (error) {
      toast.error("Não deu para carregar os Gmails autorizados.");
      return;
    }
    setEmails(data.map((row) => row.email));
  };
  useEffect(() => {
    if (owner && online) void load();
  }, [owner, online]);
  const change = async (value: string, remove: boolean) => {
    if (busy || !online) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("roleta_authorize", {
        target_email: value.trim().toLowerCase(),
        remove_access: remove,
      });
      if (error) throw error;
      setTarget("");
      await load();
      toast.success(remove ? "Gmail removido." : "Gmail autorizado.");
    } catch {
      toast.error("Não deu para alterar o acesso. Confira o Gmail e tente novamente.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <section className="space-y-3">
        <h2 className="font-display text-xl text-gold">Sua conta</h2>
        <p className="break-all text-lg font-bold">{email}</p>
        <ConfirmButton
          size="touch"
          className="w-full"
          confirmLabel="Toque de novo para sair"
          onConfirm={() => void signOut()}
        >
          <LogOut /> Sair da conta
        </ConfirmButton>
      </section>
      {owner && (
        <section className="space-y-3">
          <h2 className="font-display text-xl text-gold">Quem pode usar a roleta</h2>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void change(target, false);
            }}
          >
            <Input
              aria-label="Gmail para autorizar"
              type="email"
              required
              placeholder="nome@gmail.com"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              className="h-12 min-w-0"
            />
            <Button variant="gold" size="touch" disabled={busy || !online}>
              <Plus /> Autorizar
            </Button>
          </form>
          {emails.map((mail) => (
            <div key={mail} className="flex items-center gap-3 border-b border-border py-2">
              <span className="min-w-0 flex-1 break-all font-bold">{mail}</span>
              <ConfirmButton
                aria-label={`Remover ${mail}`}
                confirmLabel="Confirmar"
                disabled={busy || !online}
                onConfirm={() => void change(mail, true)}
              >
                <Trash2 />
              </ConfirmButton>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
