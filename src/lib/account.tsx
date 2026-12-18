import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { LoaderCircle } from "lucide-react";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { clearCloudImages } from "./cloud-data";
import {
  forgetDeviceAccount,
  readLastOfflineAccount,
  readVerifiedAccount,
  rememberVerifiedAccount,
} from "./device-cache";

interface Account {
  email: string;
  userId: string;
  online: boolean;
  verified: boolean;
  signOut: () => Promise<void>;
}
const Context = createContext<Account | null>(null);
export function useAccount() {
  const value = useContext(Context);
  if (!value) throw new Error("Conta indisponível");
  return value;
}

export function AccountGate({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<{
    email: string;
    userId: string;
    allowed: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessTimedOut, setAccessTimedOut] = useState(false);
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const activeAccount = useRef<typeof account>(null);
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    let alive = true;
    let generation = 0;
    let checking = false;
    let watchdog: number | undefined;
    const check = async () => {
      if (checking) return;
      checking = true;
      const run = ++generation;
      setAccessTimedOut(false);
      // Do not let a hung auth/network request trap the entry screen indefinitely.
      // Keep the request single-flight; a late success may still be accepted.
      watchdog = window.setTimeout(() => {
        if (!alive || run !== generation) return;
        setVerified(false);
        setAccessTimedOut(true);
        setLoading(false);
      }, 12000);
      try {
        if (!navigator.onLine) {
          const cached = activeAccount.current ?? readLastOfflineAccount();
          if (cached) {
            activeAccount.current = cached;
            setAccount(cached);
          }
          setVerified(false);
          return;
        }
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!alive || run !== generation) return;
        if (!session) {
          setVerified(false);
          return;
        }
        if (session?.user.id && activeAccount.current?.userId !== session.user.id) {
          const cached = readVerifiedAccount(session.user.id);
          activeAccount.current = cached;
          setAccount(cached);
          setVerified(false);
          clearCloudImages();
        }
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();
        if (!alive || run !== generation) return;
        if (authError) throw authError;
        if (!user) {
          setVerified(false);
          return;
        }
        const { data, error: accessError } = await supabase.rpc("roleta_enter");
        if (accessError) throw accessError;
        if (!alive || run !== generation) return;
        const result = data as { email: string; userId: string; allowed: true };
        activeAccount.current = result;
        setAccount(result);
        rememberVerifiedAccount(result);
        setVerified(true);
      } catch {
        if (alive && run === generation) {
          setVerified(false);
        }
      } finally {
        window.clearTimeout(watchdog);
        if (alive && run === generation) {
          setAccessTimedOut(false);
          setLoading(false);
        }
        checking = false;
      }
    };
    void check();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      if (event === "SIGNED_OUT") {
        generation++;
        window.clearTimeout(watchdog);
        setLoading(false);
        setAccessTimedOut(false);
        if (activeAccount.current) forgetDeviceAccount(activeAccount.current.userId);
        activeAccount.current = null;
        setAccount(null);
        setVerified(false);
        clearCloudImages();
      }
      // Supabase auth callbacks may hold a lock. Run dependent queries after it releases.
      window.setTimeout(() => {
        if (!alive) return;
        if (event !== "SIGNED_OUT") void check();
        void router.invalidate();
        if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
      }, 0);
    });
    const timer = window.setInterval(() => void check(), 5000);
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    return () => {
      alive = false;
      window.clearTimeout(watchdog);
      subscription.unsubscribe();
      window.clearInterval(timer);
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
    };
  }, [queryClient, router]);
  const signOut = async () => {
    const userId = activeAccount.current?.userId;
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error: logoutError } = await supabase.auth.signOut({ scope: "local" });
    if (logoutError) {
      toast.error("Não deu para sair. Tente novamente.");
      return;
    }
    clearCloudImages();
    if (userId) forgetDeviceAccount(userId);
    activeAccount.current = null;
    setAccount(null);
    await navigate({ to: "/auth", replace: true });
  };
  if (!loading && account?.allowed)
    return (
      <Context.Provider key={account.userId} value={{ ...account, online, verified, signOut }}>
        {children}
      </Context.Provider>
    );
  return (
    <div className="pt-safe pb-safe px-safe flex h-dvh flex-col items-center justify-center gap-5 bg-gradient-stage px-6 text-center">
      <img src={logo} alt="Coletividade Jacarezinho PR" className="h-48 w-48 shrink-0" />
      <h1 className="font-display text-3xl text-gold">Roleta Coletividade</h1>
      {loading ? (
        <p role="status">Carregando…</p>
      ) : accessTimedOut ? (
        <>
          <p role="alert" className="max-w-sm text-gold">
            A verificação da conta demorou demais. Confira a conexão e tente novamente.
            Seus dados e sorteios não serão apagados.
          </p>
          <Button size="touch" onClick={() => window.location.reload()}>
            Tentar novamente
          </Button>
        </>
      ) : (
        <>
          {!online && (
            <p role="alert" className="max-w-sm text-destructive">
              Não deu para conferir o acesso. Conecte à internet e tente novamente.
            </p>
          )}
          <Button
            size="touch"
            className="google-sign-in"
            disabled={busy || !online}
            aria-busy={busy}
            onClick={async () => {
              if (busy) return;
              setBusy(true);
              try {
                const result = await lovable.auth.signInWithOAuth("google", {
                  redirect_uri: `${window.location.origin}/auth`,
                });
                if (result.error) toast.error("Não deu para entrar com Google. Tente novamente.");
              } catch {
                toast.error("Não deu para entrar com Google. Tente novamente.");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? (
              <LoaderCircle
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            ) : (
              <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
            )}
            {busy ? "Entrando..." : "Entrar com Google"}
          </Button>
          <p className="max-w-md text-sm text-muted-foreground">
            Seus sorteios ficam salvos na sua conta
          </p>
        </>
      )}
    </div>
  );
}
