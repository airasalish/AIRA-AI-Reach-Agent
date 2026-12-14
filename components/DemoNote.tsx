import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Explains, in place, why part of the hosted demo is limited.
 * Used wherever the UI would otherwise show misleading or empty data.
 */
export function DemoNote({
  title = "Demo limitation",
  children,
  className,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="note"
      className={cn(
        "flex gap-3 rounded-lg border border-amber-500/20 bg-amber-500/[0.04] px-4 py-3 text-sm",
        className,
      )}
    >
      <Info size={16} className="mt-0.5 flex-shrink-0 text-amber-400/80" aria-hidden />
      <div className="space-y-1">
        <p className="font-medium text-amber-200/90">{title}</p>
        <div className="leading-relaxed text-slate-400">{children}</div>
      </div>
    </div>
  );
}
