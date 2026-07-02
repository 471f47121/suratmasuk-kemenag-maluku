import React, { useEffect, useState } from "react";
import api, { formatError, API_BASE } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Search, Trash2, Pencil, Paperclip, ExternalLink, FileText } from "lucide-react";

const empty = {
  nomor_surat: "", tanggal_surat: new Date().toISOString().slice(0, 10),
  asal_surat: "", perihal: "", isi_ringkas: "",
  kode_klasifikasi: "", indeks_berkas: "", sifat: "Biasa", file_id: null,
};

export default function SuratMasuk() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");

  const load = async () => {
    try { const { data } = await api.get("/surat-masuk"); setItems(data); }
    catch (e) { toast.error(formatError(e)); }
  };
  useEffect(() => { load(); }, []);

  const openNew = () => { setForm(empty); setEditing(null); setFileName(""); setOpen(true); };
  const openEdit = (s) => { setForm({ ...empty, ...s }); setEditing(s.id); setFileName(""); setOpen(true); };

  const handleFile = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    setUploading(true);
    try {
      const fd = new FormData(); fd.append("file", f);
      const { data } = await api.post("/files/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setForm((s) => ({ ...s, file_id: data.id }));
      setFileName(f.name);
      toast.success("File terunggah");
    } catch (e) { toast.error(formatError(e)); }
    finally { setUploading(false); }
  };

  const submit = async () => {
    try {
      if (editing) { await api.put(`/surat-masuk/${editing}`, form); toast.success("Surat diperbarui"); }
      else { await api.post("/surat-masuk", form); toast.success("Surat masuk ditambahkan"); }
      setOpen(false); load();
    } catch (e) { toast.error(formatError(e)); }
  };

  const del = async (id) => {
    if (!window.confirm("Hapus surat ini?")) return;
    try { await api.delete(`/surat-masuk/${id}`); toast.success("Surat dihapus"); load(); }
    catch (e) { toast.error(formatError(e)); }
  };

  const filtered = items.filter((s) => {
    const t = q.toLowerCase();
    return !t || s.perihal?.toLowerCase().includes(t) || s.asal_surat?.toLowerCase().includes(t) || s.nomor_surat?.toLowerCase().includes(t);
  });

  const token = localStorage.getItem("access_token");

  return (
    <div className="space-y-4" data-testid="surat-masuk-page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-2xl font-bold text-slate-900">Surat Masuk</h2>
          <p className="text-sm text-slate-500">Daftar seluruh surat masuk yang tercatat</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input data-testid="search-surat-masuk" placeholder="Cari perihal/nomor/asal…"
              value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 w-64" />
          </div>
          <Button data-testid="btn-add-surat-masuk" className="bg-kemenag hover:bg-kemenag-dark" onClick={openNew}>
            <Plus className="w-4 h-4 mr-1" /> Tambah Surat
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>No. Agenda</TableHead>
                <TableHead>No. Surat</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Asal Surat</TableHead>
                <TableHead>Perihal</TableHead>
                <TableHead>Sifat</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>File</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-slate-500">Belum ada data</TableCell></TableRow>
              )}
              {filtered.map((s) => (
                <TableRow key={s.id} data-testid={`row-sm-${s.id}`} className="hover:bg-slate-50">
                  <TableCell className="font-mono text-xs">{s.no_agenda}</TableCell>
                  <TableCell className="font-medium">{s.nomor_surat}</TableCell>
                  <TableCell>{s.tanggal_surat}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{s.asal_surat}</TableCell>
                  <TableCell className="max-w-[300px] truncate">{s.perihal}</TableCell>
                  <TableCell><Badge variant="outline">{s.sifat}</Badge></TableCell>
                  <TableCell>
                    <Badge className={s.status === "Sudah Didisposisi" ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100" : "bg-amber-100 text-amber-700 hover:bg-amber-100"}>
                      {s.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {s.file_id ? (
                      <a href={`${API_BASE}/files/${s.file_id}/download?auth=${token}`} target="_blank" rel="noreferrer" className="text-kemenag hover:underline text-sm inline-flex items-center gap-1">
                        <Paperclip className="w-3 h-3" /> Lihat
                      </a>
                    ) : <span className="text-slate-400 text-xs">-</span>}
                  </TableCell>
                  <TableCell className="text-right space-x-1 whitespace-nowrap">
                    <Button size="sm" variant="ghost" data-testid={`btn-edit-sm-${s.id}`} onClick={() => openEdit(s)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    {user?.role === "admin" && (
                      <Button size="sm" variant="ghost" data-testid={`btn-del-sm-${s.id}`} className="text-red-600" onClick={() => del(s.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{editing ? "Edit Surat Masuk" : "Tambah Surat Masuk"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Nomor Surat</Label><Input data-testid="input-nomor-surat" value={form.nomor_surat} onChange={(e) => setForm({ ...form, nomor_surat: e.target.value })} /></div>
            <div><Label>Tanggal Surat</Label><Input type="date" data-testid="input-tanggal-surat" value={form.tanggal_surat} onChange={(e) => setForm({ ...form, tanggal_surat: e.target.value })} /></div>
            <div className="col-span-2"><Label>Asal Surat</Label><Input data-testid="input-asal-surat" value={form.asal_surat} onChange={(e) => setForm({ ...form, asal_surat: e.target.value })} /></div>
            <div className="col-span-2"><Label>Perihal</Label><Input data-testid="input-perihal" value={form.perihal} onChange={(e) => setForm({ ...form, perihal: e.target.value })} /></div>
            <div className="col-span-2"><Label>Isi Ringkas</Label><Textarea data-testid="input-isi-ringkas" rows={3} value={form.isi_ringkas} onChange={(e) => setForm({ ...form, isi_ringkas: e.target.value })} /></div>
            <div><Label>Kode Klasifikasi</Label><Input data-testid="input-kode" value={form.kode_klasifikasi} onChange={(e) => setForm({ ...form, kode_klasifikasi: e.target.value })} /></div>
            <div><Label>Indeks Berkas</Label><Input data-testid="input-indeks" value={form.indeks_berkas} onChange={(e) => setForm({ ...form, indeks_berkas: e.target.value })} /></div>
            <div>
              <Label>Sifat</Label>
              <Select value={form.sifat} onValueChange={(v) => setForm({ ...form, sifat: v })}>
                <SelectTrigger data-testid="select-sifat"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Biasa">Biasa</SelectItem>
                  <SelectItem value="Penting">Penting</SelectItem>
                  <SelectItem value="Segera">Segera</SelectItem>
                  <SelectItem value="Rahasia">Rahasia</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Lampiran (PDF/Gambar)</Label>
              <Input type="file" data-testid="input-file-upload" accept=".pdf,image/*" onChange={handleFile} disabled={uploading} />
              {fileName && <div className="text-xs text-slate-500 mt-1 flex items-center gap-1"><FileText className="w-3 h-3" />{fileName}</div>}
              {form.file_id && !fileName && <div className="text-xs text-slate-500 mt-1">File terlampir</div>}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button data-testid="btn-save-surat-masuk" className="bg-kemenag hover:bg-kemenag-dark" onClick={submit}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
