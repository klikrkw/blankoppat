"use client";

import { PaginationControls } from "@/components/pagination-controls";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  AlertTriangle,
  Check,
  ChevronDown,
  FileText,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Save,
  ScrollText,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataGrid, type Column } from "@/components/data-grid";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatDateID } from "@/lib/format";
import { TransaksiEditDialog } from "./transaksi-edit-dialog";
import type { JenisTransaksi, Surat, SuratCollectionItem, Transaksi } from "@/lib/types";

const TX_STATUSES = ["draft", "active", "completed", "archived"] as const;

export default function TransaksiPage() {
  const [jenisList, setJenisList] = useState<JenisTransaksi[]>([]);
  const [selectedJenis, setSelectedJenis] = useState<number | null>(null);
  const [collection, setCollection] = useState<SuratCollectionItem[]>([]);
  const [transaksiList, setTransaksiList] = useState<
    (Transaksi & { jenistransaksi?: { nama_jenistransaksi: string } })[]
  >([]);
  const [availableSurat, setAvailableSurat] = useState<Surat[]>([]);
  const [saving, setSaving] = useState(false);
  const [editTarget, setEditTarget] = useState<Transaksi & { jenistransaksi?: { nama_jenistransaksi: string } } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<(Transaksi & { jenistransaksi?: { nama_jenistransaksi: string } }) | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [txSearch, setTxSearch] = useState("");
  const [txPage, setTxPage] = useState(1);
  const [txTotal, setTxTotal] = useState(0);
  const [txSort, setTxSort] = useState("tanggal:desc");
  const [txStatus, setTxStatus] = useState("draft");
  const [txLoading, setTxLoading] = useState(true);
  const txReqRef = useRef(0);
  const txPageSize = 10;

  const handleStatusChange = async (
    tx: Transaksi & { jenistransaksi?: { nama_jenistransaksi: string } },
    status: string
  ) => {
    if (status === tx.status) return;
    try {
      await api.updateTransaksiStatus(tx.id, status);
      toast.success("Status transaksi diperbarui", {
        description: `${tx.nomor_transaksi} → ${status}`,
      });
      loadTransaksiList();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal memperbarui status");
    }
  };

  const refreshAvailable = (collection: SuratCollectionItem[], all: Surat[]) => {
    const ids = new Set(collection.map((x) => x.id));
    setAvailableSurat(all.filter((s) => !ids.has(s.id)));
  };

  const loadTransaksiList = async () => {
    const [sortBy, sortDir] = txSort.split(":");
    const reqId = ++txReqRef.current;
    setTxLoading(true);
    try {
      const r = await api.listTransaksi(
        txSearch,
        txPage,
        txPageSize,
        sortBy as "nomor" | "tanggal" | "jenis",
        sortDir as "asc" | "desc",
        txStatus === "all" ? "" : txStatus
      );
      if (reqId !== txReqRef.current) return;
      setTransaksiList(r.data);
      setTxTotal(r.total);
    } finally {
      if (reqId === txReqRef.current) setTxLoading(false);
    }
  };

  useEffect(() => {
    api.listJenistransaksi().then(setJenisList);
    api.listSurat().then(setAvailableSurat);
  }, []);

  useEffect(() => {
    const t = setTimeout(loadTransaksiList, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txSearch, txPage, txSort, txStatus]);

  useEffect(() => {
    if (selectedJenis === null) return;
    api.getSuratCollection(selectedJenis).then((c) => {
      setCollection(c);
      api.listSurat().then((all) => refreshAvailable(c, all));
    });
  }, [selectedJenis]);

  const handleDeleteTransaksi = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteTransaksi(deleteTarget.id);
      toast.success("Transaksi beserta dokumennya dihapus");
      setDeleteTarget(null);
      loadTransaksiList();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menghapus transaksi");
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveCollection = async () => {
    if (selectedJenis === null) return;
    setSaving(true);
    try {
      await api.saveSuratCollection(
        selectedJenis,
        collection.map((s, i) => ({
          surat_id: s.id,
          urutan: i + 1,
          wajib: s.wajib,
          default_selected: s.default_selected,
        }))
      );
      toast.success("Koleksi surat disimpan");
      api.listJenistransaksi().then(setJenisList);
      const c = await api.getSuratCollection(selectedJenis);
      setCollection(c);
      const all = await api.listSurat();
      refreshAvailable(c, all);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menyimpan koleksi surat");
    } finally {
      setSaving(false);
    }
  };

  const selectedJenisName = useMemo(
    () => jenisList.find((j) => j.id === selectedJenis)?.nama_jenistransaksi,
    [jenisList, selectedJenis]
  );

  const addSurat = (suratId: string) => {
    const s = availableSurat.find((x) => x.id === suratId);
    if (!s) return;
    const item: SuratCollectionItem = {
      ...s,
      urutan: collection.length + 1,
      wajib: false,
      default_selected: false,
      is_active: true,
    };
    setCollection((c) => [...c, item]);
    setAvailableSurat((a) => a.filter((x) => x.id !== suratId));
    toast.success(`"${s.nama_surat}" ditambahkan ke koleksi`);
  };

  const move = (idx: number, dir: -1 | 1) => {
    setCollection((c) => {
      const next = [...c];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return c;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next.map((x, i) => ({ ...x, urutan: i + 1 }));
    });
  };

  const txColumns: Column<Transaksi & { jenistransaksi?: { nama_jenistransaksi: string } }>[] = [
    {
      key: "nomor_transaksi",
      label: "Nomor",
      render: (r) => (
        <div>
          <p className="font-medium">{r.nomor_transaksi}</p>
          <p className="text-[11.5px] text-muted-foreground">{r.judul}</p>
        </div>
      ),
    },
    {
      key: "jenistransaksi",
      label: "Jenis Transaksi",
      hideMobile: true,
      render: (r) => r.jenistransaksi?.nama_jenistransaksi ?? "-",
    },
    {
      key: "tanggal",
      label: "Tanggal",
      hideMobile: true,
      render: (r) => formatDateID(r.tanggal_transaksi),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-md outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring/40"
              aria-label="Ubah status transaksi"
              title="Ubah status transaksi"
            >
              <StatusBadge status={r.status} />
              <ChevronDown className="size-3.5 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {TX_STATUSES.map((s) => (
              <DropdownMenuItem
                key={s}
                onClick={() => handleStatusChange(r, s)}
                className="gap-2"
              >
                <StatusBadge status={s} />
                {r.status === s && <Check className="ml-auto size-3.5" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
    {
      key: "actions",
      label: "",
      render: (r) => (
        <div className="flex justify-end gap-1">
          <Button
            asChild
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label="Lihat dokumen"
          >
            <Link href={`/dokumen?tx=${r.id}`}>
              <FileText className="size-4" />
            </Link>
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            onClick={() => setEditTarget(r)}
            aria-label="Edit transaksi"
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-8 text-destructive"
            onClick={() => setDeleteTarget(r)}
            aria-label="Hapus transaksi"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Transaksi"
        description="Kelola jenis transaksi, koleksi surat, dan daftar transaksi."
      />

      <Tabs defaultValue="jenis">
        <TabsList>
          <TabsTrigger value="jenis">Jenis Transaksi & Surat</TabsTrigger>
          <TabsTrigger value="daftar">Daftar Transaksi</TabsTrigger>
        </TabsList>

        <TabsContent value="jenis" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-2">
              <p className="text-[11.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                Jenis Transaksi
              </p>
              {jenisList.map((j) => (
                <button
                  key={j.id}
                  onClick={() => setSelectedJenis(j.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl border bg-card px-4 py-3 text-left transition-all hover:border-primary/50",
                    selectedJenis === j.id
                      ? "border-primary ring-2 ring-primary/15"
                      : "border-border"
                  )}
                >
                  <span className="font-medium">{j.nama_jenistransaksi}</span>
                  <Badge variant="secondary">{j.id}</Badge>
                </button>
              ))}
            </div>

            <div className="lg:col-span-2">
              <Card className="border shadow-none">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-[15px]">
                      Koleksi Surat — {selectedJenisName ?? "pilih jenis transaksi"}
                    </CardTitle>
                    {selectedJenis !== null && (
                      <Button size="sm" onClick={handleSaveCollection} disabled={saving}>
                        {saving ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Save className="size-3.5" />
                        )}
                        {saving ? "Menyimpan..." : "Simpan Koleksi"}
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {selectedJenis === null ? (
                    <EmptyState
                      icon={ScrollText}
                      title="Pilih jenis transaksi"
                      description="Pilih salah satu jenis transaksi di kiri untuk melihat koleksi surat."
                    />
                  ) : collection.length === 0 ? (
                    <EmptyState
                      icon={ScrollText}
                      title="Koleksi kosong"
                      description="Tambahkan surat/template ke koleksi jenis transaksi ini."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {collection.map((s, idx) => (
                        <div
                          key={s.id}
                          className="flex flex-col gap-2 rounded-xl border p-3.5 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-[13px] font-semibold">{s.nama_surat}</p>
                              {s.wajib && (
                                <Badge variant="secondary" className="gap-1">
                                  <Lock className="size-3" /> Wajib
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11.5px] text-muted-foreground">
                              {s.jenis_surat} · Template ID {s.template_id}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-4 text-[11.5px]">
                              <label className="flex items-center gap-1.5">
                                <Switch
                                  checked={s.wajib}
                                  onCheckedChange={(v) =>
                                    setCollection((c) =>
                                      c.map((x) =>
                                        x.id === s.id ? { ...x, wajib: v, default_selected: v || x.default_selected } : x
                                      )
                                    )
                                  }
                                />
                                Wajib
                              </label>
                              <label className="flex items-center gap-1.5">
                                <Switch
                                  checked={s.default_selected}
                                  onCheckedChange={(v) =>
                                    setCollection((c) =>
                                      c.map((x) => (x.id === s.id ? { ...x, default_selected: v } : x))
                                    )
                                  }
                                />
                                Default terpilih
                              </label>
                              <label className="flex items-center gap-1.5">
                                <Switch
                                  checked={s.is_active}
                                  onCheckedChange={(v) =>
                                    setCollection((c) =>
                                      c.map((x) => (x.id === s.id ? { ...x, is_active: v } : x))
                                    )
                                  }
                                />
                                Aktif
                              </label>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 self-end sm:self-center">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Naik"
                              disabled={idx === 0}
                              onClick={() => move(idx, -1)}
                            >
                              <ArrowUpDown className="size-3.5 rotate-180" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Turun"
                              disabled={idx === collection.length - 1}
                              onClick={() => move(idx, 1)}
                            >
                              <ArrowUpDown className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() => {
                                setCollection((c) => c.filter((x) => x.id !== s.id));
                                setAvailableSurat((a) =>
                                  a.some((x) => x.id === s.id)
                                    ? a
                                    : [
                                        ...a,
                                        {
                                          id: s.id,
                                          template_id: s.template_id ?? null,
                                          jenis_surat: s.jenis_surat,
                                          nama_surat: s.nama_surat,
                                          keterangan: s.keterangan ?? "",
                                        },
                                      ]
                                );
                              }}
                            >
                              Lepas
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedJenis !== null && availableSurat.length > 0 && (
                    <div className="mt-4 border-t pt-4">
                      <p className="mb-2 text-[11.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Tambah Surat ke Koleksi
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {availableSurat.map((s) => (
                          <button
                            key={s.id}
                            onClick={() => addSurat(s.id)}
                            className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] transition-colors hover:border-primary/50 hover:text-primary"
                          >
                            <Plus className="size-3.5" /> {s.nama_surat}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="daftar" className="mt-4">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full max-w-md">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={txSearch}
                onChange={(e) => {
                  setTxSearch(e.target.value);
                  setTxPage(1);
                }}
                placeholder="Cari nomor, judul, keterangan transaksi..."
                className="pl-9"
              />
            </div>
            <Select
              value={txStatus}
              onValueChange={(v) => {
                setTxStatus(v);
                setTxPage(1);
              }}
            >
              <SelectTrigger className="sm:w-40" aria-label="Filter status transaksi">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
                <SelectItem value="all">Semua Status</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={txSort}
              onValueChange={(v) => {
                setTxSort(v);
                setTxPage(1);
              }}
            >
              <SelectTrigger className="sm:w-56" aria-label="Urutkan transaksi">
                <SelectValue placeholder="Urutkan" />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                <SelectItem value="tanggal:desc">Tanggal terbaru</SelectItem>
                <SelectItem value="tanggal:asc">Tanggal terlama</SelectItem>
                <SelectItem value="nomor:asc">Nomor A–Z</SelectItem>
                <SelectItem value="nomor:desc">Nomor Z–A</SelectItem>
                <SelectItem value="jenis:asc">Jenis Transaksi A–Z</SelectItem>
                <SelectItem value="jenis:desc">Jenis Transaksi Z–A</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {txLoading ? (
            <div className="space-y-3" role="status" aria-live="polite" aria-busy="true">
              <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
                <span className="relative flex size-4 items-center justify-center">
                  <span className="absolute inline-flex size-4 animate-ping rounded-full bg-primary/30" />
                  <span className="relative inline-flex size-2 rounded-full bg-primary" />
                </span>
                Memuat transaksi...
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
                          <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
                          <div className="h-2.5 w-1/5 animate-pulse rounded bg-muted" />
                        </div>
                        <div className="hidden h-3 w-28 animate-pulse rounded bg-muted sm:block" />
                        <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
                        <div className="hidden h-3 w-20 animate-pulse rounded bg-muted md:block" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <DataGrid
              items={transaksiList}
              columns={txColumns}
              emptyTitle="Belum ada transaksi"
              emptyDescription="Buat transaksi melalui menu Dokumen Baru."
            />
          )}
          {!txLoading && (
            <div className="mt-4 flex items-center justify-between text-[12.5px] text-muted-foreground">
              <span>
                Menampilkan {(txPage - 1) * txPageSize + 1}–
                {Math.min(txPage * txPageSize, txTotal)} dari {txTotal}
              </span>
              <PaginationControls
                page={txPage}
                totalPages={Math.max(1, Math.ceil(txTotal / txPageSize))}
                onPageChange={setTxPage}
              />
            </div>
          )}
        </TabsContent>
      </Tabs>

      <TransaksiEditDialog
        target={editTarget}
        open={editTarget !== null}
        onOpenChange={(o) => !o && setEditTarget(null)}
        onSaved={loadTransaksiList}
      />

      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive sm:mx-0">
              <AlertTriangle className="size-6" />
            </div>
            <AlertDialogTitle className="pt-2">Hapus transaksi?</AlertDialogTitle>
            <AlertDialogDescription>
              Transaksi <span className="font-semibold text-foreground">{deleteTarget?.judul}</span>{" "}
              beserta seluruh dokumennya akan dihapus permanen dan tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                handleDeleteTransaksi();
              }}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
