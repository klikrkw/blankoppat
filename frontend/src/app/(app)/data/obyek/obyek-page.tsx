"use client";

import { useEffect, useState } from "react";
import { Search, Plus, Pencil, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataGrid, type Column } from "@/components/data-grid";
import {
  formatDateID,
  formatJenisSertipikat,
  formatNumber,
  formatPenggunaan,
} from "@/lib/format";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  ObyekFormDialog,
  type ObyekWithRelations,
} from "@/components/obyek-form-dialog";

type ObyekRow = ObyekWithRelations;

export default function ObyekPage() {
  const [items, setItems] = useState<ObyekRow[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<ObyekRow | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ObyekRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ObyekRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const pageSize = 10;

  const load = () => {
    api.listObyek(search, page, pageSize).then((r) => {
      setItems(r.data as ObyekRow[]);
      setTotal(r.total);
    });
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, page]);

  const handleOpenCreate = () => {
    setEditing(null);
    setOpen(true);
  };

  const handleOpenEdit = (r: ObyekRow) => {
    setEditing(r);
    setOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteObyek(deleteTarget.id);
      toast.success("Objek tanah dihapus");
      setDeleteTarget(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menghapus objek");
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<ObyekRow>[] = [
    {
      key: "nomor_hak",
      label: "Nomor Hak",
      render: (r) => (
        <div>
          <p className="font-medium">No. {r.nomor_hak}</p>
          <p className="text-[11.5px] text-muted-foreground">
            {r.jenishak?.nama_jenishak ?? "-"} · {formatJenisSertipikat(r.jenis_sertipikat)}
          </p>
        </div>
      ),
    },
    {
      key: "luas",
      label: "Luas",
      hideMobile: true,
      render: (r) => `${formatNumber(r.luas_tanah)} m²`,
    },
    {
      key: "nib",
      label: "NIB",
      hideMobile: true,
      render: (r) => <span className="font-mono text-[12px]">{r.nib}</span>,
    },
    {
      key: "nop",
      label: "NOP",
      hideMobile: true,
      render: (r) => <span className="font-mono text-[12px]">{r.nop || "-"}</span>,
    },
    {
      key: "atas_nama",
      label: "Atas Nama",
      hideMobile: true,
      render: (r) => r.atas_nama,
    },
    {
      key: "letak",
      label: "Letak",
      render: (r) => (
        <div className="text-[12.5px] leading-tight">
          <p className="font-medium">{r.wilayah?.desa ?? "-"}</p>
          {r.wilayah?.kecamatan && (
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">{r.wilayah.kecamatan}</p>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      label: "",
      render: (r) => (
        <div className="flex justify-end gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenEdit(r);
            }}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-8 text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteTarget(r);
            }}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ),
    },
  ];

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <PageHeader
        title="Objek Tanah"
        description="Kelola objek tanah berdasarkan nomor hak, NIB, persil, atau nama."
      >
        <Button onClick={handleOpenCreate}>
          <Plus className="size-4" /> Tambah Objek
        </Button>
      </PageHeader>
      <div className="relative mb-4 max-w-md">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Cari nomor hak, NIB, persil, nama..."
          className="pl-9"
        />
      </div>

      <DataGrid
        items={items}
        columns={columns}
        onRowClick={setDetail}
        emptyTitle="Objek tidak ditemukan"
      />

      <div className="mt-4 flex items-center justify-between text-[12.5px] text-muted-foreground">
        <span>
          Menampilkan {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} dari {total}
        </span>
        <div className="flex gap-1">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Sebelumnya
          </Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Berikutnya
          </Button>
        </div>
      </div>

      {/* Detail */}
      <Dialog open={detail !== null} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Objek Tanah — No. Hak {detail?.nomor_hak}</DialogTitle>
            <DialogDescription>Detail data objek tanah</DialogDescription>
          </DialogHeader>
          {detail && (
            <div className="space-y-2 text-[13px]">
              {[
                ["Jenis Hak", `${detail.jenishak?.nama_jenishak} (${detail.jenishak?.singkatan})`],
                ["Sertipikat", formatJenisSertipikat(detail.jenis_sertipikat)],
                ["Edisi", detail.edisi?.nama_edisi ?? "-"],
                ["Persil / Klas", `${detail.persil} / ${detail.klas}`],
                ["Luas Tanah", `${formatNumber(detail.luas_tanah)} m²`],
                ["Luas Bangunan", detail.luas_bangunan ? `${formatNumber(detail.luas_bangunan)} m²` : "-"],
                ["Atas Nama", detail.atas_nama],
                ["Penggunaan", formatPenggunaan(detail.penggunaan)],
                ["No. Surat Ukur", `${detail.no_surat_ukur} (${formatDateID(detail.tanggal_surat_ukur)})`],
                ["NIB", detail.nib],
                ["NOP", detail.nop || "-"],
                ["Nomor Seri Blanko", detail.nomor_seri_blanko || "-"],
                ["Letak", `${detail.wilayah?.desa ?? "-"}, ${detail.wilayah?.kecamatan ?? ""}, ${detail.wilayah?.kabupaten ?? ""}`],
                ["Batas Utara", detail.batas_utara],
                ["Batas Timur", detail.batas_timur],
                ["Batas Selatan", detail.batas_selatan],
                ["Batas Barat", detail.batas_barat],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b pb-2 last:border-0">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="text-right font-medium">{v}</span>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Form tambah/edit objek */}
      <ObyekFormDialog
        open={open}
        onOpenChange={setOpen}
        obyek={editing}
        onSaved={load}
      />

      {/* Delete */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="overflow-hidden sm:max-w-md">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-destructive via-destructive/70 to-destructive/30" />
          <AlertDialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive sm:mx-0">
              <AlertTriangle className="size-6" />
            </div>
            <AlertDialogTitle className="pt-2">Hapus objek tanah?</AlertDialogTitle>
            <AlertDialogDescription>
              Objek <span className="font-semibold text-foreground">No. {deleteTarget?.nomor_hak}</span>{" "}
              ({deleteTarget?.atas_nama}) akan dihapus permanen.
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
