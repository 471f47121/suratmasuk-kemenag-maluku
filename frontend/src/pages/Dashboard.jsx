import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, Send, FileText, Users as UsersIcon, TrendingUp, Clock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Legend } from "recharts";

function StatCard({ color, title, value, icon: Icon, testid }) {
  return (
    <div data-testid={testid} className={`${color} rounded-lg p-6 text-white shadow-sm transition-transform hover:-translate-y-0.5`}>
      <div className="flex items-start justify-between">
        <Icon className="w-9 h-9 opacity-90" />
      </div>
      <div className="mt-8">
        <div className="text-sm font-medium uppercase tracking-wider opacity-95">{title}</div>
        <div className="text-4xl font-heading font-bold mt-1">{value?.toLocaleString?.("id-ID") ?? value}</div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [triwulan, setTriwulan] = useState([]);
  const [tahunan, setTahunan] = useState([]);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [s, t, y, r] = await Promise.all([
          api.get("/stats/summary"),
          api.get("/stats/triwulan"),
          api.get("/stats/tahunan"),
          api.get("/stats/recent"),
        ]);
        setSummary(s.data); setTriwulan(t.data); setTahunan(y.data); setRecent(r.data);
      } catch (e) { /* noop */ }
    })();
  }, []);

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      {/* Welcome banner */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-kemenag to-kemenag-dark text-white p-8 shadow-md">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1531972111231-7482a960e109?w=1600&q=60')",
          backgroundSize: "cover", backgroundPosition: "center",
        }} />
        <div className="relative">
          <h1 className="font-heading text-3xl md:text-4xl font-bold">Selamat Datang, {user?.name} 👋</h1>
          <p className="mt-2 text-white/85 text-sm md:text-base">Sistem Manajemen Surat Dinas Kanwil Kementerian Agama Provinsi Maluku</p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard testid="stat-surat-masuk" color="bg-stat-cyan" title="Surat Masuk" value={summary?.surat_masuk ?? 0} icon={Mail} />
        <StatCard testid="stat-surat-keluar" color="bg-stat-green" title="Surat Keluar" value={summary?.surat_keluar ?? 0} icon={Send} />
        <StatCard testid="stat-disposisi" color="bg-stat-orange" title="Disposisi" value={summary?.disposisi ?? 0} icon={FileText} />
        <StatCard testid="stat-pengguna" color="bg-stat-purple" title="Pengguna" value={summary?.pengguna ?? 0} icon={UsersIcon} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-kemenag" />
              <h3 className="font-heading font-semibold text-slate-800">Statistik Triwulan</h3>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={triwulan}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="triwulan" stroke="#64748B" fontSize={12} />
                  <YAxis stroke="#64748B" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="jumlah" name="Jumlah Surat Masuk" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-kemenag" />
              <h3 className="font-heading font-semibold text-slate-800">Statistik Tahunan</h3>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={tahunan}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="tahun" stroke="#64748B" fontSize={12} />
                  <YAxis stroke="#64748B" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="jumlah" name="Surat Masuk per Tahun" stroke="#007D40" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary + Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-5">
            <h3 className="font-heading font-semibold text-slate-800 mb-4 flex items-center gap-2">
              📊 Ringkasan Hari Ini
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="border rounded-md p-4 text-center">
                <div className="text-xs uppercase tracking-widest text-slate-500">Surat Masuk</div>
                <div className="text-2xl font-heading font-bold text-stat-cyan mt-1">{summary?.today?.surat_masuk ?? 0}</div>
              </div>
              <div className="border rounded-md p-4 text-center">
                <div className="text-xs uppercase tracking-widest text-slate-500">Surat Keluar</div>
                <div className="text-2xl font-heading font-bold text-stat-green mt-1">{summary?.today?.surat_keluar ?? 0}</div>
              </div>
              <div className="border rounded-md p-4 text-center">
                <div className="text-xs uppercase tracking-widest text-slate-500">Disposisi</div>
                <div className="text-2xl font-heading font-bold text-stat-orange mt-1">{summary?.today?.disposisi ?? 0}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <h3 className="font-heading font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-kemenag" /> Aktivitas Surat Terbaru
            </h3>
            <div className="divide-y">
              {recent.length === 0 && <div className="text-sm text-slate-500 py-4 text-center">Belum ada surat masuk</div>}
              {recent.map((s) => (
                <div key={s.id} className="py-3 flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-kemenag mt-1.5" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm text-slate-800 truncate">{s.perihal}</div>
                    <div className="text-xs text-slate-500 truncate">Dari: {s.asal_surat} · No.Agenda: {s.no_agenda}</div>
                  </div>
                  <div className="text-xs text-slate-400">{s.tanggal_surat}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
