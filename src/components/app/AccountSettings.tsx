import { LogOut } from "lucide-react";
import { useAccount } from "@/lib/account";
import { ConfirmButton } from "./ConfirmButton";

export function AccountSettings() {
  const { email, signOut } = useAccount();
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
    </>
  );
}
