import { Store } from "lucide-react";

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
  if (!logo) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-xl bg-secondary text-gold",
          className,
        )}
        aria-hidden
      >
        <Store className="h-1/2 w-1/2" />
      </span>
    );
  }
  return (
    <img
      src={logo}
      alt={`Logo de ${name}`}
      data-rec={rec ? "logo" : undefined}
      className={cn("shrink-0 rounded-xl bg-cream object-contain p-1", className)}
    />
  );
}
