import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api, { formatError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ArrowLeft, Printer, Send, Trash2, Building2, Clock, User } from "lucide-react";

const STATUS_COLOR = {
  "Diproses": "bg-amber-100 text-amber-700 hover:bg-amber-100",
  "Selesai": "bg-emerald-100 text-emerald-700 hover:bg-emerald-100",
  "Ditolak": "bg-red-100 text-red-700 hover:bg-red-100",
};

export default function DisposisiDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [tls, setTls] = useState([]);
  const [form, setForm] = useState({ bidang_id: "", catatan: "", status: "Diproses" });

  const load = async () => {
    try {
      const [d, t] = await Promise.all([
        api.get(`/disposisi/${id}/full`),
        api.get(`/disposisi/${id}/tindak-lanjut`),
      ]);
      setData(d.data); setTls(t.data);
    } catch (e) { toast.error(formatError(e)); navigate("/disposisi"); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  if (!data) return <div className="text-slate-500 py-12 text-center">Memuat…</div>;

  const { disposisi: d, surat: s, bidang } = data;
  const targetBidang = bidang.filter((b) => d.bidang_ids?.includes(b.id));

  const submit = async () => {
    if (!form.bidang_id || !form.catatan) return toast.error("Pilih Bidang & isi catatan");
    try {
      await api.post(`/disposisi/${id}/tindak-lanjut`, form);
      setForm({ bidang_id: "", catatan: "", status: "Diproses" });
      toast.success("Tindak lanjut ditambahkan");
      load();
    } catch (e) { toast.error(formatError(e)); }
  };

  const del = async (tid) => {
    if (!window.confirm("Hapus tindak lanjut ini?")) return;
    try { await api.delete(`/tindak-lanjut/${tid}`); load(); toast.success("Dihapus"); }
    catch (e) { toast.error(formatError(e)); }
  };

  const nameById = (bid) => bidang.find((b) => b.id === bid)?.nama || "-";

  return (
    <div className="space-y-5 max-w-5xl mx-auto" data-testid="disposisi-detail-page">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate("/disposisi")} data-testid="btn-back-disp">
          <ArrowLeft className="w-4 h-4 mr-1" /> Kembali
        </Button>
        <Button className="bg-kemenag hover:bg-kemenag-dark" data-testid="btn-print-detail" onClick={() => navigate(`/disposisi/${id}/print`)}>
          <Printer className="w-4 h-4 mr-2" /> Cetak Lembar
        </Button>
      </div>

      {/* Info Surat + Disposisi */}
      <Card>
        <CardContent className="p-6">
          <h2 className="font-heading text-xl font-bold text-slate-900 mb-4">Detail Disposisi</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-sm">
            <Info label="No. Agenda" value={s?.no_agenda} />
            <Info label="Nomor Surat" value={s?.nomor_surat} />
            <Info label="Tanggal Surat" value={s?.tanggal_surat} />
            <Info label="Sifat" value={s?.sifat} />
            <Info label="Asal Surat" value={s?.asal_surat} full />
            <Info label="Perihal" value={s?.perihal} full />
            <Info label="Isi Ringkas" value={s?.isi_ringkas} full />
            <div className="col-span-full border-t pt-3 mt-1"></div>
            <Info label="Isi Disposisi" value={d.isi_disposisi} full highlight />
            <Info label="Tanggal Penyelesaian" value={d.tanggal_penyelesaian || "-"} />
            <Info label="Didisposisi oleh" value={d.created_by_name} />
            <div className="col-span-full">
              <Label className="text-xs uppercase tracking-widest text-slate-500 font-semibold">Diteruskan Kepada</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {targetBidang.length === 0 && <span className="text-slate-400 text-sm">-</span>}
                {targetBidang.map((b) => (
                  <Badge key={b.id} variant="outline" className="border-kemenag text-kemenag py-1 px-2">
                    <Building2 className="w-3 h-3 mr-1" /> {b.nama}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Form Tindak Lanjut */}
      <Card>
        <CardContent className="p-6">
          <h3 className="font-heading text-lg font-semibold text-slate-900 mb-3">Tambah Tindak Lanjut</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <Label>Bidang / Tim</Label>
              <Select value={form.bidang_id} onValueChange={(v) => setForm({ ...form, bidang_id: v })}>
                <SelectTrigger data-testid="select-tl-bidang"><SelectValue placeholder="Pilih…" /></SelectTrigger>
                <SelectContent>
                  {targetBidang.map((b) => <SelectItem key={b.id} value={b.id}>{b.nama}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger data-testid="select-tl-status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Diproses">Diproses</SelectItem>
                  <SelectItem value="Selesai">Selesai</SelectItem>
                  <SelectItem value="Ditolak">Ditolak</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-3">
              <Label>Catatan / Tindak Lanjut</Label>
              <Textarea data-testid="input-tl-catatan" rows={2} value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} />
            </div>
          </div>
          <div className="mt-3 text-right">
            <Button className="bg-kemenag hover:bg-kemenag-dark" data-testid="btn-save-tl" onClick={submit}>
              <Send className="w-4 h-4 mr-1" /> Simpan Tindak Lanjut
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card>
        <CardContent className="p-6">
          <h3 className="font-heading text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-kemenag" /> Riwayat Tindak Lanjut ({tls.length})
          </h3>
          {tls.length === 0 && <div className="text-slate-500 text-sm text-center py-6">Belum ada tindak lanjut</div>}
          <ol className="relative border-l-2 border-slate-200 ml-2 space-y-5">
            {tls.map((t) => (
              <li key={t.id} className="ml-5" data-testid={`tl-item-${t.id}`}>
                <span className="absolute -left-[9px] w-4 h-4 rounded-full bg-kemenag border-4 border-white" />
                <div className="bg-slate-50 border rounded-lg p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-kemenag" />
                        {nameById(t.bidang_id)}
                        <Badge className={STATUS_COLOR[t.status] || ""}>{t.status}</Badge>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                        <User className="w-3 h-3" /> {t.created_by_name}
                        <span>·</span>
                        <span>{new Date(t.created_at).toLocaleString("id-ID")}</span>
                      </div>
                    </div>
                    {(user?.role === "admin" || t.created_by === user?.id) && (
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => del(t.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 mt-2 whitespace-pre-wrap">{t.catatan}</p>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

function Info({ label, value, full, highlight }) {
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <div className="text-xs uppercase tracking-widest text-slate-500 font-semibold">{label}</div>
      <div className={`mt-1 ${highlight ? "text-slate-900 font-medium bg-kemenag-light rounded px-3 py-2" : "text-slate-800"}`}>
        {value || "-"}
      </div>
    </div>
  );
}
