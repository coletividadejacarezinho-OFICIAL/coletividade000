import { useState } from "react";

import { cn } from "@/lib/utils";

interface Props {
  logo?: string | undefined;
  name: string;
  className?: string;
  /** Marks the tile for the stage video recorder. */
  rec?: boolean;
}

/** Shop logo on a light tile, whole image visible (logos are often wide). */
export function MerchantLogo({ logo, name, className, rec }: Props) {
  const [failedLogo, setFailedLogo] = useState<string | undefined>();
  if (!logo || logo.startsWith("storage:") || logo === failedLogo) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full border-2 border-gold-bright bg-gold font-display text-2xl text-primary-foreground",
          className,
        )}
        aria-hidden
      >
        {name.trim().charAt(0).toLocaleUpperCase("pt-BR")}
      </span>
    );
  }
  return (
    <img
      src={logo}
      onError={() => setFailedLogo(logo)}
      alt={`Logo de ${name}`}
      data-rec={rec ? "logo" : undefined}
      className={cn("shrink-0 rounded-xl bg-cream object-contain p-1", className)}
    />
  );
}
