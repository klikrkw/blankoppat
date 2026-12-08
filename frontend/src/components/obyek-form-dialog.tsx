"use client";

import { SavingOverlay } from "@/components/saving-overlay";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Edisi, JenisHak, Obyek, Wilayah } from "@/lib/types";
import { WilayahSelect } from "@/components/wilayah-select";

/** Objek tanah beserta relasi yang ikut dikirim API daftar. */
export type ObyekWithRelations = Obyek & { jenishak?: JenisHak; wilayah?: Wilayah };
type JenisHakItem = { id: number; nama_jenishak: string; singkatan: string };

const NOP_GROUPS = [2, 2, 3, 3, 3, 4, 1];

export function formatNop(value: string) {
  const digits = (value ?? "").replace(/\D/g, "").slice(0, 18);
  const parts: string[] = [];
  let index = 0;
  for (const size of NOP_GROUPS) {
    if (index >= digits.length) break;
    parts.push(digits.slice(index, index + size));
    index += size;
  }
  return parts.join(".");
}

const obyekSchema = z.object({
  jenishak_id: z.number({ message: "Jenis hak wajib dipilih " }).nullable(),
  jenis_sertipikat: z.enum(["analog", "elektronik"]),
  nomor_hak: z.string().min(1, "Nomor hak wajib diisi"),
  persil: z.string(),
  klas: z.string(),
  luas_tanah: z.number().min(0, "Luas tanah tidak valid"),
  luas_bangunan: z.number().nullable(),
  atas_nama: z.string().min(1, "Atas nama wajib diisi"),
  penggunaan: z.enum([
    "pertanian",
    "non-pertanian",
    "perumahan",
    "pekarangan",
    "pemukiman",
  ]),
  no_surat_ukur: z.string(),
  tanggal_surat_ukur: z.string(),
  nib: z.string(),
  nomor_seri_blanko: z.string(),
  nop: z
    .string()
    .refine(
      (value) => value === "" || value.replace(/\D/g, "").length === 18,
      "NOP harus 18 digit (mis. 33.18.100.027.013.0211.0)"
    ),
  batas_utara: z.string(),
  batas_timur: z.string(),
  batas_selatan: z.string(),
  batas_barat: z.string(),
  wilayah_id: z
    .number({ message: "Wilayah wajib dipilih" })
    .nullable()
    .refine((value): boolean => value !== null, "Wilayah wajib dipilih"),
  edisi_id: z.number().nullable(),
});

type ObyekForm = z.infer<typeof obyekSchema>;

const todayStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
};

const emptyForm: ObyekForm = {
  jenishak_id: null,
  jenis_sertipikat: "elektronik",
  nomor_hak: "",
  persil: "",
  klas: "",
  luas_tanah: 0,
  luas_bangunan: null,
  atas_nama: "",
  penggunaan: "non-pertanian",
  no_surat_ukur: "",
  tanggal_surat_ukur: todayStr(),
  nib: "",
  nop: "",
  nomor_seri_blanko: "",
  batas_utara: "",
  batas_timur: "",
  batas_selatan: "",
  batas_barat: "",
  wilayah_id: null,
  edisi_id: null,
};

function formFromObyek(r: ObyekWithRelations): ObyekForm {
  return {
    jenishak_id: r.jenishak_id ?? null,
    jenis_sertipikat:
      r.jenis_sertipikat === "manual" ? "analog" : r.jenis_sertipikat ?? "elektronik",
    nomor_hak: r.nomor_hak ?? "",
    persil: r.persil ?? "",
    klas: r.klas ?? "",
    luas_tanah: r.luas_tanah ?? 0,
    luas_bangunan: r.luas_bangunan ?? null,
    atas_nama: r.atas_nama ?? "",
    penggunaan: r.penggunaan ?? "non-pertanian",
    no_surat_ukur: r.no_surat_ukur ?? "",
    tanggal_surat_ukur: r.tanggal_surat_ukur ? r.tanggal_surat_ukur.slice(0, 10) : "",
    nib: r.nib ?? "",
    nop: r.nop ? formatNop(r.nop) : "",
    nomor_seri_blanko: r.nomor_seri_blanko ?? "",
    batas_utara: r.batas_utara ?? "",
    batas_timur: r.batas_timur ?? "",
    batas_selatan: r.batas_selatan ?? "",
    batas_barat: r.batas_barat ?? "",
    wilayah_id: r.wilayah_id ?? null,
    edisi_id: r.edisi_id ?? null,
  };
}

/**
 * Dialog tambah/edit objek tanah. Dipakai halaman master Objek Tanah dan
 * langkah Objek Tanah pada wizard Dokumen Baru.
 */
