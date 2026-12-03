"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Overlay animasi saat proses simpan/update data.
 * Ditempatkan di dalam DialogContent (yang sudah `fixed`) agar menutupi dialog.
 */
export function SavingOverlay({
  show,
  title = "Menyimpan perubahan...",
  description = "Mohon tunggu, data sedang diperbarui",
  className,
}: {
  show: boolean;
  title?: string;
  description?: string;
  className?: string;
}) {
  if (!show) return null;
  return (
    <div
      className={cn(
        "absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-xl bg-background/75 backdrop-blur-[2px]",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="relative flex size-14 items-center justify-center">
        <span className="absolute inline-flex size-14 animate-ping rounded-full bg-primary/20" />
        <span className="relative flex size-11 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
          <Loader2 className="size-5 animate-spin text-primary" />
        </span>
      </div>
      <div className="space-y-0.5 px-6 text-center">
        <p className="text-[13px] font-semibold">{title}</p>
        <p className="text-[11.5px] text-muted-foreground">{description}</p>
      </div>
      <div className="h-1 w-40 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-1/3 animate-[loading-slide_1.1s_ease-in-out_infinite] rounded-full bg-primary" />
      </div>
    </div>
  );
}
