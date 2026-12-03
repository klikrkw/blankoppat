"use client";

import { SavingOverlay } from "@/components/saving-overlay";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Landmark, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DataGrid, type Column } from "@/components/data-grid";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import type { JenisHak } from "@/lib/types";

const schema = z.object({
  nama_jenishak: z.string().min(1, "Nama jenis hak wajib diisi"),
  singkatan: z.string().max(10, "Singkatan maksimal 10 karakter"),
});

type FormValues = z.infer<typeof schema>;

const emptyForm: FormValues = { nama_jenishak: "", singkatan: "" };

export default function JenisHakPage() {
  const [items, setItems] = useState<JenisHak[]>([]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<JenisHak | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JenisHak | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyForm,
  });

  const load = () => {
    api.listJenishak().then(setItems);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((r) =>
      `${r.nama_jenishak} ${r.singkatan}`.toLowerCase().includes(q)
    );
  }, [items, search]);

  const handleOpenCreate = () => {
    setEditing(null);
    reset(emptyForm);
    setOpen(true);
  };

  const handleOpenEdit = (r: JenisHak) => {
    setEditing(r);
    reset({ nama_jenishak: r.nama_jenishak, singkatan: r.singkatan ?? "" });
    setOpen(true);
  };

  const handleSave = handleSubmit(async (values) => {
    const payload = {
      nama_jenishak: values.nama_jenishak.trim(),
      singkatan: values.singkatan.trim(),
    };
    try {
      if (editing) {
        await api.updateJenishak(editing.id, payload);
        toast.success("Jenis hak diperbarui");
      } else {
        await api.createJenishak(payload);
        toast.success("Jenis hak ditambahkan");
      }
      setOpen(false);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menyimpan jenis hak");
    }
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteJenishak(deleteTarget.id);
      toast.success("Jenis hak dihapus");
      setDeleteTarget(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menghapus jenis hak");
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<JenisHak>[] = [
    {
      key: "nama_jenishak",
      label: "Nama Jenis Hak",
      render: (r) => (
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Landmark className="size-4" />
          </span>
          <div>
            <p className="font-medium">{r.nama_jenishak}</p>
            <p className="text-[11.5px] text-muted-foreground">
              Gunakan pada template: {`{{obyek.jenishak.nama_jenishak}}`}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "singkatan",
      label: "Singkatan",
      render: (r) => (
        <Badge variant="secondary" className="font-mono">
          {r.singkatan || "-"}
        </Badge>
      ),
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

  return (
    <div>
      <PageHeader
        title="Jenis Hak"
        description="Master jenis hak atas tanah yang tersedia."
      >
        <Button onClick={handleOpenCreate}>
          <Plus className="size-4" /> Tambah Jenis Hak
        </Button>
      </PageHeader>

      <div className="relative mb-4 max-w-md">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau singkatan..."
          className="pl-9"
        />
      </div>

      <DataGrid
        items={filtered}
        columns={columns}
        emptyTitle={search.trim() ? "Jenis hak tidak ditemukan" : "Belum ada data"}
        emptyDescription={search.trim() ? "Coba kata kunci lain." : undefined}
      />

      {filtered.length > 0 && (
        <p className="mt-4 text-[12.5px] text-muted-foreground">
          Menampilkan {filtered.length} dari {items.length} jenis hak
        </p>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Jenis Hak" : "Tambah Jenis Hak"}</DialogTitle>
            <DialogDescription>
              Jenis hak dipakai pada data objek tanah dan template.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Nama Jenis Hak *</Label>
              <Input
                placeholder="Contoh: Hak Milik"
                {...register("nama_jenishak")}
                aria-invalid={!!errors.nama_jenishak}
              />
              {errors.nama_jenishak && (
                <p className="text-[11.5px] text-destructive">
                  {errors.nama_jenishak.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Singkatan</Label>
              <Input
                placeholder="Contoh: HM"
                maxLength={10}
                {...register("singkatan")}
                aria-invalid={!!errors.singkatan}
              />
              {errors.singkatan ? (
                <p className="text-[11.5px] text-destructive">{errors.singkatan.message}</p>
              ) : (
                <p className="text-[11px] text-muted-foreground">Maksimal 10 karakter.</p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Menyimpan..." : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
          <SavingOverlay show={isSubmitting} />
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive sm:mx-0">
              <AlertTriangle className="size-6" />
            </div>
            <AlertDialogTitle className="pt-2">Hapus jenis hak?</AlertDialogTitle>
            <AlertDialogDescription>
              Jenis hak{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget?.nama_jenishak}
              </span>{" "}
              akan dihapus permanen. Jenis hak yang masih dipakai objek tanah tidak
              dapat dihapus.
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
