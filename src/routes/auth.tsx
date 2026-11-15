import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar · Roleta Coletividade" },
      {
        name: "description",
        content: "Entre com Google para acessar seus próprios sorteios na Roleta Coletividade.",
      },
      { property: "og:title", content: "Entrar · Roleta Coletividade" },
      { property: "og:description", content: "Acesso à Roleta Coletividade com sua conta Google." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthReturn,
});
function AuthReturn() {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: "/", replace: true });
  }, [navigate]);
  return null;
}
