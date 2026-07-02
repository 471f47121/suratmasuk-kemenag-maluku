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
import { Plus, Trash2, Pencil, Users as UsersIcon } from "lucide-react";

const empty = { name: "", email: "", password: "", role: "staff", bidang_id: "" };

export default function Users() {
  const [items, setItems] = useState([]);
  const [bidangs, setBidangs] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    try {
      const [u, b] = await Promise.all([api.get("/users"), api.get("/bidang")]);
      setItems(u.data); setBidangs(b.data);
    } catch (e) { toast.error(formatError(e)); }
  };
  useEffect(() => { load(); }, []);

  const openNew = () => { setForm(empty); setEditing(null); setOpen(true); };
  const openEdit = (u) => { setForm({ ...empty, ...u, password: "" }); setEditing(u.id); setOpen(true); };

  const submit = async () => {
    try {
      const payload = { ...form, bidang_id: form.bidang_id || null };
      if (editing) {
        if (!payload.password) delete payload.password;
        delete payload.email;
        await api.put(`/users/${editing}`, payload);
        toast.success("User diperbarui");
      } else {
        await api.post("/users", payload);
        toast.success("User ditambahkan");
      }
      setOpen(false); load();
    } catch (e) { toast.error(formatError(e)); }
  };

  const del = async (id) => {
    if (!window.confirm("Hapus user ini?")) return;
    try { await api.delete(`/users/${id}`); load(); toast.success("Dihapus"); }
    catch (e) { toast.error(formatError(e)); }
  };

  const bidangName = (id) => bidangs.find((b) => b.id === id)?.nama || "-";
  const roleColor = { admin: "bg-purple-100 text-purple-700", pimpinan: "bg-blue-100 text-blue-700", staff: "bg-slate-100 text-slate-700" };

  return (
    <div className="space-y-4" data-testid="users-page">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-2xl font-bold text-slate-900 flex items-center gap-2"><UsersIcon className="w-6 h-6 text-kemenag" /> Kelola Pengguna</h2>
          <p className="text-sm text-slate-500">Manajemen akun pengguna sistem</p>
        </div>
        <Button data-testid="btn-add-user" className="bg-kemenag hover:bg-kemenag-dark" onClick={openNew}>
          <Plus className="w-4 h-4 mr-1" /> Tambah User
        </Button>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Nama</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Bidang</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((u) => (
                <TableRow key={u.id} className="hover:bg-slate-50" data-testid={`row-user-${u.id}`}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell><Badge className={roleColor[u.role]}>{u.role}</Badge></TableCell>
                  <TableCell>{bidangName(u.bidang_id)}</TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(u)}><Pencil className="w-4 h-4" /></Button>
                    <Button size="sm" variant="ghost" className="text-red-600" data-testid={`btn-del-user-${u.id}`} onClick={() => del(u.id)}><Trash2 className="w-4 h-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit User" : "Tambah User"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Nama</Label><Input data-testid="input-user-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Email</Label><Input data-testid="input-user-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={!!editing} /></div>
            <div><Label>Password {editing && <span className="text-xs text-slate-400">(kosongkan jika tidak diubah)</span>}</Label><Input data-testid="input-user-password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
            <div>
              <Label>Role</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger data-testid="select-user-role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin Utama</SelectItem>
                  <SelectItem value="pimpinan">Pimpinan</SelectItem>
                  <SelectItem value="staff">Pengguna Biasa</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Bidang / Tim (opsional)</Label>
              <Select value={form.bidang_id || "none"} onValueChange={(v) => setForm({ ...form, bidang_id: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="Tidak ada" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Tidak ada —</SelectItem>
                  {bidangs.map((b) => <SelectItem key={b.id} value={b.id}>{b.nama}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button data-testid="btn-save-user" className="bg-kemenag hover:bg-kemenag-dark" onClick={submit}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
