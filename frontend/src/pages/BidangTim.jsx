import React, { useEffect, useState } from "react";
import api, { formatError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Trash2, Pencil, Building2 } from "lucide-react";

const empty = { nama: "", kode: "", tipe: "bidang" };

export default function BidangTim() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    try { const { data } = await api.get("/bidang"); setItems(data); }
    catch (e) { toast.error(formatError(e)); }
  };
  useEffect(() => { load(); }, []);

  const openNew = () => { setForm(empty); setEditing(null); setOpen(true); };
  const openEdit = (b) => { setForm({ nama: b.nama, kode: b.kode, tipe: b.tipe }); setEditing(b.id); setOpen(true); };

  const submit = async () => {
    try {
      if (editing) { await api.put(`/bidang/${editing}`, form); toast.success("Diperbarui"); }
      else { await api.post("/bidang", form); toast.success("Ditambahkan"); }
      setOpen(false); load();
    } catch (e) { toast.error(formatError(e)); }
  };

  const del = async (id) => {
    if (!window.confirm("Hapus item ini?")) return;
    try { await api.delete(`/bidang/${id}`); load(); toast.success("Dihapus"); }
    catch (e) { toast.error(formatError(e)); }
  };

  const bidangList = items.filter((b) => b.tipe === "bidang");
  const timList = items.filter((b) => b.tipe === "tim");

  const Section = ({ title, rows, color }) => (
    <Card>
      <CardContent className="p-0">
        <div className={`px-5 py-3 border-b font-heading font-semibold ${color}`}>{title} ({rows.length})</div>
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Nama</TableHead>
              <TableHead>Kode</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((b) => (
              <TableRow key={b.id} className="hover:bg-slate-50">
                <TableCell className="font-medium">{b.nama}</TableCell>
                <TableCell className="font-mono text-xs">{b.kode || "-"}</TableCell>
                <TableCell className="text-right space-x-1">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(b)}><Pencil className="w-4 h-4" /></Button>
                  <Button size="sm" variant="ghost" className="text-red-600" onClick={() => del(b.id)}><Trash2 className="w-4 h-4" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4" data-testid="bidang-tim-page">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-2xl font-bold text-slate-900 flex items-center gap-2"><Building2 className="w-6 h-6 text-kemenag" /> Bidang & Tim Kerja</h2>
          <p className="text-sm text-slate-500">Daftar Bidang dan Tim Kerja untuk lembar disposisi</p>
        </div>
        <Button data-testid="btn-add-bidang" className="bg-kemenag hover:bg-kemenag-dark" onClick={openNew}>
          <Plus className="w-4 h-4 mr-1" /> Tambah
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title="Bidang" rows={bidangList} color="text-kemenag" />
        <Section title="Tim Kerja (Sekretariat)" rows={timList} color="text-stat-orange" />
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit" : "Tambah"} Bidang / Tim</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Nama</Label><Input data-testid="input-bidang-nama" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} /></div>
            <div><Label>Kode</Label><Input data-testid="input-bidang-kode" value={form.kode} onChange={(e) => setForm({ ...form, kode: e.target.value })} /></div>
            <div>
              <Label>Tipe</Label>
              <Select value={form.tipe} onValueChange={(v) => setForm({ ...form, tipe: v })}>
                <SelectTrigger data-testid="select-bidang-tipe"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bidang">Bidang</SelectItem>
                  <SelectItem value="tim">Tim Kerja</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button data-testid="btn-save-bidang" className="bg-kemenag hover:bg-kemenag-dark" onClick={submit}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
