"use client";

import { PaginationControls } from "@/components/pagination-controls";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Download, FileText, Plus, Search, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { downloadBlob } from "@/lib/download";
import { PageHeader } from "@/components/page-header";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { formatDateID } from "@/lib/format";
import { TransaksiSelect } from "@/components/transaksi-select";
import type { DocumentItem } from "@/lib/types";

export default function DokumenPage() {
  return (
    <Suspense fallback={null}>
      <DokumenPageContent />
    </Suspense>
  );
}

function DokumenPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // Filter transaksi dibaca langsung dari URL agar selalu sinkron dengan ?tx=...
  const transaksiFilter = searchParams.get("tx") ?? "";
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const pageSize = 10;

  const setTransaksiFilter = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("tx", value);
    else params.delete("tx");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    setPage(1);
  };

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await api.listDocuments(
          search,
          page,
          pageSize,
          status === "all" ? "" : status,
          transaksiFilter
        );
        if (cancelled) return;
        setDocs(r.data);
        setTotal(r.total);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [search, page, status, transaksiFilter, refresh]);

  const filtered = useMemo(
    () =>
      docs.filter(
        (d) => !transaksiFilter || d.transaction_id === transaksiFilter
      ),
    [docs, transaksiFilter]
  );

  const handleDownload = async (doc: DocumentItem) => {
    try {
      const blob = await api.downloadDocument(doc.id);
      downloadBlob(blob, `${doc.document_number}.docx`);
      toast.success("Dokumen berhasil diunduh", {
        description: `${doc.document_number}.docx`,
      });
    } catch (e) {
      toast.error("Gagal mengunduh dokumen", {
        description: e instanceof Error ? e.message : undefined,
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.deleteDocument(deleteTarget.id);
      toast.success("Dokumen dihapus", {
        description: res.file_removed
          ? "Record dan file DOCX ikut dihapus dari storage."
          : "Record dokumen dihapus.",
      });
      setDeleteTarget(null);
      setRefresh((n) => n + 1);
    } catch (e) {
      toast.error("Gagal menghapus dokumen", {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Semua Dokumen"
        description="Riwayat dokumen yang pernah dibuat beserta statusnya."
      >
        <Button asChild>
          <Link href="/dokumen/baru">
            <Plus className="size-4" /> Dokumen Baru
          </Link>
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari dokumen atau nomor dokumen..."
            className="pl-9"
          />
        </div>
        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
          <SelectTrigger className="sm:w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="generated">Generated</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        <TransaksiSelect value={transaksiFilter} onChange={setTransaksiFilter} />
      </div>

      {loading ? (
        <div className="space-y-3" role="status" aria-live="polite" aria-busy="true">
          <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
            <span className="relative flex size-4 items-center justify-center">
              <span className="absolute inline-flex size-4 animate-ping rounded-full bg-primary/30" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            Memuat dokumen...
          </div>
          <Card className="overflow-hidden border shadow-none">
            <div className="h-0.5 w-full bg-muted">
              <div className="h-full w-1/3 animate-[loading-slide_1.1s_ease-in-out_infinite] rounded-full bg-primary" />
            </div>
            <CardContent className="p-0">
              <div className="divide-y">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-4">
                    <div className="size-9 animate-pulse rounded-lg bg-muted" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                      <div className="h-2.5 w-1/4 animate-pulse rounded bg-muted" />
                    </div>
                    <div className="hidden h-3 w-24 animate-pulse rounded bg-muted sm:block" />
                    <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Belum ada dokumen"
          description="Buat dokumen baru dari transaksi Anda untuk memulai."
          action={
            <Button asChild>
              <Link href="/dokumen/baru">
                <Plus className="size-4" /> Buat Dokumen
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden border shadow-none md:block">
            <CardContent className="p-0">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b text-[11.5px] tracking-wide text-muted-foreground uppercase">
                    <th className="px-4 py-3 font-semibold">Dokumen</th>
                    <th className="px-4 py-3 font-semibold">No. Dokumen</th>
                    <th className="hidden px-4 py-3 font-semibold lg:table-cell">Tanggal</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filtered.map((d) => (
                    <tr key={d.id} className="transition-colors hover:bg-muted/50">
                      <td className="px-4 py-3">
                        <Link href={`/dokumen/${d.id}`} className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <FileText className="size-4.5" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{d.title}</span>
                            <span className="text-[11.5px] text-muted-foreground">
                              {d.document_number}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono text-[12px]">{d.document_number}</td>
                      <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">
                        {formatDateID(d.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={d.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Unduh"
                            disabled={!d.generated_file}
                            onClick={() => handleDownload(d)}
                          >
                            <Download className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Hapus"
                            className="text-destructive"
                            onClick={() => setDeleteTarget(d)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <div className="space-y-3 md:hidden">
            {filtered.map((d) => (
              <Card key={d.id} className="border shadow-none">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <FileText className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/dokumen/${d.id}`}
                        className="block truncate text-[13px] font-semibold hover:underline"
                      >
                        {d.title}
                      </Link>
                      <p className="font-mono text-[11.5px] text-muted-foreground">
                        {d.document_number}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <StatusBadge status={d.status} />
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Unduh"
                            disabled={!d.generated_file}
                            onClick={() => handleDownload(d)}
                          >
                            <Download className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Hapus"
                            className="text-destructive"
                            onClick={() => setDeleteTarget(d)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {!loading && filtered.length > 0 && (
        <div className="mt-4 flex items-center justify-between text-[12.5px] text-muted-foreground">
          <span>
            Menampilkan {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} dari {total}
          </span>
          <PaginationControls
            page={page}
            totalPages={Math.max(1, Math.ceil(total / pageSize))}
            onPageChange={setPage}
          />
        </div>
      )}
      {/* Konfirmasi hapus dokumen */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="overflow-hidden sm:max-w-md">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-destructive via-destructive/70 to-destructive/30" />
          <AlertDialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive sm:mx-0">
              <AlertTriangle className="size-6" />
            </div>
            <AlertDialogTitle className="pt-2">Hapus dokumen?</AlertDialogTitle>
            <AlertDialogDescription>
              Dokumen{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget?.document_number}
              </span>{" "}
              ({deleteTarget?.title}) akan dihapus permanen beserta file DOCX-nya di storage.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              className={buttonVariants({ variant: "destructive" })}
            >
              {deleting ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
