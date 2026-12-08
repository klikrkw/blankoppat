"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Loader2, Upload } from "lucide-react";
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
import { PekerjaanSelect } from "@/components/pekerjaan-select";
import { SavingOverlay } from "@/components/saving-overlay";
import { WilayahSelect } from "@/components/wilayah-select";
import type { EktpRecord } from "@/lib/types";

const ektpSchema = z.object({
  nik: z
    .string()
    .min(16, "NIK harus 16 digit")
    .max(16, "NIK harus 16 digit")
    .regex(/^\d+$/, "NIK hanya boleh berisi angka"),
  nama: z.string().min(1, "Nama wajib diisi"),
  tempat_lahir: z.string().min(1, "Tempat lahir wajib diisi"),
  tanggal_lahir: z.string().min(1, "Tanggal lahir wajib diisi"),
  jenis_kelamin: z.enum(["LAKI-LAKI", "PEREMPUAN"]),
  alamat: z.string().min(1, "Alamat wajib diisi"),
  rt: z.string(),
  rw: z.string(),
  wilayah_id: z
    .number({ message: "Wilayah wajib dipilih" })
    .nullable()
    .refine((value): boolean => value !== null, "Wilayah wajib dipilih"),
  agama: z.string(),
  status_perkawinan: z.enum(["BELUM KAWIN", "KAWIN", "CERAI HIDUP", "CERAI MATI"]),
  pekerjaan: z.string(),
  kewarganegaraan: z.string(),
});

type EktpForm = z.infer<typeof ektpSchema>;

const emptyForm: EktpForm = {
  nik: "",
  nama: "",
  tempat_lahir: "",
  tanggal_lahir: "",
  jenis_kelamin: "LAKI-LAKI",
  alamat: "",
  rt: "",
  rw: "",
  wilayah_id: null,
  agama: "ISLAM",
  status_perkawinan: "BELUM KAWIN",
  pekerjaan: "",
  kewarganegaraan: "WNI",
};

function formFromEktp(r: EktpRecord): EktpForm {
  return {
    nik: r.nik ?? "",
    nama: r.nama ?? "",
    tempat_lahir: r.tempat_lahir ?? "",
    tanggal_lahir: r.tanggal_lahir ? r.tanggal_lahir.slice(0, 10) : "",
    jenis_kelamin: r.jenis_kelamin ?? "LAKI-LAKI",
    alamat: r.alamat ?? "",
    rt: r.rt ?? "",
    rw: r.rw ?? "",
    wilayah_id: r.wilayah_id ?? null,
    agama: r.agama ?? "ISLAM",
    status_perkawinan: r.status_perkawinan ?? "BELUM KAWIN",
    pekerjaan: r.pekerjaan ?? "",
    kewarganegaraan: r.kewarganegaraan ?? "WNI",
  };
}

/**
 * Dialog tambah/edit e-KTP. Dipakai halaman master e-KTP dan pencarian e-KTP
 * pada form transaksi/pejabat.
 */
