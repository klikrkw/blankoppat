"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatEktpAddress, formatNumber } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SavingOverlay } from "@/components/saving-overlay";
import {
  ObyekFormDialog,
  type ObyekWithRelations,
} from "@/components/obyek-form-dialog";
import { EktpFormDialog } from "@/components/ektp-form-dialog";
import { cn } from "@/lib/utils";
import type { CustomField, CustomFieldGroup, EktpRecord, Item, JenisTransaksi, PihakRoleItem, SuratCollectionItem, Transaksi, Uraian, Pejabat } from "@/lib/types";

type EditTarget = Transaksi & { jenistransaksi?: { nama_jenistransaksi: string } };

interface PihakRoleEdit {
  role: string;
  sebutan: string;
  pihak_role_id?: number | null;
}

interface PihakEdit {
  id: string;
  roles: PihakRoleEdit[];
  ektp: EktpRecord[];
  parent: string | null;
}

interface ObyekOption {
  id: number;
  nomor_hak: string;
  atas_nama: string;
  nama_jenishak: string;
  luas_tanah: number;
  wilayah_id?: number | null;
  desa: string;
  kecamatan: string;
  kabupaten: string;
}

export function TransaksiEditDialog({
  target,
  open,
  onOpenChange,
  onSaved,
}: {
  target: EditTarget | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}) {
  const [jenisList, setJenisList] = useState<JenisTransaksi[]>([]);
  const [obyekList, setObyekList] = useState<ObyekOption[]>([]);
  const [obyekSearch, setObyekSearch] = useState("");
  const [selectedObyek, setSelectedObyek] = useState<ObyekOption | null>(null);
  const [obyekDialogOpen, setObyekDialogOpen] = useState(false);
  const [obyekEditData, setObyekEditData] = useState<ObyekWithRelations | null>(null);
  const [form, setForm] = useState({
    jenistransaksi_id: 0,
    nomor_transaksi: "",
    tanggal_transaksi: "",
    judul: "",
    keterangan: "",
    obyek_id: null as number | null,
  });
  const [pihak, setPihak] = useState<PihakEdit[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [draggingEktp, setDraggingEktp] = useState<{
    partyId: string;
    ektpId: number;
  } | null>(null);
  const [dragOverEktp, setDragOverEktp] = useState<number | null>(null);
  const [collection, setCollection] = useState<SuratCollectionItem[]>([]);
  const [selectedSurat, setSelectedSurat] = useState<string[]>([]);
  const [suratSearch, setSuratSearch] = useState("");
  const [ektpSearch, setEktpSearch] = useState("");
  const [ektpResults, setEktpResults] = useState<EktpRecord[]>([]);
  const [ektpActiveIndex, setEktpActiveIndex] = useState(-1);
  const [ektpAddOpen, setEktpAddOpen] = useState(false);
  const [editingEktp, setEditingEktp] = useState<EktpRecord | null>(null);
  const ektpListRef = useRef<HTMLDivElement | null>(null);
  const [ektpForPihak, setEktpForPihak] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [fieldGroups, setFieldGroups] = useState<
    (CustomFieldGroup & { fields: CustomField[] })[]
  >([]);
  const [customValues, setCustomValues] = useState<Record<string, unknown>>({});
  const [pihakRoles, setPihakRoles] = useState<PihakRoleItem[]>([]);
  const [sections, setSections] = useState<
    {
      item_id: number | null;
      uraian_id: number | null;
      pihak: string | null;
      detail: string;
      short_text: string;
    }[]
  >([]);
  const [itemList, setItemList] = useState<Item[]>([]);
  const [uraianList, setUraianList] = useState<Uraian[]>([]);
  const [pejabatResults, setPejabatResults] = useState<Pejabat[]>([]);
  const [selectedPejabat, setSelectedPejabat] = useState<Pejabat[]>([]);
  const [pejabatSearch, setPejabatSearch] = useState("");

  useEffect(() => {
    api.listJenistransaksi().then(setJenisList);
    api.listPihakRoles().then((rows) => setPihakRoles(rows.filter((r) => r.is_active)));
    api.listCustomFieldGroups().then((g) => {
      setFieldGroups(g as (CustomFieldGroup & { fields: CustomField[] })[]);
    });
    api.listItems("", 1, 1000).then((r) => setItemList(r.data));
    api.listUraian("", 1, 1000).then((r) => setUraianList(r.data));
  }, []);

  useEffect(() => {
    if (obyekSearch.trim()) {
      const t = setTimeout(() => {
        api.listObyek(obyekSearch, 1, 8).then((r) =>
          setObyekList(
            r.data.map((o) => ({
              id: o.id,
              nomor_hak: o.nomor_hak,
              atas_nama: o.atas_nama,
              nama_jenishak:
                (o as { jenishak?: { nama_jenishak?: string } }).jenishak
                  ?.nama_jenishak ?? "-",
              luas_tanah: o.luas_tanah,
              wilayah_id: o.wilayah_id,
              desa: o.wilayah?.desa ?? o.desa ?? "-",
              kecamatan: o.wilayah?.kecamatan ?? o.kecamatan ?? "-",
              kabupaten: o.wilayah?.kabupaten ?? o.kabupaten ?? "-",
            }))
          )
        );
      }, 250);
      return () => clearTimeout(t);
    }
  }, [obyekSearch]);

  useEffect(() => {
    if (!target || !open) return;
    api.getTransaksi(target.id).then((d) => {
      setForm({
        jenistransaksi_id: d.jenistransaksi_id,
        nomor_transaksi: d.nomor_transaksi,
        tanggal_transaksi: d.tanggal_transaksi ? d.tanggal_transaksi.slice(0, 10) : "",
        judul: d.judul,
        keterangan: d.keterangan,
        obyek_id: d.obyek_id,
      });
      if (d.obyek_id) {
        api.getObyek(d.obyek_id).then((o) => {
          if (o) {
            setSelectedObyek({
              id: o.id,
              nomor_hak: o.nomor_hak,
              atas_nama: o.atas_nama,
              nama_jenishak:
                (o as { jenishak?: { nama_jenishak?: string } }).jenishak
                  ?.nama_jenishak ?? "-",
              luas_tanah: o.luas_tanah,
              wilayah_id: o.wilayah_id,
              desa: o.wilayah?.desa ?? o.desa ?? "-",
              kecamatan: o.wilayah?.kecamatan ?? o.kecamatan ?? "-",
              kabupaten: o.wilayah?.kabupaten ?? o.kabupaten ?? "-",
            });
          }
        });
      } else {
        setSelectedObyek(null);
      }
      const grouped = new Map<string, PihakEdit>();
      const oldToDraft = new Map<string, string>();
      d.pihak.forEach((p, index) => {
        const key = p.ektp.map((e) => e.id).sort().join(",") || `empty-${index}`;
        const existing = grouped.get(key);
        const role = {
          role: p.role,
          sebutan: p.sebutan,
          pihak_role_id: p.pihak_role_id ?? pihakRoles.find((r) => r.role === p.role)?.id ?? null,
        };
        if (existing) {
          existing.roles.push(role);
          oldToDraft.set(p.id, existing.id);
        } else {
          const draftId = `p-${index}`;
          oldToDraft.set(p.id, draftId);
          grouped.set(key, { id: draftId, roles: [role], ektp: p.ektp, parent: p.parent_id ?? null });
        }
      });
      setPihak(
        Array.from(grouped.values()).map((x) => ({
          ...x,
          parent: x.parent ? oldToDraft.get(x.parent) ?? null : null,
        }))
      );
      setSelectedSurat(d.surat_ids);
      setSuratSearch("");
      setSections(
        (d.sections ?? []).map((sec) => ({
          item_id: sec.item_id,
          uraian_id: sec.uraian_id ?? null,
          pihak: sec.pihak_id ? oldToDraft.get(sec.pihak_id) ?? null : null,
          detail: sec.detail ?? "",
          short_text: sec.short_text ?? "",
        }))
      );
      setCustomValues((d.custom_fields as Record<string, unknown>) ?? {});
      setSelectedPejabat(d.pejabat ?? []);
      setPejabatSearch("");
      api.getSuratCollection(d.jenistransaksi_id).then(setCollection);
    });
  }, [target, open, pihakRoles]);

  useEffect(() => {
    if (ektpSearch.trim()) {
      const t = setTimeout(() => {
        api.listEktp(ektpSearch, 1, 6).then((r) => {
          setEktpResults(r.data);
          setEktpActiveIndex(-1);
        });
      }, 250);
      return () => clearTimeout(t);
    }
  }, [ektpSearch]);

  const objectWilayahId = selectedObyek?.wilayah_id ?? null;

  const filteredSurat = useMemo(() => {
    const q = suratSearch.trim().toLowerCase();
    if (!q) return collection;
    return collection.filter((s) =>
      `${s.nama_surat} ${s.template?.name ?? ""}`.toLowerCase().includes(q)
    );
  }, [collection, suratSearch]);

  const toObyekOption = (o: ObyekWithRelations): ObyekOption => ({
    id: o.id,
    nomor_hak: o.nomor_hak,
    atas_nama: o.atas_nama,
    nama_jenishak: o.jenishak?.nama_jenishak ?? "-",
    luas_tanah: o.luas_tanah,
    wilayah_id: o.wilayah_id ?? null,
    desa: o.wilayah?.desa ?? o.desa ?? "-",
    kecamatan: o.wilayah?.kecamatan ?? o.kecamatan ?? "-",
    kabupaten: o.wilayah?.kabupaten ?? o.kabupaten ?? "-",
  });

  const handleEditObyek = async () => {
    if (!selectedObyek) return;
    try {
      const full = await api.getObyek(selectedObyek.id);
      if (!full) {
        toast.error("Objek tanah tidak ditemukan");
        return;
      }
      setObyekEditData(full as ObyekWithRelations);
      setObyekDialogOpen(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal memuat objek tanah");
    }
  };

  useEffect(() => {
    if (!open) return;
    if (!objectWilayahId) return;
    const t = setTimeout(() => {
      api
        .listPejabat(pejabatSearch, 1, 50, objectWilayahId)
        .then((r) => setPejabatResults(r.data))
        .catch(() => setPejabatResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [pejabatSearch, open, objectWilayahId]);

  const changeJenis = (jenisId: number) => {
    setForm((f) => ({ ...f, jenistransaksi_id: jenisId }));
    api.getSuratCollection(jenisId).then(setCollection);
    setSelectedSurat([]);
  };

  const addEktp = (pihakId: string, e: EktpRecord) => {
    setPihak((p) =>
      p.map((x) =>
        x.id === pihakId && !x.ektp.some((y) => y.id === e.id) ? { ...x, ektp: [...x.ektp, e] } : x
      )
    );
    setEktpForPihak(null);
    setEktpActiveIndex(-1);
  };

  const copyNik = async (nik: string) => {
    try {
      await navigator.clipboard.writeText(nik);
      toast.success("NIK disalin", { description: nik });
    } catch {
      toast.error("Gagal menyalin NIK");
    }
  };

  const scrollEktpOptionIntoView = (index: number) => {
    requestAnimationFrame(() => {
      const el = ektpListRef.current?.querySelector<HTMLElement>(
        `[data-ektp-index="${index}"]`
      );
      el?.scrollIntoView({ block: "nearest" });
    });
  };

  const handleEktpKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    partyId: string
  ) => {
    if (!ektpResults.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = Math.min(ektpActiveIndex + 1, ektpResults.length - 1);
      setEktpActiveIndex(next);
      scrollEktpOptionIntoView(next);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.max(ektpActiveIndex - 1, 0);
      setEktpActiveIndex(next);
      scrollEktpOptionIntoView(next);
    } else if (e.key === "Enter") {
      const picked = ektpActiveIndex >= 0 ? ektpResults[ektpActiveIndex] : undefined;
      if (picked) {
        e.preventDefault();
        addEktp(partyId, picked);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setEktpForPihak(null);
      setEktpActiveIndex(-1);
    }
  };

  const partyLabel = (p: PihakEdit) =>
    `${p.roles.map((r) => r.role).join("/") || "Pihak"}${
      p.ektp[0] ? ` — ${p.ektp[0].nama}` : ""
    }`;

  const isPartyDescendant = (candidateId: string, partyId: string): boolean => {
    const seen = new Set<string>();
    let current = pihak.find((x) => x.id === candidateId);
    while (current?.parent) {
      if (current.parent === partyId) return true;
      if (seen.has(current.id)) break;
      seen.add(current.id);
      current = pihak.find((x) => x.id === current!.parent);
    }
    return false;
  };

  const firstRoleKey = (draftId: string) => {
    const draft = pihak.find((x) => x.id === draftId);
    return draft && draft.roles[0] ? `${draft.id}:0` : "";
  };

  const addSection = () =>
    setSections((list) => [
      ...list,
      { item_id: null, uraian_id: null, pihak: null, detail: "", short_text: "" },
    ]);

  const updateSection = (
    index: number,
    patch: Partial<{
      item_id: number | null;
      uraian_id: number | null;
      pihak: string | null;
      detail: string;
      short_text: string;
    }>
  ) =>
    setSections((list) => list.map((sec, i) => (i === index ? { ...sec, ...patch } : sec)));

  const handleSave = async () => {
    if (!target) return;
    if (!form.judul.trim() || !form.nomor_transaksi.trim()) {
      toast.error("Judul dan nomor transaksi wajib diisi");
      return;
    }
    setSaving(true);
    try {
      await api.updateTransaksi(target.id, {
        jenistransaksi_id: form.jenistransaksi_id,
        judul: form.judul,
        tanggal_transaksi: form.tanggal_transaksi,
        obyek_id: form.obyek_id,
        keterangan: form.keterangan,
        nomor_transaksi: form.nomor_transaksi,
        pihak: pihak
          .filter((p) => p.ektp.length > 0)
          .flatMap((p) => {
            const parentKey = p.parent ? firstRoleKey(p.parent) : "";
            return p.roles.map((r, ri) => ({
              role: r.role,
              sebutan: r.sebutan,
              pihak_role_id: r.pihak_role_id ?? undefined,
              ektp_ids: p.ektp.map((e) => e.id),
              key: `${p.id}:${ri}`,
              parent_key: parentKey,
            }));
          }),
        sections: sections
          .filter((sec) => sec.item_id)
          .map((sec) => ({
            item_id: sec.item_id as number,
            uraian_id: sec.uraian_id,
            pihak_key: sec.pihak ? `${sec.pihak}:0` : "",
            detail: sec.detail,
            short_text: sec.short_text,
          })),
        pejabat_ids: selectedPejabat.map((p) => p.id),
        surat_ids: selectedSurat,
        custom_fields: customValues,
      });
      toast.success("Transaksi diperbarui");
      onOpenChange(false);
      onSaved();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal memperbarui transaksi");
    } finally {
      setSaving(false);
    }
  };

  const requestReorder = (fromId: string, toId: string) => {
    setDraggingId(null);
    setDragOverId(null);
    if (!fromId || !toId || fromId === toId) return;
    setPihak((list) => {
      const fromIndex = list.findIndex((x) => x.id === fromId);
      const toIndex = list.findIndex((x) => x.id === toId);
      if (fromIndex < 0 || toIndex < 0) return list;
      const next = [...list];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const moveParty = (index: number, delta: number) => {
    setPihak((list) => {
      const target = index + delta;
      if (target < 0 || target >= list.length) return list;
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const requestEktpReorder = (partyId: string, fromId: number, toId: number) => {
    setDraggingEktp(null);
    setDragOverEktp(null);
    if (!fromId || !toId || fromId === toId) return;
    setPihak((list) =>
      list.map((party) => {
        if (party.id !== partyId) return party;
        const fromIndex = party.ektp.findIndex((e) => e.id === fromId);
        const toIndex = party.ektp.findIndex((e) => e.id === toId);
        if (fromIndex < 0 || toIndex < 0) return party;
        const items = [...party.ektp];
        const [moved] = items.splice(fromIndex, 1);
        items.splice(toIndex, 0, moved);
        return { ...party, ektp: items };
      })
    );
  };

  const moveEktp = (partyId: string, index: number, delta: number) => {
    setPihak((list) =>
      list.map((party) => {
        if (party.id !== partyId) return party;
        const target = index + delta;
        if (target < 0 || target >= party.ektp.length) return party;
        const items = [...party.ektp];
        [items[index], items[target]] = [items[target], items[index]];
        return { ...party, ektp: items };
      })
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Transaksi</DialogTitle>
          <DialogDescription>Perbarui data transaksi, pihak, dan surat.</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-col py-2">
          <Tabs defaultValue="data" className="flex min-h-0 flex-1 flex-col">
            <TabsList className="mb-3 flex shrink-0 flex-wrap">
              <TabsTrigger value="data">Data</TabsTrigger>
              <TabsTrigger value="pihak">Pihak</TabsTrigger>
              <TabsTrigger value="pejabat">Pejabat</TabsTrigger>
              <TabsTrigger value="sections">Sections</TabsTrigger>
              <TabsTrigger value="custom">Custom Field</TabsTrigger>
              <TabsTrigger value="surat">Surat</TabsTrigger>
            </TabsList>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <TabsContent value="data" className="mt-0">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Jenis Transaksi</Label>
              <Select
                value={String(form.jenistransaksi_id)}
                onValueChange={(v) => changeJenis(Number(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {jenisList.map((j) => (
                    <SelectItem key={j.id} value={String(j.id)}>
                      {j.nama_jenistransaksi}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Tanggal Transaksi</Label>
              <Input
                type="date"
                value={form.tanggal_transaksi}
                onChange={(e) => setForm({ ...form, tanggal_transaksi: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Nomor Transaksi *</Label>
              <Input
                value={form.nomor_transaksi}
                onChange={(e) => setForm({ ...form, nomor_transaksi: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Objek Tanah</Label>
              {selectedObyek ? (
                <div className="flex items-start justify-between gap-3 rounded-md border bg-muted/40 px-3 py-2 text-[12.5px]">
                  <div className="min-w-0">
                    <p>
                      No. {selectedObyek.nomor_hak} — a.n. {selectedObyek.atas_nama}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                      {selectedObyek.nama_jenishak} · Luas{" "}
                      {formatNumber(selectedObyek.luas_tanah)} m² · Desa{" "}
                      {selectedObyek.desa} · Kec. {selectedObyek.kecamatan} ·{" "}
                      {selectedObyek.kabupaten}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      className="text-muted-foreground transition-colors hover:text-primary"
                      onClick={handleEditObyek}
                      title="Ubah objek tanah"
                      aria-label="Ubah objek tanah"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      className="text-muted-foreground transition-colors hover:text-destructive"
                      onClick={() => {
                        setSelectedObyek(null);
                        setForm((f) => ({ ...f, obyek_id: null }));
                      }}
                      title="Kosongkan objek"
                      aria-label="Kosongkan objek"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={obyekSearch}
                      onChange={(e) => setObyekSearch(e.target.value)}
                      placeholder="Cari nomor hak..."
                      className="pl-8"
                    />
                  </div>
                  {obyekList.length > 0 && (
                    <div className="mt-1 max-h-36 space-y-1 overflow-y-auto rounded-md border p-1">
                      {obyekList.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => {
                            setForm((f) => ({ ...f, obyek_id: o.id }));
                            setSelectedObyek(o);
                            setSelectedPejabat([]);
                            setPejabatResults([]);
                            setObyekList([]);
                            setObyekSearch("");
                          }}
                          className="w-full rounded px-2 py-1 text-left text-[12px] hover:bg-muted"
                        >
                          <span className="block">
                            No. {o.nomor_hak} — a.n. {o.atas_nama}
                          </span>
                          <span className="block text-[11px] text-muted-foreground">
                            {o.nama_jenishak} · Luas{" "}
                            {formatNumber(o.luas_tanah)} m² · Desa {o.desa} ·
                            Kec. {o.kecamatan} · {o.kabupaten}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Judul Transaksi *</Label>
              <Input value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Keterangan</Label>
              <Input value={form.keterangan} onChange={(e) => setForm({ ...form, keterangan: e.target.value })} />
            </div>
          </div>
            </TabsContent>
            <TabsContent value="pihak" className="mt-0">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] font-semibold tracking-wider text-muted-foreground uppercase">Pihak</p>
              <p className="text-[10.5px] text-muted-foreground">
                Geser ikon <GripVertical className="inline size-3 align-text-bottom" /> atau
                gunakan tombol ▲▼ untuk mengubah urutan. Urutan tersimpan saat
                Simpan Perubahan ditekan.
              </p>
            </div>
            {pihak.map((p, index) => (
              <div
                key={p.id}
                data-party-card
                onDragOver={(e) => {
                  if (!draggingId) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverId !== p.id) setDragOverId(p.id);
                }}
                onDragLeave={() =>
                  setDragOverId((current) => (current === p.id ? null : current))
                }
                onDrop={(e) => {
                  e.preventDefault();
                  const fromId =
                    e.dataTransfer.getData("text/plain") || draggingId || "";
                  requestReorder(fromId, p.id);
                }}
                className={cn(
                  "rounded-lg border p-3 transition-colors",
                  dragOverId === p.id && draggingId !== p.id
                    ? "border-primary ring-2 ring-primary/20"
                    : "",
                  draggingId === p.id ? "opacity-60" : ""
                )}
              >
                <div className="flex items-center gap-2">
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      draggable
                      className="flex size-7 shrink-0 cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing"
                      aria-label="Geser untuk mengubah urutan pihak"
                      title="Geser untuk mengubah urutan"
                      onDragStart={(ev) => {
                        ev.dataTransfer.effectAllowed = "move";
                        ev.dataTransfer.setData("text/plain", p.id);
                        setDraggingId(p.id);
                        const card = (ev.currentTarget as HTMLElement).closest(
                          "[data-party-card]"
                        );
                        if (card) {
                          ev.dataTransfer.setDragImage(card as Element, 24, 24);
                        }
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverId(null);
                      }}
                    >
                      <GripVertical className="size-4" />
                    </button>
                    <div className="flex flex-col">
                      <button
                        type="button"
                        className="flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label="Naikkan urutan pihak"
                        title="Naikkan"
                        disabled={index === 0}
                        onClick={() => moveParty(index, -1)}
                      >
                        <ChevronUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        className="flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label="Turunkan urutan pihak"
                        title="Turunkan"
                        disabled={index === pihak.length - 1}
                        onClick={() => moveParty(index, 1)}
                      >
                        <ChevronDown className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-wrap items-center gap-1.5">
                    {p.roles.map((roleItem, roleIndex) => (
                      <div key={`${p.id}-${roleIndex}`} className="flex h-8 items-center gap-1 rounded-md border px-1.5">
                        <Select
                          value={roleItem.role}
                          onValueChange={(v) => {
                            const r = pihakRoles.find((x) => x.role === v);
                            setPihak((list) =>
                              list.map((x) =>
                                x.id === p.id
                                  ? { ...x, roles: x.roles.map((item, ri) => ri === roleIndex ? { role: v, pihak_role_id: r?.id ?? null, sebutan: r?.sebutan ?? item.sebutan } : item) }
                                  : x
                              )
                            );
                          }}
                        >
                          <SelectTrigger
                            className="h-7 w-auto min-w-32 border-0 px-1 text-[12px] shadow-none"
                            aria-label={roleItem.sebutan || roleItem.role}
                          >
                            <span className="truncate">
                              {roleItem.sebutan || roleItem.role}
                            </span>
                          </SelectTrigger>
                          <SelectContent position="popper" align="start">
                            {pihakRoles.map((r) => (
                              <SelectItem key={r.id} value={r.role}>
                                {r.role} — {r.sebutan}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {p.roles.length > 1 && (
                          <button
                            type="button"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              setPihak((list) =>
                                list.map((x) => x.id === p.id ? { ...x, roles: x.roles.filter((_, ri) => ri !== roleIndex) } : x)
                              )
                            }
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8"
                      onClick={() =>
                        setPihak((list) => list.map((x) => x.id === p.id ? { ...x, roles: [...x.roles, { role: "SAKSI", sebutan: "SAKSI" }] } : x))
                      }
                    >
                      <Plus className="size-3.5" /> Peran
                    </Button>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEktpForPihak(ektpForPihak === p.id ? null : p.id);
                        setEktpActiveIndex(-1);
                      }}
                    >
                      <Plus className="size-3.5" /> Pilih e-KTP
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 text-destructive"
                      onClick={() =>
                        setPihak((list) =>
                          list
                            .filter((x) => x.id !== p.id)
                            .map((x) => (x.parent === p.id ? { ...x, parent: null } : x))
                        )
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
                <div className="mt-2 max-w-sm space-y-1.5">
                  <Label className="text-[11.5px]">Induk Pihak (parent)</Label>
                  <Select
                    value={p.parent ?? "none"}
                    onValueChange={(v) =>
                      setPihak((list) =>
                        list.map((x) =>
                          x.id === p.id ? { ...x, parent: v === "none" ? null : v } : x
                        )
                      )
                    }
                  >
                    <SelectTrigger className="h-8 text-[12px]">
                      <SelectValue placeholder="Tanpa induk" />
                    </SelectTrigger>
                    <SelectContent position="popper" align="start">
                      <SelectItem value="none">Tanpa induk</SelectItem>
                      {pihak
                        .filter(
                          (x) =>
                            x.id !== p.id &&
                            x.ektp.length > 0 &&
                            !isPartyDescendant(x.id, p.id)
                        )
                        .map((x) => (
                          <SelectItem key={x.id} value={x.id}>
                            {partyLabel(x)}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[10.5px] text-muted-foreground">
                    Template: {`{{parent}}`} dan {`{{children}}`}.
                  </p>
                </div>

                {p.ektp.length > 0 && (
                  <TooltipProvider delayDuration={150}>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p.ektp.map((e, eIndex) => (
                        <Tooltip key={e.id}>
                          <TooltipTrigger asChild>
                            <span
                              data-ektp-chip
                              className={cn(
                                "inline-flex cursor-help items-center gap-1 rounded-full bg-secondary px-1 py-0.5 text-xs font-medium whitespace-nowrap text-secondary-foreground",
                                dragOverEktp === e.id &&
                                  draggingEktp?.ektpId !== e.id
                                  ? "ring-2 ring-primary/30"
                                  : "",
                                draggingEktp?.ektpId === e.id ? "opacity-60" : ""
                              )}
                              onDragOver={(ev) => {
                                if (!draggingEktp || draggingEktp.partyId !== p.id) {
                                  return;
                                }
                                ev.preventDefault();
                                ev.dataTransfer.dropEffect = "move";
                                if (dragOverEktp !== e.id) setDragOverEktp(e.id);
                              }}
                              onDragLeave={() =>
                                setDragOverEktp((current) =>
                                  current === e.id ? null : current
                                )
                              }
                              onDrop={(ev) => {
                                ev.preventDefault();
                                const fromId =
                                  Number(ev.dataTransfer.getData("text/plain")) ||
                                  draggingEktp?.ektpId ||
                                  0;
                                requestEktpReorder(p.id, fromId, e.id);
                              }}
                            >
                              <button
                                type="button"
                                draggable
                                className="cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
                                aria-label={`Geser ${e.nama}`}
                                title="Geser untuk mengubah urutan e-KTP"
                                onDragStart={(ev) => {
                                  ev.dataTransfer.effectAllowed = "move";
                                  ev.dataTransfer.setData("text/plain", String(e.id));
                                  setDraggingEktp({ partyId: p.id, ektpId: e.id });
                                  const chip = (ev.currentTarget as HTMLElement).closest(
                                    "[data-ektp-chip]"
                                  );
                                  if (chip) {
                                    ev.dataTransfer.setDragImage(chip as Element, 12, 12);
                                  }
                                }}
                                onDragEnd={() => {
                                  setDraggingEktp(null);
                                  setDragOverEktp(null);
                                }}
                              >
                                <GripVertical className="size-3" />
                              </button>
                              {e.nama}
                              <span className="flex flex-col">
                                <button
                                  type="button"
                                  className="flex h-2.5 items-center justify-center rounded text-muted-foreground hover:text-foreground disabled:opacity-30"
                                  aria-label={`Naikkan ${e.nama}`}
                                  title="Naikkan"
                                  disabled={eIndex === 0}
                                  onClick={() => moveEktp(p.id, eIndex, -1)}
                                >
                                  <ChevronUp className="size-2.5" />
                                </button>
                                <button
                                  type="button"
                                  className="flex h-2.5 items-center justify-center rounded text-muted-foreground hover:text-foreground disabled:opacity-30"
                                  aria-label={`Turunkan ${e.nama}`}
                                  title="Turunkan"
                                  disabled={eIndex === p.ektp.length - 1}
                                  onClick={() => moveEktp(p.id, eIndex, 1)}
                                >
                                  <ChevronDown className="size-2.5" />
                                </button>
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setPihak((list) =>
                                    list.map((x) =>
                                      x.id === p.id
                                        ? {
                                            ...x,
                                            ektp: x.ektp.filter((y) => y.id !== e.id),
                                          }
                                        : x
                                    )
                                  )
                                }
                                className="text-muted-foreground hover:text-destructive"
                                aria-label={`Hapus ${e.nama}`}
                              >
                                <Trash2 className="size-3" />
                              </button>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-[280px]">
                            <div className="grid gap-0.5 text-left text-[11.5px] leading-relaxed">
                              <p className="text-[12px] font-semibold">{e.nama}</p>
                              <p>
                                <span className="opacity-70">NIK</span>{" "}
                                <button
                                  type="button"
                                  onClick={() => copyNik(e.nik || "")}
                                  className="inline-flex items-center gap-1 font-mono underline-offset-2 hover:underline"
                                  title="Klik untuk menyalin NIK"
                                >
                                  {e.nik || "-"}
                                  <Copy className="size-3 opacity-70" />
                                </button>
                              </p>
                              <p className="opacity-90">{formatEktpAddress(e)}</p>
                              <button
                                type="button"
                                onClick={() => setEditingEktp(e)}
                                className="mt-1 inline-flex w-fit items-center gap-1 text-[11px] font-medium underline-offset-2 hover:underline"
                              >
                                <Pencil className="size-3" /> Edit e-KTP
                              </button>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>
                  </TooltipProvider>
                )}
                {ektpForPihak === p.id && (
                  <div className="mt-2 rounded-md border bg-muted/40 p-2">
                    <div className="relative">
                      <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={ektpSearch}
                        onChange={(e) => {
                          setEktpSearch(e.target.value);
                          setEktpActiveIndex(-1);
                        }}
                        onKeyDown={(e) => handleEktpKeyDown(e, p.id)}
                        placeholder="Cari NIK / nama..."
                        className="h-8 pr-14 pl-8 text-[12.5px]"
                      />
                      <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-0.5">
                        {ektpSearch && (
                          <button
                            type="button"
                            onClick={() => {
                              setEktpSearch("");
                              setEktpResults([]);
                              setEktpActiveIndex(-1);
                            }}
                            className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            aria-label="Hapus pencarian e-KTP"
                            title="Hapus pencarian"
                          >
                            <X className="size-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEktpAddOpen(true)}
                          className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          aria-label="Tambah e-KTP baru"
                          title="Tambah e-KTP baru"
                        >
                          <Plus className="size-4" />
                        </button>
                      </div>
                    </div>
                    <div
                      ref={ektpListRef}
                      className="mt-1.5 max-h-40 space-y-1 overflow-y-auto"
                    >
                      {ektpResults.map((e, index) => (
                        <button
                          type="button"
                          key={e.id}
                          data-ektp-index={index}
                          onClick={() => addEktp(p.id, e)}
                          onMouseEnter={() => setEktpActiveIndex(index)}
                          className={cn(
                            "flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-accent",
                            index === ektpActiveIndex ? "bg-accent" : ""
                          )}
                        >
                          <span>
                            <span className="block text-[12.5px] font-medium">{e.nama}</span>
                            <span className="block text-[11px] text-muted-foreground">
                              NIK {e.nik}
                            </span>
                            <span className="block text-[11px] text-muted-foreground">
                              {formatEktpAddress(e)}
                            </span>
                          </span>
                          {p.ektp.some((x) => x.id === e.id) ? (
                            <span className="text-primary">✓</span>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPihak((p) => [...p, { id: `p-${Date.now()}`, roles: [{ role: "SAKSI", sebutan: "SAKSI" }], ektp: [], parent: null }])}
            >
              <Plus className="size-3.5" /> Tambah Pihak
            </Button>
          </div>
            </TabsContent>
            <TabsContent value="pejabat" className="mt-0 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[12px] text-muted-foreground">
                  Cari dan pilih pejabat dari master data. Bisa lebih dari satu.
                </p>
                <a
                  href="/data/pejabat"
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 text-[12px] font-medium text-primary underline"
                >
                  Kelola Pejabat
                </a>
              </div>

              <div className="relative">
                <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={pejabatSearch}
                  onChange={(e) => setPejabatSearch(e.target.value)}
                  placeholder="Cari nama, NIK, jabatan, atau wilayah..."
                  className="h-8 pl-8 text-[12.5px]"
                />
              </div>

              {selectedPejabat.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Pejabat terpilih
                  </p>
                  {selectedPejabat.map((row) => (
                    <div
                      key={row.id}
                      className="flex items-center gap-3 rounded-lg border bg-muted/30 p-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-semibold">{row.nama}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {row.nama_jabatan || "-"} ·{" "}
                          {row.role_name === "kepala_desa"
                            ? "Kepala Desa"
                            : "Perangkat Desa"}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive"
                        onClick={() =>
                          setSelectedPejabat((list) =>
                            list.filter((item) => item.id !== row.id)
                          )
                        }
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <p className="text-[10.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Hasil pencarian
                </p>
                {pejabatResults.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">
                    Pejabat tidak ditemukan.
                  </p>
                ) : (
                  pejabatResults.map((row) => {
                    const checked = selectedPejabat.some((x) => x.id === row.id);
                    return (
                      <label
                        key={row.id}
                        className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/40"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) =>
                            setSelectedPejabat((list) =>
                              v
                                ? list.some((x) => x.id === row.id)
                                  ? list
                                  : [...list, row]
                                : list.filter((x) => x.id !== row.id)
                            )
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[12.5px] font-semibold">{row.nama}</p>
                          <p className="font-mono text-[10.5px] text-muted-foreground">
                            {row.nik}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                            {row.nama_jabatan || "-"} ·{" "}
                            {row.role_name === "kepala_desa"
                              ? "Kepala Desa"
                              : "Perangkat Desa"}
                            {row.wilayah
                              ? ` · ${row.wilayah.desa}, ${row.wilayah.kecamatan}`
                              : ""}
                          </p>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </TabsContent>
            <TabsContent value="sections" className="mt-0 space-y-3">
              {sections.length === 0 && (
                <p className="text-[12.5px] text-muted-foreground">
                  Belum ada section. Tambahkan section lalu pilih item dan uraian.
                </p>
              )}
              {sections.map((sec, index) => (
                <div key={index} className="space-y-3 rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-semibold">Section {index + 1}</p>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 text-destructive"
                      onClick={() => setSections((list) => list.filter((_, i) => i !== index))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Item</Label>
                      <Select
                        value={sec.item_id ? String(sec.item_id) : ""}
                        onValueChange={(v) => updateSection(index, { item_id: Number(v) })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih item" />
                        </SelectTrigger>
                        <SelectContent>
                          {itemList.map((item) => (
                            <SelectItem key={item.id} value={String(item.id)}>
                              {item.nama_item}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Uraian</Label>
                      <Select
                        value={sec.uraian_id ? String(sec.uraian_id) : ""}
                        onValueChange={(v) => {
                          const selected = uraianList.find((u) => u.id === Number(v));
                          updateSection(index, {
                            uraian_id: selected?.id ?? null,
                            detail: selected?.isi_uraian ?? sec.detail,
                            short_text: selected?.isi_singkat ?? "",
                          });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih uraian" />
                        </SelectTrigger>
                        <SelectContent>
                          {uraianList.map((u) => (
                            <SelectItem key={u.id} value={String(u.id)}>
                              {u.nama_uraian}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Pihak (untuk section per pihak)</Label>
                    <Select
                      value={sec.pihak ?? "none"}
                      onValueChange={(v) =>
                        updateSection(index, { pihak: v === "none" ? null : v })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Tanpa pihak (umum)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Tanpa pihak (umum)</SelectItem>
                        {pihak
                          .filter((x) => x.ektp.length > 0)
                          .map((x) => (
                            <SelectItem key={x.id} value={x.id}>
                              {partyLabel(x)}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[11px] text-muted-foreground">
                      Dipanggil: {`{{section('Nama Item', 'ROLE')}}`} atau{" "}
                      {`{{section('Nama Item', p)}}`}.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Short Text</Label>
                    <Textarea
                      rows={2}
                      value={sec.short_text}
                      onChange={(e) => updateSection(index, { short_text: e.target.value })}
                      placeholder="Terisi otomatis dari isi singkat uraian, dapat diedit"
                      className="text-[12.5px] leading-relaxed"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Dipakai di template lewat {`{{section_short('Nama Item')}}`}.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Detail</Label>
                    <Textarea
                      rows={3}
                      value={sec.detail}
                      onChange={(e) => updateSection(index, { detail: e.target.value })}
                      placeholder="Detail section (otomatis dari uraian, dapat diedit)"
                      className="text-[12.5px] leading-relaxed"
                    />
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span>Sisipkan simbol:</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 text-[11px]"
                        onClick={() => updateSection(index, { detail: `${sec.detail}\\n` })}
                      >
                        Enter (\n)
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 text-[11px]"
                        onClick={() => updateSection(index, { detail: `${sec.detail}\\t` })}
                      >
                        Tab (\t)
                      </Button>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      \n menjadi baris baru (Enter) dan \t menjadi tab di dokumen Word.
                    </p>
                  </div>
                </div>
              ))}
              <Button type="button" size="sm" variant="outline" onClick={addSection}>
                <Plus className="size-3.5" /> Tambah Section
              </Button>
            </TabsContent>
            <TabsContent value="custom" className="mt-0">
          <div className="space-y-2">
            <p className="text-[12px] font-semibold tracking-wider text-muted-foreground uppercase">Custom Field</p>
            {fieldGroups.map((g) => {
              const fields = g.fields?.filter((f) => f.display) ?? [];
              if (fields.length === 0) return null;
              return (
                <div key={g.id} className="grid grid-cols-2 gap-3 rounded-lg border p-3">
                  {fields.map((f) => {
                    const value = customValues[f.name] ?? f.default_value ?? "";
                    if (f.data_type === "textarea") {
                      return (
                        <div key={f.id} className="col-span-2 space-y-1.5">
                          <Label>{f.field_title}</Label>
                          <Textarea
                            rows={2}
                            value={String(value ?? "")}
                            onChange={(e) =>
                              setCustomValues((c) => ({ ...c, [f.name]: e.target.value }))
                            }
                          />
                        </div>
                      );
                    }
                    if (f.data_type === "multiselect") {
                      const options = f.options ?? [];
                      const selected: string[] = Array.isArray(value) ? (value as string[]) : [];
                      const toggle = (option: string) =>
                        setCustomValues((c) => ({
                          ...c,
                          [f.name]: selected.includes(option)
                            ? selected.filter((item) => item !== option)
                            : [...selected, option],
                        }));
                      return (
                        <div key={f.id} className="col-span-2 space-y-1.5">
                          <Label>{f.field_title}</Label>
                          <div className="flex flex-wrap gap-2">
                            {options.map((o) => (
                              <label
                                key={o.value}
                                className="flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-[12.5px]"
                              >
                                <Checkbox
                                  checked={selected.includes(o.value)}
                                  onCheckedChange={() => toggle(o.value)}
                                />
                                {o.label}
                              </label>
                            ))}
                          </div>
                          {options.length === 0 && (
                            <p className="text-[11.5px] text-muted-foreground">
                              Belum ada opsi untuk field ini.
                            </p>
                          )}
                        </div>
                      );
                    }
                    if (f.data_type === "list" || f.data_type === "list_from_database") {
                      return (
                        <div key={f.id} className="space-y-1.5">
                          <Label>{f.field_title}</Label>
                          <Select
                            value={String(value ?? "")}
                            onValueChange={(v) =>
                              setCustomValues((c) => ({ ...c, [f.name]: v }))
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(f.options ?? []).map((o) => (
                                <SelectItem key={o.value} value={o.value}>
                                  {o.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      );
                    }
                    const isNumber = f.data_type === "number";
                    const isDate = f.data_type === "date" || f.data_type === "datetime";
                    return (
                      <div key={f.id} className="space-y-1.5">
                        <Label>
                          {f.field_title} {f.required && <span className="text-destructive">*</span>}
                        </Label>
                        <Input
                          type={isDate ? "date" : isNumber ? "number" : "text"}
                          value={String(value ?? "")}
                          onChange={(e) =>
                            setCustomValues((c) => ({
                              ...c,
                              [f.name]:
                                isNumber && e.target.value !== ""
                                  ? Number(e.target.value)
                                  : e.target.value,
                            }))
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
            </TabsContent>
            <TabsContent value="surat" className="mt-0">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] font-semibold tracking-wider text-muted-foreground uppercase">Surat</p>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                {selectedSurat.length} dipilih dari {collection.length}
              </span>
            </div>
            <div className="relative">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={suratSearch}
                onChange={(e) => setSuratSearch(e.target.value)}
                placeholder="Cari nama surat atau template..."
                className="pr-9 pl-9"
              />
              {suratSearch && (
                <button
                  type="button"
                  onClick={() => setSuratSearch("")}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label="Hapus pencarian surat"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            {collection.length === 0 && (
              <p className="text-[12.5px] text-muted-foreground">Belum ada surat pada jenis transaksi ini.</p>
            )}
            {collection.length > 0 && filteredSurat.length === 0 && (
              <div className="rounded-lg border border-dashed px-4 py-8 text-center">
                <Search className="mx-auto size-5 text-muted-foreground" />
                <p className="mt-2 text-[12.5px] font-medium">Surat tidak ditemukan</p>
                <p className="text-[11.5px] text-muted-foreground">
                  Tidak ada surat yang cocok dengan “{suratSearch.trim()}”.
                </p>
              </div>
            )}
            {filteredSurat.map((s) => {
              const checked = selectedSurat.includes(s.id);
              return (
                <label
                  key={s.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 transition-colors hover:bg-muted/50",
                    checked ? "border-primary/50 bg-primary/5" : ""
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(c) =>
                      setSelectedSurat((sel) =>
                        c ? [...sel, s.id] : sel.filter((x) => x !== s.id)
                      )
                    }
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium">{s.nama_surat}</p>
                    <p className="truncate text-[11.5px] text-muted-foreground">Template: {s.template?.name ?? "-"}</p>
                  </div>
                </label>
              );
            })}
          </div>
            </TabsContent>
            </div>
          </Tabs>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Batal
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              "Simpan Perubahan"
            )}
          </Button>
        </DialogFooter>

        <SavingOverlay
          show={saving}
          description="Mohon tunggu, data transaksi sedang diperbarui"
        />

        <ObyekFormDialog
          open={obyekDialogOpen}
          onOpenChange={setObyekDialogOpen}
          obyek={obyekEditData}
          onSaved={(saved) => {
            api.getObyek(saved.id).then((full) => {
              if (!full) return;
              const opt = toObyekOption(full as ObyekWithRelations);
              setSelectedObyek(opt);
              setForm((f) => ({ ...f, obyek_id: opt.id }));
              setObyekList((list) =>
                list.map((x) => (x.id === opt.id ? opt : x))
              );
            });
          }}
        />

        <EktpFormDialog
          open={ektpAddOpen}
          onOpenChange={setEktpAddOpen}
          defaultWilayahId={selectedObyek?.wilayah_id ?? null}
          onSaved={(record) => {
            if (ektpForPihak) addEktp(ektpForPihak, record);
          }}
        />

        <EktpFormDialog
          open={editingEktp !== null}
          onOpenChange={(o) => {
            if (!o) setEditingEktp(null);
          }}
          ektp={editingEktp}
          onSaved={(record) => {
            setPihak((list) =>
              list.map((party) => ({
                ...party,
                ektp: party.ektp.map((x) => (x.id === record.id ? record : x)),
              }))
            );
            setEditingEktp(null);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
