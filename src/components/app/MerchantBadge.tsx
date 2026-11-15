import { cn } from "@/lib/utils";
import { useState } from "react";

interface Props {
  logo?: string | undefined;
  name: string;
  className?: string;
  /** Size of the letter when there is no logo. */
  letterClassName?: string;
}

/** Round shop badge: the logo in a gold ring, or the first letter on a gold circle. */
export function MerchantBadge({ logo, name, className, letterClassName }: Props) {
  const [failedLogo, setFailedLogo] = useState<string | undefined>();
  if (logo && !logo.startsWith("storage:") && logo !== failedLogo) {
    return (
      <span className={cn("block shrink-0 rounded-full bg-gold p-[6%]", className)}>
        <img
          src={logo}
          onError={() => setFailedLogo(logo)}
          alt={`Logo de ${name}`}
          className="h-full w-full rounded-full bg-cream object-contain p-[10%]"
        />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border-2 border-gold-bright bg-gradient-gold font-display leading-none text-primary-foreground",
        className,
      )}
      aria-hidden
    >
      <span className={cn("text-2xl", letterClassName)}>
        {name.trim().charAt(0).toLocaleUpperCase("pt-BR")}
      </span>
    </span>
  );
}