export function EktpFormDialog({
  open,
  onOpenChange,
  ektp = null,
  defaultWilayahId = null,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ektp?: EktpRecord | null;
  defaultWilayahId?: number | null;
  onSaved?: (record: EktpRecord) => void;
}) {
  const [scanLoading, setScanLoading] = useState(false);
  const [scanPreview, setScanPreview] = useState<string | null>(null);
  const scanInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<EktpForm>({
    resolver: zodResolver(ektpSchema),
    defaultValues: emptyForm,
  });

  // eslint-disable-next-line react-hooks/incompatible-library -- RHF watch() tidak dapat dimemoize React Compiler
  const nikValue = watch("nik");

  useEffect(() => {
    if (!open) return;
    reset(
      ektp
        ? formFromEktp(ektp)
        : { ...emptyForm, wilayah_id: defaultWilayahId ?? null }
    );
    setScanPreview(null);
  }, [open, ektp, defaultWilayahId, reset]);

  useEffect(() => {
    if (!open || nikValue?.length !== 16 || !/^\d{16}$/.test(nikValue)) {
      clearErrors("nik");
      return;
    }
    if (ektp && nikValue === ektp.nik) return;
    const t = setTimeout(async () => {
      const exists = await api.checkEktpNik(nikValue);
      if (exists) {
        setError("nik", { type: "manual", message: "NIK sudah terdaftar" });
      } else {
        clearErrors("nik");
      }
    }, 400);
    return () => clearTimeout(t);
  }, [nikValue, open, ektp, setError, clearErrors]);

  const handleScanFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("File harus berupa gambar (JPG/PNG)");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Ukuran file maksimal 10 MB");
      return;
    }
    setScanPreview(URL.createObjectURL(file));
    setScanLoading(true);
    try {
      const res = await api.scanEktp(file);
      const data = res.data ?? {};
      const fields = [
        "nik",
        "nama",
        "tempat_lahir",
        "tanggal_lahir",
        "jenis_kelamin",
        "alamat",
        "rt",
        "rw",
        "agama",
        "status_perkawinan",
        "pekerjaan",
        "kewarganegaraan",
      ] as const;
      let filled = 0;
      for (const field of fields) {
        const value = data[field];
        if (value !== undefined && value !== null && value !== "") {
          setValue(field, value as never, { shouldValidate: true, shouldDirty: true });
          filled += 1;
        }
      }
      if (typeof data.wilayah_id === "number") {
        setValue("wilayah_id", data.wilayah_id, {
          shouldValidate: true,
          shouldDirty: true,
        });
      } else if (data.desa) {
        // Fallback: cari wilayah di master berdasarkan nama desa/kecamatan hasil OCR.
        const normalize = (value?: string) =>
          (value ?? "")
            .toLowerCase()
            .replace(
              /^(kabupaten|kab\.?|kota|kecamatan|kec\.?|desa|kelurahan|kel\.?)\s+/,
              ""
            )
            .trim();
        try {
          const found = await api.listWilayah(String(data.desa), 1, 20);
          const targetDesa = normalize(String(data.desa));
          const targetKec = normalize(String(data.kecamatan ?? ""));
          const match =
            found.data.find(
              (w) =>
                normalize(w.desa) === targetDesa &&
                (!targetKec || normalize(w.kecamatan) === targetKec)
            ) ?? found.data.find((w) => normalize(w.desa) === targetDesa);
          if (match) {
            setValue("wilayah_id", match.id, {
              shouldValidate: true,
              shouldDirty: true,
            });
          } else {
            toast.info("Wilayah tidak ditemukan di master. Pilih wilayah manual.");
          }
        } catch {
          toast.info("Wilayah tidak ditemukan di master. Pilih wilayah manual.");
        }
      }
      if (filled > 0) {
        toast.success("Data e-KTP terisi otomatis, periksa sebelum menyimpan.");
      } else {
        toast.warning("Tidak ada field yang terbaca dari foto.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal scan e-KTP");
    } finally {
      setScanLoading(false);
    }
  };

  const handleSave = handleSubmit(async (values) => {
    try {
      const saved = ektp
        ? await api.updateEktp(ektp.id, values)
        : await api.createEktp(values);
      const full = saved.wilayah
        ? saved
        : ((await api.getEktp(saved.id)) ?? saved);
      toast.success(
        ektp ? "Data e-KTP diperbarui" : "Data e-KTP ditambahkan"
      );
      onOpenChange(false);
      onSaved?.(full);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menyimpan data");
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {ektp ? "Edit Data e-KTP" : "Tambah Data e-KTP"}
          </DialogTitle>
          <DialogDescription>
            Masukkan informasi sesuai identitas e-KTP.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSave} className="grid grid-cols-2 gap-4 py-2">
          {!ektp && (
            <div className="col-span-2 space-y-2 rounded-lg border border-dashed p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[12.5px] font-semibold">Scan Foto e-KTP</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    Upload foto e-KTP, form terisi otomatis sebelum disimpan.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={scanLoading}
                  onClick={() => scanInputRef.current?.click()}
                >
                  {scanLoading ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Upload className="size-3.5" />
                  )}
                  {scanLoading ? "Memproses..." : "Upload Foto"}
                </Button>
              </div>
              <input
                ref={scanInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleScanFile}
              />
              {scanPreview && (
                <div className="h-64 w-full overflow-hidden rounded-md border bg-muted sm:h-80">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={scanPreview}
                    alt="Preview foto e-KTP"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>
          )}
          <div className="col-span-2 space-y-1.5">
            <Label>NIK *</Label>
            <Input placeholder="16 digit NIK" {...register("nik")} aria-invalid={!!errors.nik} />
            {errors.nik && (
              <p className="text-[11.5px] text-destructive">{errors.nik.message}</p>
            )}
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>Nama Lengkap *</Label>
            <Input placeholder="Sesuai KTP" {...register("nama")} aria-invalid={!!errors.nama} />
            {errors.nama && (
              <p className="text-[11.5px] text-destructive">{errors.nama.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Tempat Lahir *</Label>
            <Input {...register("tempat_lahir")} aria-invalid={!!errors.tempat_lahir} />
            {errors.tempat_lahir && (
              <p className="text-[11.5px] text-destructive">{errors.tempat_lahir.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Tanggal Lahir *</Label>
            <Input
              type="date"
              {...register("tanggal_lahir")}
              aria-invalid={!!errors.tanggal_lahir}
            />
            {errors.tanggal_lahir && (
              <p className="text-[11.5px] text-destructive">{errors.tanggal_lahir.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Jenis Kelamin</Label>
            <Controller
              control={control}
              name="jenis_kelamin"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper" align="start">
                    <SelectItem value="LAKI-LAKI">LAKI-LAKI</SelectItem>
                    <SelectItem value="PEREMPUAN">PEREMPUAN</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Pekerjaan</Label>
            <Controller
              control={control}
              name="pekerjaan"
              render={({ field }) => (
                <PekerjaanSelect value={field.value} onChange={field.onChange} />
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Status Perkawinan</Label>
            <Controller
              control={control}
              name="status_perkawinan"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper" align="start">
                    <SelectItem value="BELUM KAWIN">BELUM KAWIN</SelectItem>
                    <SelectItem value="KAWIN">KAWIN</SelectItem>
                    <SelectItem value="CERAI HIDUP">CERAI HIDUP</SelectItem>
                    <SelectItem value="CERAI MATI">CERAI MATI</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Kewarganegaraan</Label>
            <Input {...register("kewarganegaraan")} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>Alamat *</Label>
            <Input {...register("alamat")} aria-invalid={!!errors.alamat} />
            {errors.alamat && (
              <p className="text-[11.5px] text-destructive">{errors.alamat.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>RT</Label>
            <Input {...register("rt")} />
          </div>
          <div className="space-y-1.5">
            <Label>RW</Label>
            <Input {...register("rw")} />
          </div>
          <div className="col-span-2 space-y-1.5">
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
          <DialogFooter className="col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                "Simpan Data"
              )}
            </Button>
          </DialogFooter>
        </form>
        <SavingOverlay show={isSubmitting} />
      </DialogContent>
    </Dialog>
  );
}
