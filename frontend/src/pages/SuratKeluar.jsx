import React, { useEffect, useState } from "react";
import api, { formatError } from "@/lib/api";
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
import { Plus, Search, Trash2, Pencil } from "lucide-react";

const empty = { nomor_surat: "", tanggal_surat: new Date().toISOString().slice(0, 10),
  tujuan: "", perihal: "", isi_ringkas: "", sifat: "Biasa" };

export default function SuratKeluar() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    try { const { data } = await api.get("/surat-keluar"); setItems(data); }
    catch (e) { toast.error(formatError(e)); }
  };
  useEffect(() => { load(); }, []);

  const openNew = () => { setForm(empty); setEditing(null); setOpen(true); };
  const openEdit = (s) => { setForm({ ...empty, ...s }); setEditing(s.id); setOpen(true); };

  const submit = async () => {
    try {
      if (editing) { await api.put(`/surat-keluar/${editing}`, form); toast.success("Diperbarui"); }
      else { await api.post("/surat-keluar", form); toast.success("Ditambahkan"); }
      setOpen(false); load();
    } catch (e) { toast.error(formatError(e)); }
  };
  const del = async (id) => {
    if (!window.confirm("Hapus surat ini?")) return;
    try { await api.delete(`/surat-keluar/${id}`); load(); toast.success("Dihapus"); }
    catch (e) { toast.error(formatError(e)); }
  };

  const filtered = items.filter((s) => {
    const t = q.toLowerCase();
    return !t || s.perihal?.toLowerCase().includes(t) || s.tujuan?.toLowerCase().includes(t) || s.nomor_surat?.toLowerCase().includes(t);
  });

  return (
    <div className="space-y-4" data-testid="surat-keluar-page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-2xl font-bold text-slate-900">Surat Keluar</h2>
          <p className="text-sm text-slate-500">Daftar seluruh surat keluar yang dikirim</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input data-testid="search-surat-keluar" placeholder="Cari…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 w-64" />
          </div>
          <Button data-testid="btn-add-surat-keluar" className="bg-kemenag hover:bg-kemenag-dark" onClick={openNew}>
            <Plus className="w-4 h-4 mr-1" /> Tambah Surat
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>No. Surat</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Tujuan</TableHead>
                <TableHead>Perihal</TableHead>
                <TableHead>Sifat</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-slate-500">Belum ada data</TableCell></TableRow>
              )}
              {filtered.map((s) => (
                <TableRow key={s.id} className="hover:bg-slate-50">
                  <TableCell className="font-medium">{s.nomor_surat}</TableCell>
                  <TableCell>{s.tanggal_surat}</TableCell>
                  <TableCell className="max-w-[220px] truncate">{s.tujuan}</TableCell>
                  <TableCell className="max-w-[300px] truncate">{s.perihal}</TableCell>
                  <TableCell><Badge variant="outline">{s.sifat}</Badge></TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(s)}><Pencil className="w-4 h-4" /></Button>
                    {user?.role === "admin" && (
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => del(s.id)}><Trash2 className="w-4 h-4" /></Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{editing ? "Edit Surat Keluar" : "Tambah Surat Keluar"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Nomor Surat</Label><Input data-testid="input-sk-nomor" value={form.nomor_surat} onChange={(e) => setForm({ ...form, nomor_surat: e.target.value })} /></div>
            <div><Label>Tanggal</Label><Input type="date" value={form.tanggal_surat} onChange={(e) => setForm({ ...form, tanggal_surat: e.target.value })} /></div>
            <div className="col-span-2"><Label>Tujuan</Label><Input data-testid="input-sk-tujuan" value={form.tujuan} onChange={(e) => setForm({ ...form, tujuan: e.target.value })} /></div>
            <div className="col-span-2"><Label>Perihal</Label><Input data-testid="input-sk-perihal" value={form.perihal} onChange={(e) => setForm({ ...form, perihal: e.target.value })} /></div>
            <div className="col-span-2"><Label>Isi Ringkas</Label><Textarea rows={3} value={form.isi_ringkas} onChange={(e) => setForm({ ...form, isi_ringkas: e.target.value })} /></div>
            <div>
              <Label>Sifat</Label>
              <Select value={form.sifat} onValueChange={(v) => setForm({ ...form, sifat: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Biasa">Biasa</SelectItem>
                  <SelectItem value="Penting">Penting</SelectItem>
                  <SelectItem value="Segera">Segera</SelectItem>
                  <SelectItem value="Rahasia">Rahasia</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button data-testid="btn-save-sk" className="bg-kemenag hover:bg-kemenag-dark" onClick={submit}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