export function ObyekFormDialog({
  open,
  onOpenChange,
  obyek = null,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  obyek?: ObyekWithRelations | null;
  onSaved?: (obyek: Obyek) => void;
}) {
  const [jenishakList, setJenishakList] = useState<JenisHakItem[]>([]);
  const [edisiList, setEdisiList] = useState<Edisi[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ObyekForm>({
    resolver: zodResolver(obyekSchema),
    defaultValues: emptyForm,
  });

  useEffect(() => {
    api.listJenishak().then(setJenishakList);
    api.listEdisi().then((r) => setEdisiList(r.data));
  }, []);

  // Form diisi ulang setiap dialog dibuka agar data edit/tambah tidak tercampur.
  useEffect(() => {
    if (!open) return;
    reset(obyek ? formFromObyek(obyek) : emptyForm);
  }, [open, obyek, reset]);

  const handleSave = handleSubmit(async (values) => {
    if (values.jenishak_id == null) {
      toast.error("Jenis hak wajib dipilih");
      return;
    }
    try {
      const saved = obyek
        ? await api.updateObyek(obyek.id, values)
        : await api.createObyek(values);
      toast.success(obyek ? "Objek tanah diperbarui" : "Objek tanah ditambahkan");
      onOpenChange(false);
      onSaved?.(saved);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menyimpan objek");
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{obyek ? "Edit Objek Tanah" : "Tambah Objek Tanah"}</DialogTitle>
          <DialogDescription>Masukkan data objek tanah.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSave} className="grid grid-cols-2 gap-4 py-2">
          <div className="space-y-1.5">
            <Label>Jenis Hak *</Label>
            <Controller
              control={control}
              name="jenishak_id"
              render={({ field }) => (
                <Select
                  value={field.value ? String(field.value) : ""}
                  onValueChange={(v) => field.onChange(v ? Number(v) : null)}
                >
                  <SelectTrigger aria-invalid={!!errors.jenishak_id}>
                    <SelectValue placeholder="Pilih jenis hak" />
                  </SelectTrigger>
                  <SelectContent>
                    {jenishakList.map((j) => (
                      <SelectItem key={j.id} value={String(j.id)}>
                        {j.nama_jenishak} ({j.singkatan})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.jenishak_id && (
              <p className="text-[11.5px] text-destructive">{errors.jenishak_id.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Jenis Sertipikat</Label>
            <Controller
              control={control}
              name="jenis_sertipikat"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="analog">Analog</SelectItem>
                    <SelectItem value="elektronik">Elektronik</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Edisi</Label>
            <Controller
              control={control}
              name="edisi_id"
              render={({ field }) => (
                <Select
                  value={field.value ? String(field.value) : ""}
                  onValueChange={(v) => field.onChange(v ? Number(v) : null)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih edisi" />
                  </SelectTrigger>
                  <SelectContent>
                    {edisiList.map((e) => (
                      <SelectItem key={e.id} value={String(e.id)}>
                        {e.nama_edisi}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Nomor Hak *</Label>
            <Input {...register("nomor_hak")} aria-invalid={!!errors.nomor_hak} />
            {errors.nomor_hak && (
              <p className="text-[11.5px] text-destructive">{errors.nomor_hak.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>NIB</Label>
            <Input {...register("nib")} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>Nomor Seri Blanko</Label>
            <Input placeholder="Contoh: HM-0012345" {...register("nomor_seri_blanko")} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>NOP</Label>
            <Controller
              control={control}
              name="nop"
              render={({ field }) => (
                <Input
                  value={field.value}
                  onChange={(e) => field.onChange(formatNop(e.target.value))}
                  placeholder="33.18.100.027.013.0211.0"
                  inputMode="numeric"
                  maxLength={24}
                  aria-invalid={!!errors.nop}
                />
              )}
            />
            {errors.nop ? (
              <p className="text-[11.5px] text-destructive">{errors.nop.message}</p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Format: 2.2.3.3.3.4.1 digit — otomatis diberi titik.
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Persil</Label>
            <Input {...register("persil")} />
          </div>
          <div className="space-y-1.5">
            <Label>Klas</Label>
            <Input {...register("klas")} />
          </div>
          <div className="space-y-1.5">
            <Label>Luas Tanah (m²) *</Label>
            <Input
              type="number"
              step="any"
              {...register("luas_tanah", { valueAsNumber: true })}
              aria-invalid={!!errors.luas_tanah}
            />
            {errors.luas_tanah && (
              <p className="text-[11.5px] text-destructive">{errors.luas_tanah.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Luas Bangunan (m²)</Label>
            <Controller
              control={control}
              name="luas_bangunan"
              render={({ field }) => (
                <Input
                  type="number"
                  step="any"
                  value={field.value ?? ""}
                  onChange={(e) =>
                    field.onChange(e.target.value === "" ? null : Number(e.target.value))
                  }
                />
              )}
            />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>Atas Nama *</Label>
            <Input {...register("atas_nama")} aria-invalid={!!errors.atas_nama} />
            {errors.atas_nama && (
              <p className="text-[11.5px] text-destructive">{errors.atas_nama.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Penggunaan</Label>
            <Controller
              control={control}
              name="penggunaan"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pertanian">Pertanian</SelectItem>
                    <SelectItem value="non-pertanian">Non Pertanian</SelectItem>
                    <SelectItem value="perumahan">Perumahan</SelectItem>
                    <SelectItem value="pekarangan">Pekarangan</SelectItem>
                    <SelectItem value="pemukiman">Pemukiman</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>No. Surat Ukur</Label>
            <Input {...register("no_surat_ukur")} />
          </div>
          <div className="space-y-1.5">
            <Label>Tanggal Surat Ukur</Label>
            <Input type="date" {...register("tanggal_surat_ukur")} />
          </div>
          <div className="space-y-1.5">
            <Label>Wilayah *</Label>
            <Controller
              control={control}
              name="wilayah_id"
              render={({ field }) => (
                <WilayahSelect value={field.value} onChange={field.onChange} />
              )}
            />
            {errors.wilayah_id && (
              <p className="text-[11.5px] text-destructive">
                {errors.wilayah_id.message}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Batas Utara</Label>
            <Input {...register("batas_utara")} />
          </div>
          <div className="space-y-1.5">
            <Label>Batas Timur</Label>
            <Input {...register("batas_timur")} />
          </div>
          <div className="space-y-1.5">
            <Label>Batas Selatan</Label>
            <Input {...register("batas_selatan")} />
          </div>
          <div className="space-y-1.5">
            <Label>Batas Barat</Label>
            <Input {...register("batas_barat")} />
          </div>
          <DialogFooter className="col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Menyimpan..." : "Simpan Objek"}
            </Button>
          </DialogFooter>
        </form>
        <SavingOverlay show={isSubmitting} />
      </DialogContent>
    </Dialog>
  );
}
