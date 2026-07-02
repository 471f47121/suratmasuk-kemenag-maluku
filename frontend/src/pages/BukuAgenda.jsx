import React, { useEffect, useState } from "react";
import api, { formatError, API_BASE } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, BookOpen, FileSpreadsheet, FileDown } from "lucide-react";
import { toast } from "sonner";

export default function BukuAgenda() {
  const [sm, setSm] = useState([]);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");

  useEffect(() => {
    (async () => {
      try { const { data } = await api.get("/surat-masuk"); setSm(data); }
      catch (e) { toast.error(formatError(e)); }
    })();
  }, []);

  const filtered = sm.filter((s) => {
    const t = q.toLowerCase();
    const okQ = !t || s.perihal?.toLowerCase().includes(t) || s.asal_surat?.toLowerCase().includes(t) || s.nomor_surat?.toLowerCase().includes(t);
    const okM = !month || (s.tanggal_surat || "").startsWith(month);
    return okQ && okM;
  });

  const exportFile = async (format) => {
    try {
      const token = localStorage.getItem("access_token");
      const url = `${API_BASE}/buku-agenda/export?format=${format}${month ? `&month=${month}` : ""}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Gagal mengunduh");
      const blob = await res.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `buku-agenda-${month || "all"}.${format}`;
      link.click();
      URL.revokeObjectURL(link.href);
      toast.success("File berhasil diunduh");
    } catch (e) { toast.error(e.message); }
  };

  return (
    <div className="space-y-4" data-testid="buku-agenda-page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-2xl font-bold text-slate-900 flex items-center gap-2"><BookOpen className="w-6 h-6 text-kemenag" /> Buku Agenda Surat Masuk</h2>
          <p className="text-sm text-slate-500">Rekapitulasi seluruh surat masuk. Total: {filtered.length}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40" data-testid="filter-bulan" />
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input data-testid="search-agenda" placeholder="Cari…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 w-56" />
          </div>
          <Button variant="outline" data-testid="btn-export-xlsx" onClick={() => exportFile("xlsx")} className="border-emerald-600 text-emerald-700 hover:bg-emerald-50">
            <FileSpreadsheet className="w-4 h-4 mr-1" /> Excel
          </Button>
          <Button variant="outline" data-testid="btn-export-pdf" onClick={() => exportFile("pdf")} className="border-red-600 text-red-700 hover:bg-red-50">
            <FileDown className="w-4 h-4 mr-1" /> PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="w-14">#</TableHead>
                <TableHead>No. Agenda</TableHead>
                <TableHead>Tanggal Terima</TableHead>
                <TableHead>Nomor Surat</TableHead>
                <TableHead>Tanggal Surat</TableHead>
                <TableHead>Asal Surat</TableHead>
                <TableHead>Perihal</TableHead>
                <TableHead>Sifat</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-slate-500">Tidak ada data</TableCell></TableRow>
              )}
              {filtered.map((s, i) => (
                <TableRow key={s.id} className="hover:bg-slate-50">
                  <TableCell>{i + 1}</TableCell>
                  <TableCell className="font-mono text-xs">{s.no_agenda}</TableCell>
                  <TableCell>{s.tanggal_diterima?.slice(0, 10)}</TableCell>
                  <TableCell className="font-medium">{s.nomor_surat}</TableCell>
                  <TableCell>{s.tanggal_surat}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{s.asal_surat}</TableCell>
                  <TableCell className="max-w-[280px] truncate">{s.perihal}</TableCell>
                  <TableCell><Badge variant="outline">{s.sifat}</Badge></TableCell>
                  <TableCell>
                    <Badge className={s.status === "Sudah Didisposisi" ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100" : "bg-amber-100 text-amber-700 hover:bg-amber-100"}>
                      {s.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
