import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Toaster } from "@/components/ui/sonner";
import Login from "@/pages/Login";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import SuratMasuk from "@/pages/SuratMasuk";
import SuratKeluar from "@/pages/SuratKeluar";
import Disposisi from "@/pages/Disposisi";
import LembarDisposisi from "@/pages/LembarDisposisi";
import DisposisiDetail from "@/pages/DisposisiDetail";
import BukuAgenda from "@/pages/BukuAgenda";
import GaleriFile from "@/pages/GaleriFile";
import Users from "@/pages/Users";
import BidangTim from "@/pages/BidangTim";

function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Memuat…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/disposisi/:id/print" element={<Protected><LembarDisposisi /></Protected>} />
          <Route path="/" element={<Protected><Layout /></Protected>}>
            <Route index element={<Dashboard />} />
            <Route path="surat-masuk" element={<SuratMasuk />} />
            <Route path="surat-keluar" element={<SuratKeluar />} />
            <Route path="disposisi" element={<Disposisi />} />
            <Route path="disposisi/:id" element={<DisposisiDetail />} />
            <Route path="buku-agenda" element={<BukuAgenda />} />
            <Route path="galeri-file" element={<GaleriFile />} />
            <Route path="users" element={<Protected roles={["admin"]}><Users /></Protected>} />
            <Route path="bidang-tim" element={<Protected roles={["admin"]}><BidangTim /></Protected>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
