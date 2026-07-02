import React from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { User, LogOut, ChevronDown, LayoutDashboard, Mail, Send, FileText, BookOpen, FolderOpen, Users as UsersIcon, Building2 } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";

const KEMENAG_LOGO = "https://upload.wikimedia.org/wikipedia/commons/f/f2/Lambang_Kementerian_Agama.svg";

function NavItem({ to, children, testid }) {
  return (
    <NavLink
      to={to}
      end
      data-testid={testid}
      className={({ isActive }) =>
        `px-4 py-2 rounded-md text-sm font-medium transition-colors ${
          isActive ? "bg-kemenag-dark text-white" : "text-white/90 hover:bg-kemenag-dark/60"
        }`
      }
    >
      {children}
    </NavLink>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const roleLabel = { admin: "Admin Utama", pimpinan: "Pimpinan", staff: "Pengguna" }[user?.role] || user?.role;

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-kemenag sticky top-0 z-40 shadow-md">
        <div className="max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <img src={KEMENAG_LOGO} alt="Kemenag" className="h-9 w-9 bg-white/10 rounded p-1" />
              <div className="text-white">
                <div className="font-heading font-bold text-base leading-tight tracking-tight">MANAJEMEN SURAT DINAS</div>
                <div className="text-[10px] uppercase tracking-widest text-white/70">Kanwil Kemenag Maluku</div>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-1">
              <NavItem to="/" testid="nav-beranda"><LayoutDashboard className="inline w-4 h-4 mr-1" /> Beranda</NavItem>
              <NavItem to="/surat-masuk" testid="nav-surat-masuk"><Mail className="inline w-4 h-4 mr-1" /> Surat Masuk</NavItem>
              <NavItem to="/surat-keluar" testid="nav-surat-keluar"><Send className="inline w-4 h-4 mr-1" /> Surat Keluar</NavItem>
              <NavItem to="/disposisi" testid="nav-disposisi"><FileText className="inline w-4 h-4 mr-1" /> Disposisi</NavItem>
              <NavItem to="/buku-agenda" testid="nav-buku-agenda"><BookOpen className="inline w-4 h-4 mr-1" /> Buku Agenda</NavItem>
              <NavItem to="/galeri-file" testid="nav-galeri-file"><FolderOpen className="inline w-4 h-4 mr-1" /> Galeri File</NavItem>
            </div>

            <div className="flex items-center gap-1">
              <NotificationBell />
              <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" data-testid="user-menu" className="text-white hover:bg-kemenag-dark/60 hover:text-white">
                  <User className="w-4 h-4 mr-1" />
                  {user?.name}
                  <ChevronDown className="w-4 h-4 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="font-medium">{user?.name}</div>
                  <div className="text-xs text-slate-500">{user?.email}</div>
                  <div className="text-[10px] uppercase tracking-widest mt-1 text-kemenag font-semibold">{roleLabel}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {user?.role === "admin" && (
                  <>
                    <DropdownMenuItem data-testid="menu-users" onClick={() => navigate("/users")}>
                      <UsersIcon className="w-4 h-4 mr-2" /> Kelola Pengguna
                    </DropdownMenuItem>
                    <DropdownMenuItem data-testid="menu-bidang" onClick={() => navigate("/bidang-tim")}>
                      <Building2 className="w-4 h-4 mr-2" /> Bidang & Tim Kerja
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem data-testid="btn-logout" onClick={handleLogout} className="text-red-600">
                  <LogOut className="w-4 h-4 mr-2" /> Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            </div>
          </div>

          {/* mobile nav */}
          <div className="md:hidden flex gap-1 overflow-x-auto pb-2">
            <NavItem to="/" testid="nav-beranda-m">Beranda</NavItem>
            <NavItem to="/surat-masuk" testid="nav-sm-m">Surat Masuk</NavItem>
            <NavItem to="/surat-keluar" testid="nav-sk-m">Surat Keluar</NavItem>
            <NavItem to="/disposisi" testid="nav-disp-m">Disposisi</NavItem>
            <NavItem to="/buku-agenda" testid="nav-agenda-m">Agenda</NavItem>
            <NavItem to="/galeri-file" testid="nav-gal-m">Galeri</NavItem>
          </div>
        </div>
      </nav>

      <main className="max-w-[1400px] mx-auto p-4 md:p-6 lg:p-8 animate-fade-in">
        <Outlet />
      </main>
    </div>
  );
}
