"use client";

import { useEffect, useState } from "react";
import { Search, Plus, Pencil, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DataGrid, type Column } from "@/components/data-grid";
import { formatDateID } from "@/lib/format";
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
import { PaginationControls } from "@/components/pagination-controls";
import { EktpFormDialog } from "@/components/ektp-form-dialog";
import type { EktpRecord, Wilayah } from "@/lib/types";

export default function EktpPage() {
  const [items, setItems] = useState<EktpRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<EktpRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EktpRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [wilayahList, setWilayahList] = useState<Wilayah[]>([]);
  const pageSize = 10;

  const load = () => {
    api.listEktp(search, page, pageSize).then((r) => {
      setItems(r.data);
      setTotal(r.total);
    });
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, page]);

  useEffect(() => {
    api.listWilayah("", 1, 100).then((r) => setWilayahList(r.data));
  }, []);

  const handleOpenCreate = () => {
    setEditing(null);
    setOpen(true);
  };

  const handleOpenEdit = (r: EktpRecord) => {
    setEditing(r);
    setOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteEktp(deleteTarget.id);
      toast.success("Data e-KTP dihapus");
      setDeleteTarget(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menghapus data");
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<EktpRecord>[] = [
    {
      key: "nama",
      label: "Nama / NIK",
      render: (r) => (
        <div>
          <p className="font-medium">{r.nama}</p>
          <p className="font-mono text-[11.5px] text-muted-foreground">{r.nik}</p>
        </div>
      ),
    },
    {
      key: "ttl",
      label: "Tempat, Tgl Lahir",
      hideMobile: true,
      render: (r) => `${r.tempat_lahir}, ${formatDateID(r.tanggal_lahir)}`,
    },
    {
      key: "wilayah",
      label: "Wilayah",
      hideMobile: true,
      render: (r) => {
        const nested = r.wilayah;
        if (nested?.desa) {
          return `${nested.desa}, ${nested.kecamatan ?? "-"}, ${nested.kabupaten ?? "-"}`;
        }
        const w = wilayahList.find((x) => x.id === r.wilayah_id);
        return w ? `${w.desa}, ${w.kecamatan}, ${w.kabupaten}` : "-";
      },
    },
    {
      key: "pekerjaan",
      label: "Pekerjaan",
      render: (r) => <Badge variant="secondary">{r.pekerjaan}</Badge>,
    },
    {
      key: "actions",
      label: "",
      render: (r) => (
        <div className="flex justify-end gap-1">
          <Button size="icon" variant="ghost" className="size-8" onClick={() => handleOpenEdit(r)}>
            <Pencil className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-8 text-destructive"
            onClick={() => setDeleteTarget(r)}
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
      <PageHeader title="Data e-KTP" description="Kelola data pihak berdasarkan e-KTP.">
        <Button onClick={handleOpenCreate}>
          <Plus className="size-4" /> Tambah Data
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
          placeholder="Cari NIK, nama, alamat..."
          className="pl-9"
        />
      </div>

      <DataGrid items={items} columns={columns} emptyTitle="Data tidak ditemukan" />

      <div className="mt-4 flex items-center justify-between text-[12.5px] text-muted-foreground">
        <span>
          Menampilkan {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} dari {total}
        </span>
        <PaginationControls
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </div>

      <EktpFormDialog
        open={open}
        onOpenChange={setOpen}
        ektp={editing}
        onSaved={() => load()}
      />

      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="overflow-hidden sm:max-w-md">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-destructive via-destructive/70 to-destructive/30" />
          <AlertDialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive sm:mx-0">
              <AlertTriangle className="size-6" />
            </div>
            <AlertDialogTitle className="pt-2">Hapus data e-KTP?</AlertDialogTitle>
            <AlertDialogDescription>
              Data e-KTP{" "}
              <span className="font-semibold text-foreground">{deleteTarget?.nama}</span>{" "}
              ({deleteTarget?.nik}) akan dihapus permanen.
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
