import React, { useEffect, useState } from "react";
import api, { formatError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Plus, Printer, Trash2, Eye } from "lucide-react";

export default function Disposisi() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [surats, setSurats] = useState([]);
  const [bidangs, setBidangs] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    surat_masuk_id: "", isi_disposisi: "", tanggal_penyelesaian: "",
    bidang_ids: [], catatan: "",
  });

  const load = async () => {
    try {
      const [d, s, b] = await Promise.all([
        api.get("/disposisi"),
        api.get("/surat-masuk"),
        api.get("/bidang"),
      ]);
      setItems(d.data); setSurats(s.data); setBidangs(b.data);
    } catch (e) { toast.error(formatError(e)); }
  };
  useEffect(() => { load(); }, []);

  const canCreate = user?.role === "admin" || user?.role === "pimpinan";

  const openNew = () => {
    setForm({ surat_masuk_id: "", isi_disposisi: "", tanggal_penyelesaian: "", bidang_ids: [], catatan: "" });
    setOpen(true);
  };

  const submit = async () => {
    if (!form.surat_masuk_id) return toast.error("Pilih surat terlebih dahulu");
    try { await api.post("/disposisi", form); toast.success("Disposisi dibuat"); setOpen(false); load(); }
    catch (e) { toast.error(formatError(e)); }
  };

  const toggleBidang = (id) => {
    setForm((s) => ({ ...s, bidang_ids: s.bidang_ids.includes(id) ? s.bidang_ids.filter((x) => x !== id) : [...s.bidang_ids, id] }));
  };

  const del = async (id) => {
    if (!window.confirm("Hapus disposisi ini?")) return;
    try { await api.delete(`/disposisi/${id}`); load(); toast.success("Dihapus"); }
    catch (e) { toast.error(formatError(e)); }
  };

  const suratById = (id) => surats.find((s) => s.id === id);
  const bidangList = bidangs.filter((b) => b.tipe === "bidang");
  const timList = bidangs.filter((b) => b.tipe === "tim");

  return (
    <div className="space-y-4" data-testid="disposisi-page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-2xl font-bold text-slate-900">Disposisi Surat</h2>
          <p className="text-sm text-slate-500">Daftar disposisi surat masuk ke Bidang & Tim Kerja</p>
        </div>
        {canCreate && (
          <Button data-testid="btn-add-disposisi" className="bg-kemenag hover:bg-kemenag-dark" onClick={openNew}>
            <Plus className="w-4 h-4 mr-1" /> Buat Disposisi
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Tanggal</TableHead>
                <TableHead>Nomor Surat</TableHead>
                <TableHead>Perihal</TableHead>
                <TableHead>Isi Disposisi</TableHead>
                <TableHead>Diteruskan Kepada</TableHead>
                <TableHead>Oleh</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-slate-500">Belum ada disposisi</TableCell></TableRow>
              )}
              {items.map((d) => {
                const s = suratById(d.surat_masuk_id);
                const names = bidangs.filter((b) => d.bidang_ids?.includes(b.id)).map((b) => b.nama);
                return (
                  <TableRow key={d.id} className="hover:bg-slate-50" data-testid={`row-disp-${d.id}`}>
                    <TableCell>{d.created_at?.slice(0, 10)}</TableCell>
                    <TableCell className="font-medium">{s?.nomor_surat || "-"}</TableCell>
                    <TableCell className="max-w-[220px] truncate">{s?.perihal || "-"}</TableCell>
                    <TableCell className="max-w-[220px] truncate">{d.isi_disposisi}</TableCell>
                    <TableCell className="max-w-[200px]"><div className="text-xs text-slate-600 line-clamp-2">{names.join(", ") || "-"}</div></TableCell>
                    <TableCell className="text-xs">{d.created_by_name}</TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button size="sm" variant="ghost" data-testid={`btn-view-disp-${d.id}`} onClick={() => navigate(`/disposisi/${d.id}`)}>
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="ghost" data-testid={`btn-print-disp-${d.id}`} onClick={() => navigate(`/disposisi/${d.id}/print`)}>
                        <Printer className="w-4 h-4" />
                      </Button>
                      {user?.role === "admin" && (
                        <Button size="sm" variant="ghost" className="text-red-600" onClick={() => del(d.id)}><Trash2 className="w-4 h-4" /></Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-heading">Buat Disposisi</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Surat Masuk</Label>
              <Select value={form.surat_masuk_id} onValueChange={(v) => setForm({ ...form, surat_masuk_id: v })}>
                <SelectTrigger data-testid="select-surat"><SelectValue placeholder="Pilih surat masuk…" /></SelectTrigger>
                <SelectContent>
                  {surats.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.no_agenda} — {s.perihal?.slice(0, 60)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Isi Disposisi</Label>
              <Textarea data-testid="input-isi-disposisi" rows={3} value={form.isi_disposisi} onChange={(e) => setForm({ ...form, isi_disposisi: e.target.value })} />
            </div>
            <div>
              <Label>Tanggal Penyelesaian</Label>
              <Input type="date" value={form.tanggal_penyelesaian} onChange={(e) => setForm({ ...form, tanggal_penyelesaian: e.target.value })} />
            </div>

            <div>
              <Label className="text-slate-700 font-semibold">Diteruskan Kepada — Bidang</Label>
              <div className="grid grid-cols-2 gap-2 mt-2 p-3 border rounded-md bg-slate-50">
                {bidangList.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox checked={form.bidang_ids.includes(b.id)} onCheckedChange={() => toggleBidang(b.id)} data-testid={`chk-bidang-${b.id}`} />
                    <span>{b.nama}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-slate-700 font-semibold">Tim Kerja (Sekretariat)</Label>
              <div className="grid grid-cols-2 gap-2 mt-2 p-3 border rounded-md bg-slate-50">
                {timList.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox checked={form.bidang_ids.includes(b.id)} onCheckedChange={() => toggleBidang(b.id)} data-testid={`chk-tim-${b.id}`} />
                    <span>{b.nama}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <Label>Catatan Tambahan</Label>
              <Textarea rows={2} value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button data-testid="btn-save-disposisi" className="bg-kemenag hover:bg-kemenag-dark" onClick={submit}>Simpan Disposisi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
