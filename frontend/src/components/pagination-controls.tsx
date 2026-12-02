"use client";

import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Navigasi halaman dengan tombol pertama/terakhir.
 * Dipakai bersama oleh semua halaman yang memakai pagination.
 */
export function PaginationControls({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  const lastPage = Math.max(1, totalPages);
  const atFirst = page <= 1;
  const atLast = page >= lastPage;

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="sm"
        className="px-2 sm:px-2.5"
        disabled={atFirst}
        onClick={() => onPageChange(1)}
        title="Halaman pertama"
        aria-label="Halaman pertama"
      >
        <ChevronsLeft className="size-4" />
        <span className="hidden sm:inline">Pertama</span>
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={atFirst}
        onClick={() => onPageChange(page - 1)}
      >
        Sebelumnya
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={atLast}
        onClick={() => onPageChange(page + 1)}
      >
        Berikutnya
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="px-2 sm:px-2.5"
        disabled={atLast}
        onClick={() => onPageChange(lastPage)}
        title="Halaman terakhir"
        aria-label="Halaman terakhir"
      >
        <span className="hidden sm:inline">Terakhir</span>
        <ChevronsRight className="size-4" />
      </Button>
    </div>
  );
}
